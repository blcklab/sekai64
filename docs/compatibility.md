# Compatibility and release channels

Install `@blcklab/sekai64@next` for the current 0.8 release candidate. Optional module APIs may change before 0.8 stabilizes.

## Rendering

- Use `renderer: 'auto'` to try WebGPU with WebGL2 as a fallback. Choose `renderer: 'webgl2'` for immersive [WebXR](xr.md).
- Check `engine.capabilities.backend` and `engine.capabilities.features` after initialization.
- The package provides ESM and TypeScript declarations. Repository commands require Node.js 22.12 or later.

Install Sekai64 once and import optional features from their own subpaths. [Renderer modules](modular-renderer-modules.md) explains how to enable and dispose of modules. See [Known limitations](limitations.md) before choosing a feature for your app.
