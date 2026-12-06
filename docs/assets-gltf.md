# Load glTF, GLB, and VRM models

Use `loadModel()` to load a model and add it to an existing scene. It accepts `.gltf`, `.glb`, and binary `.vrm` files.

```ts
import { loadModel } from '@blcklab/sekai64/gltf'

const model = await loadModel('/models/product.glb', {
  onDiagnostic: diagnostic => console.warn(diagnostic.code, diagnostic.message),
})
scene.add(model)
```

Call `model.dispose()` when you remove the model. It releases the model's geometry, materials, and references to shared textures. For progress reporting or cancellation, pass `onProgress` or an `AbortSignal` as `signal`. Use `GltfLoader` with your own `AssetManager` when several loads need the same cache, request limits, or URL rules.

## What the loader supports

- Triangle meshes with hierarchy, transforms, indices, normals, tangents, vertex colors, and UV sets 0 and 1.
- Sparse accessors for geometry, morph targets, skins, and animation, including accessors without a base buffer view.
- PNG, JPEG, and WebP textures as external files, data URIs, or images embedded in a GLB. For cross-origin assets, serve the model and any external resources with CORS headers.
- Metallic-roughness materials with base-color, normal, emissive, occlusion, and packed metallic-roughness textures. The loader also preserves alpha modes, double-sided materials, and texture sampler settings.
- MToon materials from VRM 0.x and VRM 1.0. See [Toon shading and VRM](anime-rendering.md) for rendering options.

Check `GLTF_LOADER_CAPABILITIES` for the supported formats, texture slots, and extensions. For animated models, [install the animation adapter](animation-and-animated-gltf.md) or pass `animatedFallback: 'static-pose'`. See [Known limitations](limitations.md) for unsupported extensions.

## Draco-compressed models

When the loader encounters `KHR_draco_mesh_compression`, it can fetch the browser decoder on demand. For offline or restricted deployments, serve your own decoder files and pass their directory.

```ts
import { loadModel } from '@blcklab/sekai64/gltf'

const model = await loadModel('/models/product.glb', {
  dracoDecoderPath: '/draco/',
})
```

Pass `draco: false` to disable automatic decoding or supply a `GltfDracoDecoder` as `draco`. See [Streaming and decoders](streaming-decoders.md) for the optional codec bridges.

## Diagnose a model

Use `onDiagnostic` to capture loader messages. For example, `SEKAI_GLTF_UV_SET_MISSING` points to a missing UV set. `SEKAI_GLTF_NORMAL_TANGENT_MISSING` indicates that the renderer reconstructs tangents for the normal map.
