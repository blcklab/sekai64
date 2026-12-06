# Dynamic textures

Use a dynamic texture to display a canvas, bitmap, or other image source that changes over time. Create the texture once and update it when your app has a new frame.

```ts
import { StandardMaterial } from '@blcklab/sekai64'
import { createDynamicTextureCapability } from '@blcklab/sekai64/dynamic-texture'

const surfaces = createDynamicTextureCapability(engine.renderer, {
  maxDimension: 2048,
  diagnostics: diagnostic => console.warn(diagnostic),
})
const frame = surfaces.create({
  source: screenCanvas,
  colorSpace: 'srgb',
  minFilter: 'nearest',
  magFilter: 'nearest',
})
const screenMaterial = new StandardMaterial({
  baseColorTexture: frame.texture,
  emissiveTexture: frame.texture,
  emissive: '#ffffff',
})

// Call this when the source has a new frame.
frame.update(screenCanvas)
```

Attach `screenMaterial` to a mesh to show the texture. Your app decides when to call `update()`, and the renderer uploads the latest update when it draws. On teardown, dispose of the material if the mesh does not own it, then call `frame.dispose()`.

- `resize(width, height)` replaces the source with a blank frame. Sizes must be positive integers within both `maxDimension` and the device's texture limit.
- Both backends reuse compatible GPU storage for same-size updates and generate mipmaps when requested with `mipmaps: 'generate'` and enabled in the renderer's image quality settings. Pick a mipmap filter if you want the sampler to use the generated levels.
- Keep the CPU-side source available for later uploads and renderer recovery.
