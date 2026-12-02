# Sekai64 Rendering Studio

The Principia playground pins `@blcklab/sekai64@0.8.0-rc.56` and runs the actual renderer in an isolated DOM iframe. It does not substitute a Canvas 2D preview or depend on a third-party 3D engine.

## Examples

- **Rendering Studio:** orbital sculpture with procedural meshes, material controls, camera orbit and live frame statistics.
- **Material Laboratory:** five material samples with an editable center sphere.
- **Lighting & Shadows:** adjustable directional light and colored point light, shadow maps and orbit camera.
- **Toon Gallery:** compare PBR and toon shading, including adjustable bands and rim strength.
- **Geometry Gallery:** box, sphere and cylinder with editable sphere tessellation and object transforms.
- **Backend Observatory:** attempts WebGPU, then creates a fresh canvas for WebGL2 fallback if initialization fails.

The first five examples explicitly select WebGL2 to avoid relying on WebGPU availability in embedded previews. Browser GPU access and iframe policy still determine whether rendering succeeds. The backend label is obtained from the actual engine capabilities; it is not a hardcoded status.

## Verify locally

Run from the repository root:

```bash
node scripts/verify-principia-sekai64.mjs

CHECK_DIR=$(mktemp -d)
npm install --prefix "$CHECK_DIR" --no-save --ignore-scripts @blcklab/sekai64@0.8.0-rc.56
node scripts/verify-principia-sekai64.mjs "$CHECK_DIR/node_modules/@blcklab/sekai64"
```

For the optional browser preflight, use an existing Principia checkout with its dependencies and Chromium installed:

```bash
node scripts/verify-principia-sekai64.mjs \
  "$CHECK_DIR/node_modules/@blcklab/sekai64" \
  ~/blcklab/principia
```

The browser preflight runs the actual npm package after sanitization inside a local opaque-origin iframe with a restrictive CSP. It verifies that all controls survive sanitization, checks rendered triangle counts, and exercises controls. It does not establish CDN availability or actual hardware WebGPU performance.

## Publish and screenshot

Commit `principia.config.json`, `.principia`, this document, and the verification script to the repository. If a configuration already exists, merge its playground manifest setting instead of overwriting navigation or branding. Open the repository on Principia and select Rendering Studio. Use the expanded preview, leave rotation paused, and adjust roughness, metalness, exposure and camera to compose the screenshot. For a second image, try Material Laboratory or Toon Gallery.

The examples use only procedural local meshes and lights: no remote model assets, HDR downloads, animation modules, or changes to the sandbox policy. WebGPU can be unavailable inside an opaque-origin iframe; use WebGL2 in that case. glTF/VRM asset loading and optional renderer modules are intentionally outside this integration.
