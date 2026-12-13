import fs from 'node:fs/promises';
import path from 'node:path';
import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
const core = require('../pilot/core.js');

// Both generated outputs and the browser use the same eligibility projection.
export async function readPublicCatalogue(root) {
  const json = async name => JSON.parse(await fs.readFile(path.join(root, name), 'utf8'));
  const [dishes, places, joins, photos, guides, taxonomy] = await Promise.all([
    'data/dishes.json','data/places.json','data/dish-places.json','pilot/photos.json',
    'data/dish-guides.json','data/taxonomy.json'
  ].map(json));
  return { ...core.publicCatalogue(dishes, places, joins, photos, guides), taxonomy };
}

export function publicImagePaths(catalogue) {
  const files = new Set();
  function add(file) {
    if (typeof file !== 'string' || !/^images\/[a-zA-Z0-9._/-]+$/.test(file) ||
        file.split('/').some(part => part === '..' || part === '.')) {
      throw Error('Unexpected public image path: ' + file);
    }
    files.add(file);
  }
  for (const photo of Object.values(catalogue.photos)) {
    for (const file of [photo.url, photo.src480, photo.src960].filter(Boolean)) {
      if (!file.startsWith('../images/')) throw Error('Photo must be a local image asset: ' + file);
      add(file.slice(3));
    }
  }
  for (const row of [...catalogue.dishes, ...catalogue.places]) if (row.image?.path) add(row.image.path);
  return [...files];
}
