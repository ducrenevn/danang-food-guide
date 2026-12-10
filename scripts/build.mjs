import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const out = path.join(root, 'dist');
await fs.rm(out, { recursive: true, force: true });
await fs.mkdir(out, { recursive: true });
await fs.copyFile(path.join(root, 'index.html'), path.join(out, 'index.html'));
await fs.writeFile(path.join(out, '.nojekyll'), '');
for (const dir of ['pilot', 'images']) {
  await fs.cp(path.join(root, dir), path.join(out, dir), { recursive: true, filter: source => !source.endsWith('.md') });
}
await fs.mkdir(path.join(out, 'data'));
const read = async name => JSON.parse(await fs.readFile(path.join(root, 'data', name + '.json'), 'utf8'));
const dishes = (await read('dishes')).filter(d => d.status !== 'retired');
const places = (await read('places')).filter(p => p.status === 'verified');
const dishIds = new Set(dishes.map(d => d.id)), placeIds = new Set(places.map(p => p.id));
const joins = (await read('dish-places')).filter(j => dishIds.has(j.dishId) && placeIds.has(j.placeId));
for (const [name, value] of Object.entries({ dishes, places, 'dish-places': joins, taxonomy: await read('taxonomy'), 'dish-guides': await read('dish-guides') })) {
  await fs.writeFile(path.join(out, 'data', name + '.json'), JSON.stringify(value, null, 2) + '\n');
}
await fs.writeFile(path.join(out, 'robots.txt'), 'User-agent: *\nDisallow: /\n');
console.log(`Built review site: ${dishes.length} dishes, ${places.length} places, ${joins.length} associations. No deployment performed.`);
