const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const context = vm.createContext({ window: { addEventListener() {} } });
vm.runInContext(fs.readFileSync(path.join(__dirname, '../pilot/map.js'), 'utf8'), context);
const target = (point, bounds, obstacles) => {
  Object.assign(context, { point, bounds, obstacles });
  return JSON.parse(JSON.stringify(vm.runInContext('pinVisibilityTarget(point, bounds, obstacles)', context)));
};
// Full 44×49 marker clearance inside an 800×458 map; the zoom control's
// measured box has already been expanded by that marker's extents and padding.
const bounds = { left: 34, right: 766, top: 58, bottom: 443 };
const zoom = { left: -24, right: 90, top: -5, bottom: 158 };

test('an off-screen northwest pin is moved beside the zoom control, not behind it', () => {
  const point = target({ x: -500, y: -400 }, bounds, [zoom]);
  assert.ok(point.x >= 90 || point.y >= 158);
  assert.ok(point.x >= bounds.left && point.x <= bounds.right);
  assert.ok(point.y >= bounds.top && point.y <= bounds.bottom);
});

test('an already-visible unobscured pin retains its exact anchor', () => {
  const point = { x: 450.125, y: 190.375 };
  assert.deepEqual(target(point, bounds, [zoom, { left: 0, right: 440, top: 240, bottom: 500 }]), point);
});

test('a fully obstructed or off-screen map requests a scroll fallback instead of an obscured target', () => {
  assert.equal(target({ x: 400, y: 200 }, bounds, [{ left: 0, right: 800, top: 0, bottom: 500 }]), null);
  assert.equal(target({ x: 400, y: 200 }, { ...bounds, top: 700 }, []), null);
});
