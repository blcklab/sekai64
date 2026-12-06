# WebXR

For immersive WebXR, create a WebGL2 engine and import the session manager and layer bridge from `@blcklab/sekai64/xr`. Use HTTPS or localhost and start the session from a user gesture.

## Start a VR session

This example uses a canvas, a scene, and a button supplied by your app.

```ts
import { createEngine } from '@blcklab/sekai64'
import { WebGL2Renderer } from '@blcklab/sekai64/renderers/webgl2'
import { XRSessionManager, XRWebGLLayerBridge } from '@blcklab/sekai64/xr'

const engine = await createEngine({ canvas, renderer: 'webgl2' })
if (!(engine.renderer instanceof WebGL2Renderer)) {
  throw new Error('Immersive WebXR requires WebGL2.')
}

const xr = new XRSessionManager()
const layer = new XRWebGLLayerBridge(engine.renderer)
enterButton.disabled = !(await XRSessionManager.isSupported('immersive-vr'))
xr.on('sessionend', () => { enterButton.disabled = false })

enterButton.addEventListener('click', async () => {
  enterButton.disabled = true
  try {
    const session = await xr.requestSession('immersive-vr', {
      referenceSpace: 'local-floor',
    })
    await layer.initialize(session, { depthNear: 0.05, depthFar: 100 })
    engine.stop()
    xr.start(frame => layer.render(scene, frame))
  } catch (error) {
    await xr.end()
    enterButton.disabled = false
    console.error(error)
  }
})
```

If the browser can't provide `local-floor`, the manager can fall back to `local`. Read `xr.referenceSpaceType` after session entry. The frame callback provides `frame.viewer` and `frame.inputs`, including controller handedness, rays, poses, buttons, and axes.

Use `xr.setPlayerRigTransform({ position, yaw })` to move the virtual player while keeping physical headset and controller movement. Your app maps those inputs to actions, locomotion, and collision.

## End a session

Call `await xr.end()` to leave immersive mode. You can listen for `sessionend` to resume desktop rendering. The manager also emits `trackinglost`, `trackingrestored`, and `referencespacereset` events.

On application teardown, await `xr.disposeAsync()`, dispose of the layer, and await `engine.disposeAsync()`. See the [WebXR example](../examples/webxr/src/main.ts) for a complete app.

## Place objects in AR

Request the `hit-test` feature in an `immersive-ar` session and call `enableHitTesting()`. During a frame, pass the native XR frame to `getPlacementMatrix()` or `getPlacementPosition()`. You can create an anchor when the browser and hit result support it.
