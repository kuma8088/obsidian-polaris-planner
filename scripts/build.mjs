// 配る main.js を作る。まとめも縮小もせず、src/main.js をそのまま写す。
// だから、リリースの main.js と src/main.js は1文字も違わない。
// Builds the release main.js: a byte-for-byte copy of src/main.js (no bundling, no minifying).
import { copyFileSync, readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { fileURLToPath } from 'node:url';

const at = name => fileURLToPath(new URL(`../${name}`, import.meta.url));
const manifest = JSON.parse(readFileSync(at('manifest.json'), 'utf8'));
const versions = JSON.parse(readFileSync(at('versions.json'), 'utf8'));
const pkg = JSON.parse(readFileSync(at('package.json'), 'utf8'));
if (pkg.version !== manifest.version || versions[manifest.version] !== manifest.minAppVersion) {
  throw new Error('package.json, manifest.json, versions.json do not agree on the version');
}
copyFileSync(at('src/main.js'), at('main.js'));
for (const name of ['main.js', 'manifest.json', 'styles.css']) {
  console.log(createHash('sha256').update(readFileSync(at(name))).digest('hex'), name);
}
