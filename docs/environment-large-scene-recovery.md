# Environment, large scenes, and recovery

## Light a scene with an environment map

Use `@blcklab/sekai64/environment` to decode a Radiance HDR image, or generate a sky with `@blcklab/sekai64/environment-authoring`. Prefilter the result to prepare diffuse lighting, specular reflections, and a BRDF lookup texture.

```ts
import {
  createProceduralSky,
  packPrefilteredEnvironment,
  prefilterEnvironment,
} from '@blcklab/sekai64/environment-authoring'

const sky = createProceduralSky()
const environment = prefilterEnvironment(sky)
engine.renderer.setEnvironmentMap({
  ...packPrefilteredEnvironment(environment),
  background: true,
})
```

Set `background: true` to show the map behind the scene. You can also use the environment module to apply an HDR resource and a simpler ambient probe.

## Animate clouds

If you're generating a sky, pass `cloudCoverage: 0` to leave room for the animated clouds. With the environment background enabled, use `engine.renderer.setProceduralClouds?.(settings)` to draw moving clouds. Keep the `seed` fixed to preserve the cloud pattern. Use `coverage`, `density`, and `scale` to shape it, and update `offset` and `evolution` over time for drift. Drive `detailOffset` and `detailEvolution` separately for slower movement within the clouds.

To keep distant cloud banks visible as they cross the horizon, tune `horizonExtension`, `horizonCompression`, and `horizonAtmosphericFade`. Clouds draw in the background, behind terrain and other meshes.

## Pick objects in large scenes

Use `@blcklab/sekai64/large-scene` to find nearby mesh bounds before running expensive triangle tests. Its shadow budget manager helps decide which lights get shadow work and at what resolution.

## Recover from graphics loss

Use `@blcklab/sekai64/recovery` to coordinate WebGPU device recreation or WebGL context restoration. Register custom resources with a `restore()` callback and retain the CPU-side data needed to rebuild them.
