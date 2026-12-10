import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

// A self-contained review copy. No server or deployment is created.
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const out = path.join(root, 'review-output');
await fs.mkdir(out, { recursive: true });
const read = name => fs.readFile(path.join(root, name), 'utf8');
const json = async name => JSON.parse(await read(name));
const safeScript = source => source.replace(/<\/script/gi, '<\\/script');
const embed = async (name, type) => 'data:' + type + ';base64,' + (await fs.readFile(path.join(root, name))).toString('base64');
const dishes = (await json('data/dishes.json')).filter(row => row.status !== 'retired');
const places = (await json('data/places.json')).filter(row => row.status === 'verified');
const dishIds = new Set(dishes.map(row => row.id)), placeIds = new Set(places.map(row => row.id));
const joins = (await json('data/dish-places.json')).filter(row => dishIds.has(row.dishId) && placeIds.has(row.placeId));
const photos = await json('pilot/photos.json');
const guides = await json('data/dish-guides.json');
const imageRecords = [];
for (const [id, photo] of Object.entries(photos)) {
  imageRecords.push([id, await embed(path.join('pilot', photo.src960), 'image/webp')]);
  // Assigned once at runtime, so three properties do not triple the HTML size.
  photo.url = photo.src480 = photo.src960 = '';
  photo.source = null;
}
let leafletCss = await read('pilot/vendor/leaflet/leaflet.css');
for (const name of ['layers.png', 'layers-2x.png', 'marker-icon.png']) {
  const image = await embed('pilot/vendor/leaflet/images/' + name, 'image/png');
  leafletCss = leafletCss.replaceAll('images/' + name, () => image);
}
let html = await read('pilot/index.html');
html = html.replace(/\s*<link rel="stylesheet"[^>]+>/g, '').replace(/\s*<script defer[^>]*><\/script>/g, '');
const styles = '<style>' + leafletCss + '\n' + await read('pilot/pilot.css') + '\n' + await read('pilot/map.css') + '</style>';
// Embedded content is literal data. Replacement strings interpret $&, $` and
// $' as substitution tokens, which can silently alter CSS or break JavaScript.
html = html.replace('</head>', () => styles + '</head>');
const data = `window.TASTE_PREVIEW_DATA=${JSON.stringify([dishes, places, joins, photos, guides])};\nfor(const [id,url] of ${JSON.stringify(imageRecords)}){Object.assign(window.TASTE_PREVIEW_DATA[3][id],{url,src480:url,src960:url})}\nwindow.TASTE_BUNDLED_LEAFLET=true;`;
let scripts = '<script>' + safeScript(data) + '</script>\n';
for (const name of ['vendor/leaflet/leaflet.js', 'core.js', 'basemap.js', 'map.js', 'hotel.js', 'navigation.js', 'pilot.js']) {
  scripts += '<script>' + safeScript(await read('pilot/' + name)) + '</script>\n';
}
html = html.replace('</body>', () => scripts + '</body>');
const destination = path.join(out, 'Taste_Da_Nang_Review.html');
await fs.writeFile(destination, html);
console.log(`Review copy: ${destination} (${(Buffer.byteLength(html) / 1024 / 1024).toFixed(2)} MiB). Maps and directions require internet. Browser storage is scoped to the file or preview origin.`);
