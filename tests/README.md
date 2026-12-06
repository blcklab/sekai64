# Run the tests

From the repository root, install dependencies and run the same check as CI.

```bash
npm ci
npm run check
```

The check builds Sekai64, verifies the public package, then runs the Node test suite. After building, run `npm test` for the suite alone or pass a file directly to Node.

```bash
node --test tests/webgpu-mtoon-shade-texcoord-rc56.test.mjs
```

The suite checks runtime behavior with browser and GPU mocks and checks renderer source for regressions. The Vitest tests under `packages/` are separate from this command.
