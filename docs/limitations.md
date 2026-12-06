# Known limitations

## Animation

- Skinning and morph targets use CPU deformation and upload updated geometry to the GPU.
- glTF animation supports `LINEAR` and `STEP` interpolation for translation, rotation, scale, and weights. It lacks `CUBICSPLINE` support, additive layers, animation graphs, and root-motion policies.

## Assets and materials

- The glTF loader lacks support for Meshopt, KTX2/Basis, `KHR_texture_transform`, glTF cameras, and `KHR_lights_punctual`. The optional codec bridges are available for custom pipelines.
- Some advanced glTF material extensions import scalar and color factors only. Refractive transmission and volume are approximate, and iridescence and animated MToon UVs are unsupported.
- Streaming provides scheduling and worker execution. Progressive mesh or texture refinement and HTTP range streaming need separate application support.

## Rendering and recovery

- Environment maps use equirectangular storage. Spot lights render on both backends, with shadows limited to supported light types.
- Immersive WebXR uses WebGL2. Wireframe and full GPU post-processing graphs are unsupported.
- Test recovery on the devices you support. Keep source data for custom resources or provide a way to reconstruct it.
