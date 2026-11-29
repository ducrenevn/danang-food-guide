'use strict';

const preview = new URLSearchParams(location.search).get('preview') === '1';
const state = { view: 'dishes', data: {}, taxonomy: {} };
const $ = id => document.getElementById(id);
const buttons = [...document.querySelectorAll('[data-view]')];
const norm = s => String(s ?? '').toLowerCase().normalize('NFD')
  .replace(/[\u0300-\u036f]/g, '').replace(/đ/g, 'd').trim();
const label = s => String(s).replace(/-/g, ' ');
const category = r => state.view === 'dishes' ? r.type :
  state.view === 'food' ? r.cuisine : r.experienceType;

function eligible(row) {
  return row.status === 'verified' || (preview && row.status === 'draft');
}

function rows() {
  const all = state.view === 'dishes' ? state.data.dishes :
    state.data.places.filter(r => r.kind === state.view);
  return all.filter(eligible);
}

function paragraph(article, value, className) {
  if (!value) return;
  const p = document.createElement('p');
  p.textContent = value;
  if (className) p.className = className;
  article.append(p);
}

function render() {
  const all = rows();
  const words = norm($('search').value).split(/\s+/).filter(Boolean);
  const selected = $('category').value;
  const filtered = all.filter(r => {
    const hay = norm([r.name, r.englishName, r.description, r.type, r.region,
      r.cuisine, r.area, r.experienceType, ...(r.mealTimes || [])].filter(Boolean).join(' ')).replace(/-/g, ' ');
    return (!selected || category(r) === selected) && words.every(w => hay.includes(w));
  });
  $('results').replaceChildren();
  $('status').textContent = !all.length ? 'No ' + (state.view === 'dishes' ? 'dishes' : state.view === 'food' ? 'places' : 'experiences') + ' added yet.' :
    !filtered.length ? 'No matching entries. Try clearing filters.' :
    filtered.length + (filtered.length === 1 ? ' entry' : ' entries');
  for (const r of filtered) {
    const article = document.createElement('article');
    article.className = 'card';
    const h = document.createElement('h3');
    h.textContent = r.name;
    if (state.view === 'dishes') h.lang = 'vi';
    else if (r.nameLang) h.lang = r.nameLang;
    article.append(h);
    paragraph(article, r.englishName);
    paragraph(article, r.description);
    if (category(r)) paragraph(article, 'Category: ' + label(category(r)));
    if (r.mealTimes?.length) paragraph(article, 'Best for: ' + r.mealTimes.map(label).join(', '));
    if (r.status === 'draft') paragraph(article, 'Draft · not verified', 'draft');
    $('results').append(article);
  }
}

function switchView(view) {
  state.view = view;
  $('browse').textContent = 'Explore ' + (view === 'food' ? 'places' : view === 'experience' ? 'experiences' : 'dishes');
  $('search').value = '';
  $('category').replaceChildren(new Option('All categories', ''));
  const allowed = view === 'dishes' ? state.taxonomy.dishTypes :
    view === 'food' ? state.taxonomy.cuisines : state.taxonomy.experienceTypes;
  for (const c of allowed) $('category').add(new Option(label(c), c));
  buttons.forEach(b => b.setAttribute('aria-pressed', String(b.dataset.view === view)));
  render();
}

function controls(disabled) {
  [...buttons, $('search'), $('category'), $('clear')].forEach(b => b.disabled = disabled);
}

async function load() {
  controls(true);
  $('retry').hidden = true;
  $('results').replaceChildren();
  $('status').textContent = 'Loading guide…';
  try {
    const names = ['dishes', 'places', 'taxonomy'];
    const data = await Promise.all(names.map(async name => {
      const response = await fetch('./data/' + name + '.json');
      if (!response.ok) throw Error(name);
      return response.json();
    }));
    if (!Array.isArray(data[0]) || !Array.isArray(data[1]) ||
      !['dishTypes', 'cuisines', 'experienceTypes'].every(k => Array.isArray(data[2]?.[k]))) throw Error('Invalid data');
    state.data = { dishes: data[0], places: data[1] };
    state.taxonomy = data[2];
    switchView(state.view);
    controls(false);
  } catch (e) {
    $('status').textContent = 'The guide could not load. Please try again.';
    $('retry').hidden = false;
  }
}

let searchTimer;
$('preview-notice').hidden = !preview;
buttons.forEach(b => b.addEventListener('click', () => switchView(b.dataset.view)));
$('search').addEventListener('input', () => {
  clearTimeout(searchTimer);
  searchTimer = setTimeout(render, 300);
});
$('category').addEventListener('change', render);
$('clear').addEventListener('click', () => {
  $('search').value = '';
  $('category').value = '';
  render();
});
$('retry').addEventListener('click', load);
load();
