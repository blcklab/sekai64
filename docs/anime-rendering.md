# Toon shading and VRM

Use `shadingModel: 'toon'` on a `StandardMaterial` to add cel shading to a mesh. It works on WebGL2 and WebGPU with the standard material's texture, lighting, and alpha settings.

```ts
import { StandardMaterial } from '@blcklab/sekai64'

const material = new StandardMaterial({
  baseColor: '#eeb7c5',
  shadingModel: 'toon',
  toon: {
    shadeSteps: 3,
    shadowColor: '#77749f',
    rimColor: '#ffe8f0',
    rimStrength: 0.24,
    outlineColor: '#29283b',
    outlineStrength: 0.78,
  },
})
```

In this shading mode, `outlineStrength` darkens the silhouette inside the material shader.

## Render a VRM character

[Load the VRM through the glTF loader](assets-gltf.md). The loader reads supported MToon settings, including shade, shading shift, matcap, and rim textures. For character previews, apply the renderer's character preset to an existing engine.

```ts
import { CHARACTER_VISUAL_PRESET as preset } from '@blcklab/sekai64/renderer'

engine.setColorManagement(preset.colorManagement)
engine.setEnvironmentLighting(preset.environmentLighting)
engine.setShadowOptions(preset.shadows)
engine.setImageQuality(preset.imageQuality)
if (preset.postProcessing) {
  engine.setPostProcessing(preset.postProcessing)
}
```

The preset enables the inverted-hull outline pass for eligible MToon materials with an authored outline width. For close-up product scenes, the same renderer subpath exports `PRODUCT_VISUAL_PRESET`.
