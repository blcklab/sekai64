# Build an explorable world

Use the buildings, collision, and controls subpaths to put a first-person camera inside a building. Add the building before indexing collision meshes so their world transforms are up to date.

```ts
import { createBuilding } from '@blcklab/sekai64/buildings'
import { CapsuleCharacterController, CollisionWorld } from '@blcklab/sekai64/collision'
import { FirstPersonControls } from '@blcklab/sekai64/controls'

const building = createBuilding({
  width: 20,
  depth: 30,
  floors: 2,
  floorHeight: 4,
  openings: [{ type: 'door', wall: 'front', width: 2, height: 2.5 }],
})
scene.add(building)
scene.updateWorldMatrix()

const world = new CollisionWorld(4)
world.addScene(scene)
const character = new CapsuleCharacterController({
  world,
  radius: 0.32,
  height: 1.7,
  stepHeight: 0.28,
})
const controls = new FirstPersonControls({ camera, target: window, collision: character })
```

By default, `world.addScene()` indexes meshes tagged `collision`. Call `controls.update(deltaTime)` before rendering each frame and dispose of the controls on teardown. Add an `InteractionManager` from `@blcklab/sekai64/interaction` to select or click objects.

The collision API handles walking against architectural surfaces. See the [explorable store example](../examples/explorable-store/src/main.ts) for a full setup.
