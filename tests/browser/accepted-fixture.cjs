// Keep the accepted catalogue for historical regression scenarios.
// The integrated-catalogue spec separately exercises the full canonical data.
const catalogue = {
  'dishes': require('../fixtures/accepted-20261210/dishes.json'),
  'places': require('../fixtures/accepted-20261210/places.json'),
  'dish-places': require('../fixtures/accepted-20261210/dish-places.json'),
  'dish-guides': require('../fixtures/accepted-20261210/dish-guides.json'),
};
async function useAcceptedFixture(page) {
  for (const [name, data] of Object.entries(catalogue))
    await page.route('**/data/' + name + '.json', route => route.fulfill({json:data}));
}
module.exports = {useAcceptedFixture};
