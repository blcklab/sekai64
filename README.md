<p align="center">
  <img src="https://cdn.jsdelivr.net/gh/blcklab/sekai64@master/docs/logo.png" alt="Sekai64 logo" width="110" />
</p>

# Sekai64

Sekai64 is a TypeScript renderer for interactive 3D on the web. Start with a scene, load a glTF model or VRM character, or build an explorable world. It runs on WebGPU and WebGL2 and has no third-party runtime dependencies.

<p align="left">
  <a href="https://www.npmjs.com/package/@blcklab/sekai64"><img src="https://img.shields.io/npm/v/@blcklab/sekai64/next?style=flat-square&amp;label=npm%20next" alt="npm release candidate version" /></a>
  <a href="https://www.npmjs.com/package/@blcklab/sekai64"><img src="https://img.shields.io/npm/dm/@blcklab/sekai64?style=flat-square" alt="monthly npm downloads" /></a>
  <a href="https://github.com/blcklab/sekai64/actions/workflows/ci.yml"><img src="https://img.shields.io/github/actions/workflow/status/blcklab/sekai64/ci.yml?branch=master&amp;style=flat-square" alt="CI status" /></a>
  <a href="LICENSE"><img src="https://img.shields.io/github/license/blcklab/sekai64?style=flat-square" alt="MIT license" /></a>
</p>

## Install

```bash
npm install @blcklab/sekai64@next
```

The `next` tag gives you the 0.8 release candidate. See the [compatibility guide](docs/compatibility.md) for release details.

## Draw a cube

Add a canvas to your page.

```html
<canvas id="app" width="640" height="360"></canvas>
```

Run this in your app's browser entry point. The `auto` renderer tries WebGPU first and falls back to WebGL2.

```ts
import {
  BasicMaterial, BoxGeometry, Mesh, PerspectiveCamera, createEngine, createScene,
} from '@blcklab/sekai64'

const engine = await createEngine({ canvas: '#app', renderer: 'auto' })
const scene = createScene()
const camera = new PerspectiveCamera({ fieldOfView: 60 })
camera.position.set(0, 0, 4)

const cube = new Mesh({
  geometry: new BoxGeometry(),
  material: new BasicMaterial({ baseColor: '#8da2fb' }),
  ownsResources: true,
})
scene.add(cube)

engine.start(({ deltaTime }) => {
  cube.rotation.y += deltaTime
  engine.render(scene, camera)
})
```

When your app unmounts, stop the loop with `engine.stop()`, dispose of the scene and camera, then await `engine.disposeAsync()`.

## Keep exploring

- [Load a glTF model or VRM character](docs/assets-gltf.md)
- [Add orbit or first-person controls](docs/coordinate-system.md#camera-controls)
- [Try the interactive playground examples](docs/PRINCIPIA_PLAYGROUND.md)
- [Browse the guides](docs/README.md) or [read the release notes](CHANGELOG.md)

## License

[MIT](LICENSE)
