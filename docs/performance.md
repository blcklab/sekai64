# Measure rendering performance

Read `engine.stats` after calling `engine.render()` to see draw calls, triangles, visible and culled objects, pipeline changes, and estimated geometry and texture memory. When using `engine.start()`, the engine also records frame time and smoothed FPS.

When comparing settings or backends, use the same scene, resolution, and quality targets. Let the scene warm up before sampling and record the browser, GPU, backend, and sample size alongside the result.
