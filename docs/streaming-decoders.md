# Streaming and decoders

Use `@blcklab/sekai64/streaming` to prioritize asset requests, deduplicate shared work, cancel tasks, or run tasks in a worker. Leases track when callers still need a shared result.

Use `@blcklab/sekai64/decoders` to register a decoder for your own asset pipeline. The optional bridges take a decoder or transcoder supplied by your app.

- [Draco bridge](../optional-adapters/draco/README.md)
- [Meshopt bridge](../optional-adapters/meshopt/README.md)
- [KTX2/Basis bridge](../optional-adapters/ktx2/README.md)

For Draco-compressed glTF in the browser, the [glTF loader](assets-gltf.md#draco-compressed-models) can fetch its browser decoder on demand.
