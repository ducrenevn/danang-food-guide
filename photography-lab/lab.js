const state = {
  manifest: null,
  activeDish: 'all',
  selections: {}
};

const rootEl = document.getElementById('gallery-root');
const tablistEl = document.getElementById('dish-tablist');
const summaryEl = document.getElementById('selection-summary');
const copyBtn = document.getElementById('copy-selection');
const copyStatus = document.getElementById('copy-status');

function el(tag, className, text) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text !== undefined) node.textContent = text;
  return node;
}

function updateSummary() {
  if (!state.manifest) return;
  const picks = state.manifest.dishes.map(d => `${d.id}: ${state.selections[d.id] || d.approvedId || d.recommendedId}`);
  summaryEl.textContent = picks.join('  ·  ');
}

function buildTabs(dishes) {
  const allBtn = document.getElementById('tab-all');
  const totalCands = dishes.reduce((sum, d) => sum + d.candidates.length, 0);
  allBtn.textContent = `All ${dishes.length} Dishes (${totalCands})`;
  allBtn.addEventListener('click', () => selectTab('all'));

  for (const dish of dishes) {
    const btn = el('button', '', `${dish.name} (${dish.candidates.length})`);
    btn.type = 'button';
    btn.role = 'tab';
    btn.id = `tab-${dish.id}`;
    btn.setAttribute('aria-selected', 'false');
    btn.dataset.dishTab = dish.id;
    btn.addEventListener('click', () => selectTab(dish.id));
    tablistEl.append(btn);
  }
}

function selectTab(dishId) {
  state.activeDish = dishId;
  for (const btn of tablistEl.querySelectorAll('[role="tab"]')) {
    const active = btn.dataset.dishTab === dishId;
    btn.setAttribute('aria-selected', String(active));
  }
  for (const sec of rootEl.querySelectorAll('.dish-section')) {
    const visible = dishId === 'all' || sec.dataset.dishId === dishId;
    sec.hidden = !visible;
  }
}

function createMockups(dish, cand) {
  const box = el('div', 'mockups');
  const row = el('div', 'mockup-row-grid-list');

  // 1. Discovery 4:3 card
  const gridWrap = el('div');
  gridWrap.append(el('p', 'mockup-label', 'Discovery 4:3 Card'));
  const card = el('article', 'app-card');
  const cardPhoto = el('div', 'photo');
  const cardImg = el('img');
  cardImg.src = cand.file;
  cardImg.alt = `${dish.name} candidate ${cand.id} in 4:3 discovery card`;
  cardImg.loading = 'lazy';
  cardPhoto.append(cardImg);

  const cardCopy = el('div', 'app-card-copy');
  const h4 = el('h4', '', dish.name);
  h4.lang = 'vi';
  cardCopy.append(h4, el('p', 'en', dish.englishName), el('p', 'cue', dish.mealCue));
  card.append(cardPhoto, cardCopy);
  gridWrap.append(card);

  // 2. List thumbnail card
  const listWrap = el('div');
  listWrap.append(el('p', 'mockup-label', 'List Thumbnail'));
  const listCard = el('article', 'app-list-card');
  const listPhoto = el('div', 'photo');
  const listImg = el('img');
  listImg.src = cand.file;
  listImg.alt = `${dish.name} candidate ${cand.id} in list thumbnail`;
  listImg.loading = 'lazy';
  listPhoto.append(listImg);

  const listCopy = el('div', 'app-card-copy');
  const lh4 = el('h4', '', dish.name);
  lh4.lang = 'vi';
  listCopy.append(lh4, el('p', 'en', dish.englishName), el('p', 'cue', dish.mealCue));
  listCard.append(listPhoto, listCopy);
  listWrap.append(listCard);

  row.append(gridWrap, listWrap);

  // 3. Detail 16:10 hero
  const heroWrap = el('div', 'app-hero');
  heroWrap.append(el('p', 'mockup-label', 'Detail Hero 16:10 Crop'));
  const heroPhoto = el('div', 'photo');
  const heroImg = el('img');
  heroImg.src = cand.file;
  heroImg.alt = `${dish.name} candidate ${cand.id} in 16:10 detail hero`;
  heroImg.loading = 'lazy';
  heroPhoto.append(heroImg);
  heroWrap.append(heroPhoto);

  box.append(row, heroWrap);
  return box;
}

