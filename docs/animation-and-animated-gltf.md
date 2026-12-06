# Animate a glTF model

Install the animation module when you create the engine, then give the loader an animation adapter. Once the model is in the scene, play a clip through its mixer.

```ts
import { createEngine, createScene } from '@blcklab/sekai64'
import {
  GLTF_ANIMATION_EXTENSION_ID,
  createAnimationRendererModule,
  createGltfAnimationAdapter,
  type GltfAnimationSet,
} from '@blcklab/sekai64/animation'
import { loadModel } from '@blcklab/sekai64/gltf'

const animation = createAnimationRendererModule()
const engine = await createEngine({ canvas: '#app', modules: [animation] })
const scene = createScene()
const model = await loadModel('/models/character.glb', {
  animation: createGltfAnimationAdapter(animation),
})
scene.add(model)

const animationSet = model.asset.getExtension<GltfAnimationSet>(GLTF_ANIMATION_EXTENSION_ID)
const firstClip = animationSet?.clips[0]
if (firstClip) animationSet?.mixer?.play(firstClip, { loop: 'repeat' })
```

Render the scene from `engine.start()` so the engine advances the mixer each frame. The mixer also supports blending, crossfades, seeking, and markers.

For a still preview, load the model with `animatedFallback: 'static-pose'`. If you pass neither an adapter nor a fallback, the loader raises `SEKAI64_GLTF_ANIMATION_MODULE_REQUIRED`. See [Known limitations](limitations.md#animation) for supported interpolation and how skinning works.
