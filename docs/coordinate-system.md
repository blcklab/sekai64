# Coordinates and camera controls

Sekai64 uses a right-handed coordinate system. Up is `+Y`, right is `+X`, and cameras look along local `-Z`. Matrices are column-major. A node's default transform applies scale, XYZ Euler rotation, then translation. Angles use radians, with perspective field of view in degrees.

The shared camera projection uses a clip-space depth range of `-1` to `1`. WebGPU remaps it to `0` to `1` during rendering.

## Camera controls

Add orbit controls to the camera and canvas from your scene.

```ts
import { OrbitControls } from '@blcklab/sekai64/controls'

camera.position.set(3, 2, 5)
camera.lookAt([0, 1, 0])

const controls = new OrbitControls({
  camera,
  target: [0, 1, 0],
  eventTarget: canvas,
})

engine.start(({ deltaTime }) => {
  controls.update(deltaTime)
  engine.render(scene, camera)
})
```

Use `controls.focus(target, distance)` to retarget an orbit camera, and call `controls.dispose()` when you remove it. For a custom follow camera, update its position and call `camera.lookAt(target)` each frame. For walking, see [Explorable worlds](explorable-worlds.md) for a first-person setup.
