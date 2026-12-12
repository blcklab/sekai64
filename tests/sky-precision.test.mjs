import test from 'node:test'
import assert from 'node:assert/strict'
import { createProceduralSky } from '../dist/environment-authoring/index.js'
import { EnvironmentResource } from '../dist/environment/index.js'
import { readFileSync } from 'node:fs'

const encode = x => x <= .0031308 ? 12.92*x : 1.055*x**(1/2.4)-.055

test('display-linear sky preserves the existing tone-mapped palette without 8-bit quantization', () => {
  for (const toneMapping of ['none','reinhard','aces']) {
    const resource = new EnvironmentResource({id:'test',width:4,height:1,pixels:new Float32Array([0,.0001,.0002,.003,.02,.15,.5,1,5,10,20,40]),exposure:1.2,intensity:.7,toneMapping})
    const old = resource.toLdr(), next = resource.toDisplayLinear()
    assert.ok(next instanceof Float32Array)
    for(let i=0;i<next.length;i++) {
      assert.ok(next[i]>=0 && next[i]<=1)
      if(i%4===3) assert.equal(next[i],1)
      else assert.ok(Math.abs(encode(next[i])*255-old[i])<=.50002)
    }
    resource.dispose()
    assert.throws(()=>resource.toDisplayLinear())
    assert.ok(next.some(x=>x>0))
  }
})
test('dark gradients retain more distinct values after simulated binary16 storage',()=>{
  const sky=createProceduralSky({width:32,height:256,zenithColor:[.003,.003,.003],horizonColor:[.015,.015,.015],groundColor:[.004,.004,.004],sunIntensity:0,cloudCoverage:0,haze:0})
  const old=sky.toLdr(), next=sky.toDisplayLinear()
  // For normal binary16 values, rounding to 10 fractional significand bits.
  const half=x=>{const step=2**Math.max(-24,Math.floor(Math.log2(x))-10);return Math.round(x/step)*step}
  const before=new Set(),after=new Set()
  for(let row=0;row<128;row++){const i=row*32*4;before.add(old[i]);after.add(half(next[i]))}
  assert.ok(after.size>before.size*3,`${after.size} vs ${before.size}`)
  sky.dispose()
})
test('output dithering is bounded and unbiased over a screen region',()=>{
  const fract=x=>x-Math.floor(x); let sum=0
  for(let y=0;y<128;y++)for(let x=0;x<128;x++){const noise=fract(52.9829189*fract((x+.5)*.06711056+(y+.5)*.00583715))-.5;assert.ok(Math.abs(noise)<=.5);sum+=noise}
  assert.ok(Math.abs(sum/16384)<.01)
})
test('both background shaders wire image-quality dithering after encoding, and bypass only explicitly pre-mapped HDR',()=>{
  for(const [backend,file,begin,end] of [['webgl2','WebGL2Renderer','const environmentBackgroundFragment','const vertexHeader'],['webgpu','WebGPURenderer','const environmentBackgroundShader','function createShaderSource']]){
    const source=readFileSync(new URL(`../packages/renderer-${backend}/src/${file}.ts`,import.meta.url),'utf8')
    const shader=source.slice(source.indexOf(begin),source.indexOf(end))
    assert.ok(shader.includes('noise/255.0'));assert.ok(shader.lastIndexOf('linearToSrgb(color)')<shader.lastIndexOf('noise/255.0'))
    const draw=source.slice(source.indexOf('private drawEnvironmentBackground'),source.indexOf('private drawEnvironmentBackground')+10000)
    assert.match(draw,/!environment\.backgroundToneMapped/);assert.match(draw,/this\.imageQuality\.dithering \? 1 : 0/)
  }
})

test('WebGPU half-float upload handles a mantissa rounding carry into an odd exponent', async t=>{
  const {WebGPURenderer}=await import('../dist/renderer-webgpu/index.js')
  const old=globalThis.GPUTextureUsage
  globalThis.GPUTextureUsage={TEXTURE_BINDING:1,COPY_DST:2,RENDER_ATTACHMENT:4}
  t.after(()=>{if(old===undefined)delete globalThis.GPUTextureUsage;else globalThis.GPUTextureUsage=old})
  const renderer=new WebGPURenderer();let captured,descriptor
  renderer.device={createTexture(d){descriptor=d;return {createView(){return {}}}},createSampler(){return {}},queue:{writeTexture(_target,data){captured=data}}}
  renderer.uploadEnvironmentTexture({width:1,height:1,pixels:new Float32Array([1.9999, .031249, .00390625,1])},undefined,'rgba16f-linear','test',false)
  assert.equal(descriptor.format,'rgba16float')
  assert.deepEqual([...captured],[0x4000,0x2800,0x1c00,0x3c00])
})

test('WebGL2 half-float environments filter linearly without optional 32-bit filtering or render-target extensions',async()=>{
  const {WebGL2Renderer}=await import('../dist/renderer-webgl2/index.js')
  const renderer=new WebGL2Renderer();const parameters=new Map();let mipmaps=0,upload
  renderer.gl={TEXTURE_2D:1,UNPACK_FLIP_Y_WEBGL:2,RGBA16F:3,RGBA:4,FLOAT:5,TEXTURE_MIN_FILTER:6,TEXTURE_MAG_FILTER:7,TEXTURE_WRAP_S:8,TEXTURE_WRAP_T:9,LINEAR:10,LINEAR_MIPMAP_LINEAR:11,REPEAT:12,CLAMP_TO_EDGE:13,createTexture(){return {}},bindTexture(){},pixelStorei(){},getExtension(){return null},texImage2D(...args){upload=args},texParameteri(_t,k,v){parameters.set(k,v)},generateMipmap(){mipmaps++}}
  const state=renderer.uploadEnvironmentTexture({width:2,height:2,pixels:new Float32Array(16)},undefined,'rgba16f-linear','test',true)
  assert.equal(upload[2],3);assert.equal(parameters.get(6),10);assert.equal(parameters.get(7),10);assert.equal(mipmaps,0);assert.equal(state.bytes,32)
})