function createCandidatePanel(dish, cand) {
  const isSelected = state.selections[dish.id] === cand.id;
  const panel = el('article', `candidate-panel${isSelected ? ' is-selected' : ''}`);
  panel.dataset.candId = cand.id;

  const top = el('div', 'cand-top');
  const idRow = el('div', 'cand-id-row');
  idRow.append(el('code', 'stable-id', cand.id));
  if (dish.approvedId === cand.id) {
    idRow.append(el('span', 'approved-badge', 'Owner Approved'));
  }
  const badge = el('span', 'rank-badge', cand.rank ? `Rank ${cand.rank} · ${cand.badge}` : cand.badge);
  badge.dataset.rank = String(cand.rank || '');
  idRow.append(badge);

  const label = el('label', 'select-label');
  const radio = el('input');
  radio.type = 'radio';
  radio.name = `pick-${dish.id}`;
  radio.value = cand.id;
  radio.checked = isSelected;
  radio.addEventListener('change', () => {
    state.selections[dish.id] = cand.id;
    const section = panel.closest('.dish-section');
    for (const p of section.querySelectorAll('.candidate-panel')) {
      p.classList.toggle('is-selected', p.dataset.candId === cand.id);
    }
    updateSummary();
  });
  label.append(radio, document.createTextNode('Select'));
  top.append(idRow, label);

  const mockups = createMockups(dish, cand);

  const meta = el('dl', 'meta-list');
  const rows = [
    ['Asset', `${cand.file} (${cand.width}×${cand.height}px, ${cand.sizeKB} KB, q=${cand.quality})`],
    ['Setting', cand.setting],
    ['Framing', cand.framing],
    ['Assessment', cand.rationale]
  ];
  for (const [k, v] of rows) {
    meta.append(el('dt', '', k), el('dd', '', v));
  }

  panel.append(top, mockups, meta);

  if (cand.limitations && cand.limitations !== 'None notable; minor background herb basket adds context without clutter.') {
    panel.append(el('p', 'limitation-note', `Note: ${cand.limitations}`));
  }

  const prov = el('p', 'provenance-tag', `Illustrative AI-generated dish study · ${state.manifest.generator.tool} · ${state.manifest.generatedAt}`);
  panel.append(prov);

  return panel;
}

function renderGallery(manifest) {
  rootEl.replaceChildren();
  for (const dish of manifest.dishes) {
    state.selections[dish.id] = dish.approvedId || dish.recommendedId;

    const section = el('section', 'dish-section');
    section.dataset.dishId = dish.id;

    const head = el('div', 'dish-header');
    const title = el('h2', '', `${dish.name} — ${dish.englishName}`);
    title.lang = 'vi';
    head.append(title, el('p', 'muted', dish.description));

    const grid = el('div', 'dish-grid');
    for (const cand of dish.candidates) {
      grid.append(createCandidatePanel(dish, cand));
    }

    section.append(head, grid);
    rootEl.append(section);
  }
  updateSummary();
}

// Theme and breakpoint controls
document.querySelectorAll('[data-theme-btn]').forEach(btn => {
  btn.addEventListener('click', () => {
    const theme = btn.dataset.themeBtn;
    if (theme === 'cool') document.documentElement.dataset.theme = 'cool';
    else delete document.documentElement.dataset.theme;
    document.querySelectorAll('[data-theme-btn]').forEach(b => {
      b.setAttribute('aria-pressed', String(b === btn));
    });
  });
});

document.querySelectorAll('[data-bp-btn]').forEach(btn => {
  btn.addEventListener('click', () => {
    rootEl.dataset.bp = btn.dataset.bpBtn;
    document.querySelectorAll('[data-bp-btn]').forEach(b => {
      b.setAttribute('aria-pressed', String(b === btn));
    });
  });
});

copyBtn.addEventListener('click', async () => {
  if (!state.manifest) return;
  const text = state.manifest.dishes
    .map(d => `${d.name} (${d.id}): ${state.selections[d.id]}`)
    .join('\n');
  try {
    await navigator.clipboard.writeText(text);
    copyStatus.textContent = 'Copied to clipboard';
  } catch {
    copyStatus.textContent = text;
  }
  setTimeout(() => { copyStatus.textContent = ''; }, 3000);
});

fetch('./manifest.json')
  .then(r => {
    if (!r.ok) throw new Error(`HTTP ${r.status}`);
    return r.json();
  })
  .then(manifest => {
    state.manifest = manifest;
    buildTabs(manifest.dishes);
    renderGallery(manifest);
  })
  .catch(err => {
    rootEl.replaceChildren(el('p', 'limitation-note', `Could not load manifest.json (${err.message}). Serve this folder over HTTP.`));
  });
