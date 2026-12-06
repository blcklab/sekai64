# Scene and asset validation

## JSON scenes

Sekai64 validates scene documents as data. The loader rejects unsafe object keys and duplicate IDs, reports validation errors with their JSON paths, and only accepts known object types and registered plugin factories. Actions resolve through an explicit registry, and patches are limited to supported paths and operations.

The loader limits the root object list to 10,000 entries, scene hierarchy depth to 64, and general input nesting to 96.

## Assets

Configure `AssetManager` with the URL protocols, request concurrency, and trusted resolvers your application needs. Use cancellation for requests you no longer need. The glTF loader validates the file version, GLB headers and chunks, accessors, and buffer ranges.

Enforce any domain and download-size limits your application needs where it resolves or serves assets.

## Browser features

Register allowed protocols for navigation actions. Your app supplies DOM overlays explicitly and requests immersive XR in response to a user gesture. See [WebXR](xr.md) for the session lifecycle.
