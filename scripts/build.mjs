import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { readPublicCatalogue, publicImagePaths } from './public-catalogue.mjs';
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const out = path.join(root, 'dist');
const catalogue = await readPublicCatalogue(root);
const { dishes, places, joins, photos, guides, taxonomy } = catalogue;
await fs.rm(out, { recursive: true, force: true });
await fs.mkdir(out, { recursive: true });
await fs.copyFile(path.join(root, 'index.html'), path.join(out, 'index.html'));
await fs.writeFile(path.join(out, '.nojekyll'), '');
await fs.cp(path.join(root, 'pilot'), path.join(out, 'pilot'), {
  recursive: true, filter: source => !source.endsWith('.md') && path.basename(source) !== 'photos.json'
});
for (const file of publicImagePaths(catalogue)) {
  const target = path.join(out, file);
  await fs.mkdir(path.dirname(target), { recursive: true });
  await fs.copyFile(path.join(root, file), target);
}
await fs.writeFile(path.join(out, 'pilot/photos.json'), JSON.stringify(photos, null, 2) + '\n');
await fs.mkdir(path.join(out, 'data'));
for (const [name, value] of Object.entries({ dishes, places, 'dish-places': joins, taxonomy, 'dish-guides': guides })) {
  await fs.writeFile(path.join(out, 'data', name + '.json'), JSON.stringify(value, null, 2) + '\n');
}
await fs.writeFile(path.join(out, 'robots.txt'), 'User-agent: *\nDisallow: /\n');
console.log(`Built review site: ${dishes.length} dishes, ${places.length} places, ${joins.length} associations. No deployment performed.`);
