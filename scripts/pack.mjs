import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(__dirname, '..');
const manifestPath = path.join(root, 'manifest.json');
const manifest = JSON.parse(fs.readFileSync(manifestPath, 'utf8'));

const files = {};
for (const rel of manifest.files || []) {
  const full = path.join(root, rel);
  files[rel] = fs.readFileSync(full).toString('base64');
}

const outDir = path.join(root, 'dist');
fs.mkdirSync(outDir, { recursive: true });
const outFile = path.join(outDir, `${manifest.id}-${manifest.version}.tmplugin`);
fs.writeFileSync(outFile, JSON.stringify({ format: 2, manifest, files }, null, 2) + '\n', 'utf8');
console.log(`Built ${outFile}`);
