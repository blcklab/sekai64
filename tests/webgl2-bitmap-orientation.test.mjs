import test from 'node:test'
import assert from 'node:assert/strict'
import { WebGL2Renderer } from '../dist/renderer-webgl2/WebGL2Renderer.js'
import { Texture } from '../dist/materials/Texture.js'

// Exercise the real compiled renderer upload path. The GL double models the
// browser's rule that UNPACK_FLIP_Y_WEBGL is ignored for ImageBitmap.
class Bitmap {
  constructor(rows = ['red', 'blue']) { this.width = 1; this.height = rows.length; this.rows = rows; this.closed = false }
  close() { this.closed = true }
}
function fixture(t, {offscreen = true, contextAvailable = true, documentAvailable = true} = {}) {
  const scratch = [], uploads = [], handles = []
  class Canvas {
    constructor(width = 0, height = 0) { this.width = width; this.height = height; scratch.push(this) }
    getContext(type) { assert.equal(type, '2d'); return contextAvailable ? { drawImage: (source, x, y) => {assert.equal(x,0);assert.equal(y,0);this.rows = source.rows.slice()} } : null }
  }
  const previous = new Map()
  for (const [name,value] of Object.entries({ImageBitmap:Bitmap, OffscreenCanvas:offscreen ? Canvas : undefined, HTMLCanvasElement:Canvas, document:documentAvailable ? {createElement:tag=>{assert.equal(tag,'canvas');return new Canvas()}} : undefined})) {
    previous.set(name,Object.getOwnPropertyDescriptor(globalThis,name))
    Object.defineProperty(globalThis,name,{value,configurable:true,writable:true})
  }
  t.after(()=>{for (const [name,descriptor] of previous) {if(descriptor) Object.defineProperty(globalThis,name,descriptor); else delete globalThis[name]}})
  let flip = false
  const gl = {TEXTURE_2D:1, UNPACK_FLIP_Y_WEBGL:2, UNPACK_PREMULTIPLY_ALPHA_WEBGL:3, RGBA:4, RGBA8:5, SRGB8_ALPHA8:6, UNSIGNED_BYTE:7,
    createTexture(){const handle={};handles.push(handle);return handle}, bindTexture(){}, pixelStorei(key,value){if(key===2)flip=Boolean(value)},
    texImage2D(...args){capture('image',args)}, texSubImage2D(...args){capture('subimage',args)}, texParameteri(){}, texParameterf(){}, getExtension(){return null}, generateMipmap(){}}
  function capture(method,args) {
    const source=args.at(-1)
    const rows=source.rows ? (flip && !(source instanceof Bitmap) ? source.rows.slice().reverse() : source.rows.slice()) : null
    uploads.push({method,source,rows,flip,args})
  }
  const renderer=new WebGL2Renderer()
  renderer.gl=gl
  renderer.capabilities.maxTextureSize=8192
  return {renderer,scratch,uploads,handles,Canvas}
}

test('flipY bitmap uploads upright through the temporary canvas, without changing the shared bitmap',t=>{
  const f=fixture(t), bitmap=new Bitmap(), texture=new Texture({source:bitmap,flipY:true})
  const before=texture.version, first=f.renderer.getTexture(texture)
  assert.equal(f.uploads[0].method,'image');assert.deepEqual(f.uploads[0].rows,['blue','red'])
  assert.ok(f.uploads[0].source instanceof f.Canvas);assert.equal(f.uploads[0].args[2],6)
  assert.equal(texture.image,bitmap);assert.equal(texture.version,before);assert.equal(texture.flipY,true);assert.deepEqual(bitmap.rows,['red','blue']);assert.equal(bitmap.closed,false)
  assert.equal(f.scratch[0].width,0);assert.equal(f.scratch[0].height,0)
  assert.equal(f.renderer.getTexture(texture),first);assert.equal(f.uploads.length,1);assert.equal(f.scratch.length,1)
})
test('same-size bitmap refresh uses corrected subupload and reuses the GPU handle',t=>{
  const f=fixture(t), texture=new Texture({source:new Bitmap(),flipY:true,colorSpace:'linear'})
  const first=f.renderer.getTexture(texture)
  const replacement=new Bitmap(['green','yellow']);texture.setImage(replacement)
  const second=f.renderer.getTexture(texture)
  assert.equal(f.uploads[1].method,'subimage');assert.deepEqual(f.uploads[1].rows,['yellow','green']);assert.equal(second.texture,first.texture);assert.equal(f.handles.length,1)
  assert.equal(texture.image,replacement);assert.equal(replacement.closed,false);assert.ok(f.scratch.every(c=>c.width===0&&c.height===0))
})
test('flipY false bitmap (glTF/VRM path) is passed through without conversion',t=>{
  const f=fixture(t), bitmap=new Bitmap(), texture=new Texture({source:bitmap,flipY:false})
  f.renderer.getTexture(texture);assert.equal(f.uploads[0].source,bitmap);assert.deepEqual(f.uploads[0].rows,['red','blue']);assert.equal(f.scratch.length,0)
})
test('live canvas and raw RGBA uploads retain original sources and unpack behavior',t=>{
  const f=fixture(t), canvas=new f.Canvas(1,2);canvas.rows=['red','blue']
  f.renderer.getTexture(new Texture({source:canvas,flipY:true}));assert.equal(f.uploads[0].source,canvas);assert.deepEqual(f.uploads[0].rows,['blue','red']);assert.equal(canvas.width,1)
  const data=new Uint8Array([255,0,0,255,0,0,255,255]);const raw=new Texture({source:{kind:'data',width:1,height:2,data},flipY:false})
  f.renderer.getTexture(raw);assert.equal(f.uploads[1].source,raw.dataSource.data);assert.equal(f.scratch.length,1)
})
test('HTML canvas fallback works when OffscreenCanvas is unavailable',t=>{
  const f=fixture(t,{offscreen:false});f.renderer.getTexture(new Texture({source:new Bitmap(),flipY:true}));assert.deepEqual(f.uploads[0].rows,['blue','red']);assert.equal(f.scratch[0].width,0)
})
test('unavailable 2D context fails explicitly and releases temporary surfaces',t=>{
  const f=fixture(t,{contextAvailable:false});assert.throws(()=>f.renderer.getTexture(new Texture({source:new Bitmap(),flipY:true})),/needs a 2D canvas/);assert.equal(f.uploads.length,0);assert.equal(f.handles.length,0);assert.ok(f.scratch.every(c=>c.width===0&&c.height===0))
})
