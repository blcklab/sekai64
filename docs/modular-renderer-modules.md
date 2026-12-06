# Renderer modules

Pass modules to `createEngine()` to turn on optional features. Importing a subpath gives you the API, and installing its module connects it to the engine.

```ts
import { createEngine } from '@blcklab/sekai64'
import { createAnimationRendererModule } from '@blcklab/sekai64/animation'
import { createRendererRecoveryModule } from '@blcklab/sekai64/recovery'

const engine = await createEngine({
  canvas: '#app',
  modules: [
    createAnimationRendererModule(),
    createRendererRecoveryModule(),
  ],
})
```

The engine sets up dependencies first. It rejects duplicate module IDs, missing dependencies, and cycles. Use `await engine.disposeAsync()` to wait for cleanup in reverse setup order.

The module host reports its capabilities separately from `engine.capabilities`, which describes the active renderer.
