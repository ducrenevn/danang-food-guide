const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const { spawnSync } = require('node:child_process');
const root = path.resolve(__dirname, '..');

test('the standalone review export contains parseable scripts with their original source preserved', () => {
  const build = spawnSync(process.execPath, ['scripts/build-review.mjs'], {
    cwd: root, encoding: 'utf8', timeout: 20000,
  });
  assert.equal(build.status, 0, build.error?.message || build.stderr || build.stdout);
  const html = fs.readFileSync(path.join(root, 'review-output/Taste_Da_Nang_Review.html'), 'utf8');
  const scripts = [...html.matchAll(/<script\b([^>]*)>([\s\S]*?)<\/script>/gi)];
  const sources = ['vendor/leaflet/leaflet.js', 'core.js', 'basemap.js', 'map.js', 'hotel.js', 'dishmap.js', 'navigation.js', 'pilot.js'];
  assert.equal(scripts.length, sources.length + 1, 'Embedded data and every runtime must be present exactly once');
  scripts.forEach(([, attributes, source], index) => {
    assert.doesNotMatch(attributes, /\bsrc\s*=/i, 'The review file must not depend on an external application script');
    const name = index ? sources[index - 1] : 'embedded-data.js';
    assert.doesNotThrow(() => new vm.Script(source, { filename: name }), name + ' must parse after HTML embedding');
    if (index) {
      // The only allowed source transformation escapes closing script tags for
      // the HTML parser. In particular, JavaScript's literal $' must survive.
      const original = fs.readFileSync(path.join(root, 'pilot', name), 'utf8');
      const expected = original.replace(/<\/script/gi, '<\\/script');
      assert.equal(source, expected, name + ' changed while being embedded');
    }
  });
});
