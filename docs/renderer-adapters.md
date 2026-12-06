# Integrate a scene or world system

Keep application state in your own scene or world system. In the adapter, map each compiled object ID to a Sekai64 node, and share materials and geometry across objects that use the same resources.

## Share geometry and materials

Track those resources in an engine scope. Set `ownsResources: false` on meshes that reference the shared resources.

```ts
import { BoxGeometry, Mesh } from '@blcklab/sekai64'

const scope = engine.resources.createScope('compiled-world')
const unitBox = scope.track(new BoxGeometry())
const wallMaterial = scope.track(sharedWallMaterial)

const wall = new Mesh({
  geometry: unitBox,
  material: wallMaterial,
  ownsResources: false,
})
wall.scale.set(width, height, thickness)
```

Dispose of the nodes first, then dispose of their shared scope when you unload the world.

## Apply changes and pick objects

- Use `node.setTransform()` and `node.setVisible()` for ordinary updates.
- Use `mesh.setGeometry()` and `mesh.setMaterial()` with explicit ownership when replacing resources.
- Update labels with `textMesh.setText()` and images with `await imageMesh.setSource()`.
- When removing an object, dispose of its node and remove its ID from the adapter map.

Use triangle picking when you need a precise hit on a model or image panel, and bounds picking for coarse tests. For instanced meshes, map the hit's `instanceId` back to the original object. Read `engine.capabilities.features` to determine what the active backend can render.
