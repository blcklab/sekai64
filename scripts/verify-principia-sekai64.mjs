import assert from 'node:assert/strict';
import { readFile, readdir, stat } from 'node:fs/promises';
import { resolve, dirname, extname, relative, sep } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { spawnSync } from 'node:child_process';
import { createServer } from 'node:http';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const exampleRoot = resolve(root, '.principia/playground/sekai64/examples');
const packageRoot = process.argv[2] && resolve(process.argv[2]);
const principiaRoot = process.argv[3] && resolve(process.argv[3]);
const version = '0.8.0-rc.58';
const manifest = JSON.parse(await readFile(resolve(root, '.principia/playground.json'), 'utf8'));
const plugin = manifest.plugins[0];
const fixtures = [];

for (const asset of [plugin.asset, ...plugin.imports.map(entry => entry.asset)]) {
  assert.equal(asset.package, '@blcklab/sekai64');
  assert.equal(asset.version, version);
  if (packageRoot) await stat(resolve(packageRoot, asset.path));
}

for (const { id } of plugin.examples) {
  const directory = resolve(exampleRoot, id);
  const html = await readFile(resolve(directory, 'index.html'), 'utf8');
  const css = await readFile(resolve(directory, 'style.css'), 'utf8');
  const source = await readFile(resolve(directory, 'main.js'), 'utf8');
  const ids = [...html.matchAll(/\bid="([^"]+)"/g)].map(match => match[1]);
  assert.equal(new Set(ids).size, ids.length, `${id}: duplicate IDs`);
  assert.ok(ids.every(value => value.startsWith('sekai64-')), `${id}: unnamespaced ID`);
  for (const match of source.matchAll(/requireElement\('([\w-]+)'\)/g)) {
    assert.ok(ids.includes(`sekai64-${match[1]}`), `${id}: missing ${match[1]}`);
  }
  for (const match of source.matchAll(/numericControl\('([\w-]+)'/g)) {
    for (const suffix of ['', '-value']) {
      assert.ok(ids.includes(`sekai64-${match[1]}${suffix}`), `${id}: missing control`);
    }
  }
  for (const match of html.matchAll(/\bfor="([^"]+)"/g)) {
    assert.ok(ids.includes(match[1]), `${id}: broken label association`);
  }
  assert.ok(!/@import\b|url\s*\(|expression\s*\(|(?:https?:)?\/\/|(?:javascript|data)\s*:|behavior\s*:|-moz-binding/i.test(css));
  const syntax = spawnSync(process.execPath, ['--input-type=module', '--check'], {
    input: source, encoding: 'utf8',
  });
  assert.equal(syntax.status, 0, syntax.stderr);
  fixtures.push({ id, html, css, ids });
  console.log(`DOM and syntax contract passed: ${id}`);
}

if (!packageRoot) {
  console.log('Static checks passed. Supply the installed npm package directory for API checks.');
  process.exit(0);
}

const metadata = JSON.parse(await readFile(resolve(packageRoot, 'package.json'), 'utf8'));
assert.equal(metadata.name, '@blcklab/sekai64');
assert.equal(metadata.version, version);
const api = await import(pathToFileURL(resolve(packageRoot, plugin.asset.path)));
const controls = await import(pathToFileURL(resolve(packageRoot, plugin.imports[0].asset.path)));
for (const name of [
  'createEngine', 'Scene', 'Node', 'PerspectiveCamera', 'Mesh', 'BoxGeometry',
  'SphereGeometry', 'CylinderGeometry', 'StandardMaterial', 'AmbientLight',
  'DirectionalLight', 'PointLight', 'EnvironmentLight',
]) {
  assert.equal(typeof api[name], 'function', `Missing export ${name}`);
}
assert.equal(typeof controls.OrbitControls, 'function');
const scene = new api.Scene();
const material = new api.StandardMaterial({ baseColor: '#d3b087', metallic: 0.75 });
const mesh = new api.Mesh({ geometry: new api.SphereGeometry(), material, ownsResources: true });
scene.add(mesh);
material.setMetallic(0.5).setRoughness(0.4);
mesh.setGeometry(new api.BoxGeometry());
scene.updateWorldMatrix();
assert.equal(material.metallic, 0.5);
assert.equal(material.roughness, 0.4);
scene.dispose();
console.log('Published package exports and headless scene operations passed.');

if (!principiaRoot) {
  console.log('Supply a Principia checkout as the third argument to test the actual sanitizer and GPU rendering.');
  process.exit(0);
}

// Use the real package and DOMPurify in a local sandbox with the same resource
// restrictions as Principia. No CDN or arbitrary network requests are needed.
const { chromium } = await import(pathToFileURL(resolve(principiaRoot, 'node_modules/playwright/index.mjs')));
const sanitizer = resolve(principiaRoot, 'node_modules/dompurify/dist/purify.js');
const server = createServer(async (request, response) => {
  try {
    const pathname = decodeURIComponent(new URL(request.url, 'http://localhost').pathname);
    response.setHeader('Access-Control-Allow-Origin', '*');
    if (pathname === '/') {
      response.setHeader('Content-Type', 'text/html');
      response.end('<!doctype html><html><body></body></html>');
      return;
    }
    let base;
    let target;
    if (pathname.startsWith('/package/')) {
      base = packageRoot;
      target = resolve(base, pathname.slice('/package/'.length));
    } else if (pathname.startsWith('/examples/')) {
      base = exampleRoot;
      target = resolve(base, pathname.slice('/examples/'.length));
    } else {
      response.writeHead(404).end();
      return;
    }
    const local = relative(base, target);
    if (local === '..' || local.startsWith(`..${sep}`) || extname(target) !== '.js') {
      response.writeHead(403).end();
      return;
    }
    response.setHeader('Content-Type', 'text/javascript');
    response.end(await readFile(target));
  } catch {
    response.writeHead(404).end();
  }
});
await new Promise((ready, reject) => {
  server.once('error', reject);
  server.listen(0, '127.0.0.1', ready);
});
const origin = `http://127.0.0.1:${server.address().port}`;
let browser;
try {
  browser = await chromium.launch({
    args: ['--enable-webgl', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'],
  });
  const page = await browser.newPage({ viewport: { width: 1120, height: 900 } });
  for (const fixture of fixtures) {
    await page.goto(origin);
    await page.addScriptTag({ path: sanitizer });
    await page.evaluate(({ fixture, origin }) => {
      const safeHtml = DOMPurify.sanitize(fixture.html, {
        ALLOWED_TAGS: [
          'div', 'section', 'article', 'header', 'footer', 'main', 'nav', 'aside',
          'button', 'input', 'textarea', 'select', 'option', 'label', 'fieldset', 'legend',
          'pre', 'code', 'span', 'p', 'br', 'strong', 'em', 'small', 'mark',
          'h1', 'h2', 'h3', 'h4', 'h5', 'h6', 'ul', 'ol', 'li', 'table', 'caption',
          'colgroup', 'col', 'thead', 'tbody', 'tfoot', 'tr', 'th', 'td',
          'details', 'summary', 'progress', 'meter', 'canvas',
        ],
        ALLOWED_ATTR: [
          'id', 'class', 'title', 'role', 'aria-label', 'aria-hidden', 'aria-live',
          'aria-controls', 'aria-expanded', 'aria-pressed', 'aria-selected',
          'type', 'name', 'value', 'placeholder', 'disabled', 'readonly', 'checked',
          'selected', 'multiple', 'required', 'min', 'max', 'step', 'rows', 'cols',
          'for', 'open', 'width', 'height', 'colspan', 'rowspan', 'scope',
        ],
        FORBID_ATTR: ['src', 'srcset', 'href', 'action', 'formaction', 'poster', 'autofocus', 'contenteditable', 'tabindex', 'style'],
        ALLOW_ARIA_ATTR: true,
      });
      const probe = document.createElement('div');
      probe.innerHTML = safeHtml;
      for (const id of fixture.ids) {
        if (!probe.querySelector(`#${CSS.escape(id)}`)) throw new Error(`Sanitizer removed ${id}`);
      }
      const iframe = document.createElement('iframe');
      iframe.setAttribute('sandbox', 'allow-scripts');
      iframe.style.cssText = 'width:100%;height:850px;border:0';
      const runner = `
        try {
          const module = await import('${origin}/package/dist/index.js');
          const controls = await import('${origin}/package/dist/controls/index.js');
          const { run } = await import('${origin}/examples/${fixture.id}/main.js');
          const cleanup = await run({ module, imports: { controls }, inputs: {} });
          window.addEventListener('pagehide', () => cleanup?.(), { once: true });
          document.body.dataset.result = 'passed';
        } catch (error) {
          document.body.dataset.result = 'failed';
          document.body.dataset.error = error.message;
        }
      `;
      iframe.srcdoc = `<!doctype html><html><head><meta http-equiv="Content-Security-Policy" content="default-src 'none'; script-src 'unsafe-inline' blob: ${origin}; style-src 'unsafe-inline'; connect-src 'none'; img-src data: blob:; worker-src 'none'"><style>${fixture.css}</style></head><body>${safeHtml}<script type="module">${runner}</script></body></html>`;
      document.body.append(iframe);
    }, { fixture, origin });
    const frame = page.frameLocator('iframe');
    await frame.locator('body[data-result]').waitFor({ timeout: 60000 });
    const body = frame.locator('body');
    assert.equal(await body.getAttribute('data-result'), 'passed', await body.getAttribute('data-error'));
    await frame.locator('#sekai64-spin').click();
    await frame.locator('#sekai64-shadow-toggle').click();
    await frame.locator('#sekai64-home-view').click();
    const ranges = frame.locator('input[type="range"]');
    for (let i = 0; i < await ranges.count(); i++) await ranges.nth(i).press('ArrowRight');
    await page.waitForTimeout(500);
    assert.ok((await frame.locator('#sekai64-status').textContent()).startsWith('Renderer active'), fixture.id);
    const triangles = (await frame.locator('#sekai64-triangles').textContent()).replace(/[^0-9]/g, '');
    assert.ok(Number(triangles) > 0, `${fixture.id}: no triangles rendered`);
    console.log(`Browser renderer passed: ${fixture.id} (${await frame.locator('#sekai64-backend').textContent()})`);
  }
} finally {
  await browser?.close();
  await new Promise(ready => server.close(ready));
}
