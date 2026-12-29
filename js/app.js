import {
  ACCESSORY_TABS,
  CLOTHING_CATEGORIES,
  makeItemSvg
} from './data.js';
import { NAMED_COLORS, processUploadedPhoto } from './color.js';
import { generateOutfits, getSwapAlternatives } from './engine.js';
import { computeWearStreak, getDefaultState, loadState, saveState } from './store.js';
import {
  renderAddItemSheet,
  renderInspireDrawer,
  renderItemDetailSheet,
  renderLooksDrawer,
  renderMainApp,
  renderOutfitDetailSheet,
  renderProfileDrawer,
  renderSearchDrawer,
  renderSlotSwapSheet
} from './views.js';

let state = loadState();

const ui = {
  closetKind: 'all',
  closetSearch: '',
  closetColorFilter: 'all',
  closetStyleFilter: 'all',
  closetOnlyClean: false,
  dropFilter: 'all',
  runwayIndex: 1, // Center look (Look 2) initially, matching Kerbside
  runwayAutoplay: false,
  hidePosterHud: false,
  inspireStyleId: state.user.tasteProfile?.favoriteStyles?.[0] || 'goth',
  create: {
    occasionId: null,
    styleIds: [],
    blendMode: false,
    accessoryLevel: 'balanced',
    seasonFilter: 'all',
    mustIncludeId: null,
    lockedSlots: {},
    isGenerating: false,
    result: null
  },
  quizDraft: {
    favoriteStyles: [...(state.user.tasteProfile?.favoriteStyles || ['goth', 'old_money'])],
    usualColors: [...(state.user.tasteProfile?.usualColors || ['black', 'cream'])],
    fitPreference: state.user.tasteProfile?.fitPreference || 'oversized',
    genderExpression: state.user.tasteProfile?.genderExpression || 'fluid / no preference'
  },
  addDraft: null,
  bulkQueue: [],
  activeDrawer: null
};

const mainEl = document.getElementById('app-main');
const savedBadgeEl = document.getElementById('saved-count-badge');
const navEl = document.getElementById('sticky-nav');
const backdropEl = document.getElementById('sheet-backdrop');
const sheetEl = document.getElementById('sheet-panel');
const toastStackEl = document.getElementById('toast-stack');
const introEl = document.getElementById('intro-overlay');

let autoplayTimer = null;

// Intro split-curtain reveal
setTimeout(() => {
  if (introEl) {
    introEl.classList.add('done');
    setTimeout(() => introEl.remove(), 700);
  }
}, 260);

// Sticky header hairline on scroll
window.addEventListener('scroll', () => {
  if (navEl) navEl.classList.toggle('fill', window.scrollY > 8);
}, { passive: true });

function showToast(message) {
  while (toastStackEl.children.length >= 2) {
    toastStackEl.firstElementChild.remove();
  }
  const el = document.createElement('div');
  el.className = 'toast';
  el.textContent = message;
  toastStackEl.appendChild(el);
  setTimeout(() => {
    el.style.opacity = '0';
    setTimeout(() => el.remove(), 220);
  }, 2400);
}

function checkMilestones() {
  const activeCount = state.items.filter(i => !i.archivedFlag).length;
  const streak = computeWearStreak(state.wearLogs);
  const checks = [
    { key: 'items_5', cond: activeCount >= 5, msg: 'First 5 items added' },
    { key: 'items_15', cond: activeCount >= 15, msg: '15 items ready — Engine unlocked' },
    { key: 'first_save', cond: state.savedOutfits.length >= 1, msg: 'First look saved' },
    { key: 'streak_7', cond: streak >= 7, msg: '7-day wear streak' }
  ];
  for (const c of checks) {
    if (c.cond && !state.milestonesUnlocked.includes(c.key)) {
      state.milestonesUnlocked.push(c.key);
      showToast(c.msg);
    }
  }
}

function createFreshDraft(overrides = {}) {
  const kind = overrides.kind || 'clothing';
  const catList = kind === 'accessory' ? ACCESSORY_TABS : CLOTHING_CATEGORIES;
  const cat = catList[0];
  const subType = cat.subTypes[0];
  const colorName = overrides.primaryColorName || 'black';
  const colorHex = overrides.primaryColorHex || '#121215';
  const svg = makeItemSvg(subType, colorHex, colorName === 'black' ? '#C5CAD3' : '#121215');

  return {
    kind,
    category: cat.id,
    subType,
    name: overrides.name || `${colorName.charAt(0).toUpperCase() + colorName.slice(1)} ${subType}`,
    primaryColorName: colorName,
    primaryColorHex: colorHex,
    pattern: 'solid',
    material: 'cotton',
    season: 'all-year',
    formality: 2,
    styleTags: ['casual', 'minimalist'],
    imageUrl: overrides.imageUrl || svg,
    cutoutUrl: overrides.cutoutUrl || svg,
    queueIndex: 0,
    queueTotal: 1,
    ...overrides
  };
}

function openSheet(html, drawerType = null) {
  ui.activeDrawer = drawerType;
  sheetEl.innerHTML = html;
  backdropEl.classList.remove('hidden');
  sheetEl.classList.remove('hidden');
  document.documentElement.style.overflow = 'hidden';
  document.body.style.overflow = 'hidden';
}

function closeSheet() {
  ui.activeDrawer = null;
  backdropEl.classList.add('hidden');
  sheetEl.classList.add('hidden');
  sheetEl.innerHTML = '';
  document.documentElement.style.overflow = '';
  document.body.style.overflow = '';
}

function syncDropProgress() {
  const track = document.getElementById('drop-track');
  const fill = document.getElementById('drop-prog-fill');
  if (!track || !fill) return;
  const update = () => {
    const max = track.scrollWidth - track.clientWidth;
    const ratio = max > 0 ? track.scrollLeft / max : 0;
    fill.style.width = `${Math.max(20, Math.min(100, Math.round(20 + ratio * 80)))}%`;
  };
  track.addEventListener('scroll', update, { passive: true });
  update();
}

function bindRunwaySwipe() {
  const ring = document.getElementById('runway-ring');
  if (!ring) return;
  let startX = 0;
  let dragging = false;
  ring.addEventListener('pointerdown', (e) => {
    if (e.target.closest('.tag')) return;
    dragging = true;
    startX = e.clientX;
  });
  ring.addEventListener('pointerup', (e) => {
    if (!dragging) return;
    dragging = false;
    const dx = e.clientX - startX;
    if (Math.abs(dx) > 42) {
      stepRunway(dx < 0 ? 1 : -1);
    }
  });
}

function stepRunway(delta) {
  const total = ui.create.result?.outfits?.length || 3;
  ui.runwayIndex = (ui.runwayIndex + delta + total) % total;
  render();
}

function render() {
  saveState(state);
  if (savedBadgeEl) {
    savedBadgeEl.textContent = `(${state.savedOutfits.length})`;
  }
  mainEl.innerHTML = renderMainApp(state, ui);
  syncDropProgress();
  bindRunwaySwipe();
}

function runOutfitGeneration() {
  const c = ui.create;
  if (!c.occasionId || !c.styleIds.length) return;

  state.lastCreatedChoice = {
    occasionId: c.occasionId,
    styleIds: [...c.styleIds]
  };

  c.isGenerating = true;
  render();

  setTimeout(() => {
    c.result = generateOutfits({
      items: state.items,
      occasionId: c.occasionId,
      styleIds: c.styleIds,
      seasonFilter: c.seasonFilter,
      mustIncludeId: c.mustIncludeId,
      accessoryLevel: c.accessoryLevel,
      lockedSlots: c.lockedSlots,
      reactions: state.reactions,
      tasteProfile: state.user.tasteProfile
    });
    c.isGenerating = false;
    ui.runwayIndex = 0;
    render();
    document.getElementById('runway-ring')?.scrollIntoView({ behavior: 'smooth', block: 'center' });
  }, 340);
}

function findOutfitByRef(outfitId, comboKey) {
  const fromGen = ui.create.result?.outfits?.find(o => o.id === outfitId || (comboKey && o.comboKey === comboKey));
  if (fromGen) return fromGen;
  const fromSaved = state.savedOutfits.find(o => o.comboKey === comboKey || o.id === outfitId);
  if (fromSaved) return fromSaved;
  // Also allow preview looks to be saved/worn directly!
  const activeItems = state.items.filter(i => !i.archivedFlag);
  const previewTop = activeItems.find(i => i.id === 'it_5') || activeItems[0];
  const previewBot = activeItems.find(i => i.id === 'it_9') || activeItems[1];
  const previewShoe = activeItems.find(i => i.id === 'it_15') || activeItems[2];
  if (outfitId?.startsWith('prev_')) {
    return {
      id: outfitId,
      comboKey: comboKey || [previewTop?.id, previewBot?.id, previewShoe?.id].filter(Boolean).sort().join('|'),
      occasionId: 'casual_hangout',
      styleIds: ['goth'],
      styleLabel: 'Curated Closet Look',
      score: 92,
      reasonText: 'Assembled directly from your real wardrobe pieces.',
      items: [previewTop, previewBot, previewShoe].filter(Boolean)
    };
  }
  return null;
}

// Global Click Delegation
document.addEventListener('click', (e) => {
  const target = e.target.closest('[data-action]');
  if (!target) return;
  const action = target.dataset.action;

  if (action === 'scroll-to') {
    document.getElementById(target.dataset.target)?.scrollIntoView({ behavior: 'smooth' });
  } else if (action === 'close-sheet') {
    closeSheet();
  } else if (action === 'open-search') {
    openSheet(renderSearchDrawer(state, ui), 'search');
  } else if (action === 'open-looks-drawer') {
    openSheet(renderLooksDrawer(state), 'looks');
  } else if (action === 'open-inspire-drawer') {
    openSheet(renderInspireDrawer(state, ui), 'inspire');
  } else if (action === 'open-profile-drawer') {
    openSheet(renderProfileDrawer(state, ui), 'profile');
  } else if (action === 'toggle-poster-hud') {
    ui.hidePosterHud = !ui.hidePosterHud;
    render();
  }

  // Runway Controls
  else if (action === 'runway-prev') {
    stepRunway(-1);
  } else if (action === 'runway-next') {
    stepRunway(1);
  } else if (action === 'set-runway-idx') {
    ui.runwayIndex = Number(target.dataset.idx) || 0;
    render();
  } else if (action === 'toggle-runway-play') {
    ui.runwayAutoplay = !ui.runwayAutoplay;
    if (ui.runwayAutoplay) {
      autoplayTimer = setInterval(() => stepRunway(1), 2600);
    } else {
      clearInterval(autoplayTimer);
      autoplayTimer = null;
    }
    render();
  }

  // Fresh Occasion & Style Engine Picker
  else if (action === 'pick-occasion') {
    ui.create.occasionId = target.dataset.occasion;
    render();
  } else if (action === 'toggle-blend-mode') {
    ui.create.blendMode = !ui.create.blendMode;
    if (!ui.create.blendMode && ui.create.styleIds.length > 1) {
      ui.create.styleIds = [ui.create.styleIds[0]];
    }
    render();
  } else if (action === 'pick-style') {
    const s = target.dataset.style;
    if (ui.create.blendMode) {
      if (ui.create.styleIds.includes(s)) {
        ui.create.styleIds = ui.create.styleIds.filter(x => x !== s);
      } else if (ui.create.styleIds.length < 2) {
        ui.create.styleIds = [...ui.create.styleIds, s];
      } else {
        ui.create.styleIds = [ui.create.styleIds[1], s];
      }
    } else {
      ui.create.styleIds = [s];
    }
    render();
  } else if (action === 'set-acc-level') {
    ui.create.accessoryLevel = target.dataset.level;
    render();
  } else if (action === 'generate-outfits') {
    runOutfitGeneration();
  }

  // Closet 01 & Drawer Filters
  else if (action === 'set-drop-filter') {
    ui.dropFilter = target.dataset.filter;
    render();
  } else if (action === 'set-drawer-kind') {
    ui.closetKind = target.dataset.kind;
    openSheet(renderSearchDrawer(state, ui), 'search');
  } else if (action === 'toggle-clean-only') {
    ui.closetOnlyClean = !ui.closetOnlyClean;
    openSheet(renderSearchDrawer(state, ui), 'search');
  }

  // Item Quick Toggles & Inspector
  else if (action === 'quick-toggle-fav') {
    e.stopPropagation();
    const item = state.items.find(i => i.id === target.dataset.id);
    if (item) {
      item.favoriteFlag = !item.favoriteFlag;
      render();
    }
  } else if (action === 'quick-toggle-laundry') {
    e.stopPropagation();
    const item = state.items.find(i => i.id === target.dataset.id);
    if (item) {
      item.laundryFlag = !item.laundryFlag;
      showToast(item.laundryFlag ? 'Moved to laundry' : 'Marked clean');
      render();
    }
  } else if (action === 'open-item-detail') {
    const item = state.items.find(i => i.id === target.dataset.id);
    if (item) openSheet(renderItemDetailSheet(item), 'item');
  } else if (action === 'toggle-item-fav') {
    const item = state.items.find(i => i.id === target.dataset.id);
    if (item) {
      item.favoriteFlag = !item.favoriteFlag;
      saveState(state);
      openSheet(renderItemDetailSheet(item), 'item');
      render();
    }
  } else if (action === 'toggle-item-laundry') {
    const item = state.items.find(i => i.id === target.dataset.id);
    if (item) {
      item.laundryFlag = !item.laundryFlag;
      saveState(state);
      openSheet(renderItemDetailSheet(item), 'item');
      render();
    }
  } else if (action === 'item-toggle-style') {
    const item = state.items.find(i => i.id === target.dataset.id);
    const st = target.dataset.style;
    if (item) {
      const tags = item.styleTags || [];
      item.styleTags = tags.includes(st) ? tags.filter(t => t !== st) : [...tags, st];
      saveState(state);
      openSheet(renderItemDetailSheet(item), 'item');
    }
  } else if (action === 'duplicate-item') {
    const item = state.items.find(i => i.id === target.dataset.id);
    if (item) {
      const copy = { ...item, id: `it_${Date.now()}`, name: `${item.name} (Copy)`, wearCount: 0, lastWorn: null };
      state.items.unshift(copy);
      closeSheet();
      showToast('Item duplicated');
      checkMilestones();
      render();
    }
  } else if (action === 'delete-item') {
    const id = target.dataset.id;
    state.items = state.items.filter(i => i.id !== id);
    closeSheet();
    showToast('Item deleted');
    render();
  }

  // Add Item Sheet
  else if (action === 'open-add-item') {
    ui.bulkQueue = [];
    ui.addDraft = createFreshDraft();
    openSheet(renderAddItemSheet(ui.addDraft), 'add');
  } else if (action === 'draft-set-kind') {
    ui.addDraft = createFreshDraft({
      kind: target.dataset.kind,
      imageUrl: ui.addDraft.imageUrl,
      cutoutUrl: ui.addDraft.cutoutUrl,
      primaryColorName: ui.addDraft.primaryColorName,
      primaryColorHex: ui.addDraft.primaryColorHex
    });
    openSheet(renderAddItemSheet(ui.addDraft), 'add');
  } else if (action === 'draft-toggle-style') {
    const s = target.dataset.style;
    const arr = ui.addDraft.styleTags;
    ui.addDraft.styleTags = arr.includes(s) ? arr.filter(x => x !== s) : [...arr, s];
    openSheet(renderAddItemSheet(ui.addDraft), 'add');
  } else if (action === 'confirm-add-item') {
    syncDraftInputs();
    const d = ui.addDraft;
    const colorMeta = NAMED_COLORS.find(c => c.name === d.primaryColorName) || NAMED_COLORS[0];
    const newItem = {
      id: `it_${Date.now()}_${Math.random().toString(36).slice(2, 5)}`,
      userId: state.user.id,
      name: d.name.trim() || `${d.primaryColorName} ${d.subType}`,
      kind: d.kind,
      category: d.category,
      subType: d.subType,
      imageUrl: d.imageUrl,
      cutoutUrl: d.cutoutUrl,
      primaryColorName: colorMeta.name,
      primaryColorHex: colorMeta.hex,
      secondaryColorName: '',
      pattern: 'solid',
      material: 'cotton',
      season: 'all-year',
      formality: Number(d.formality) || 2,
      styleTags: d.styleTags.length ? d.styleTags : ['casual'],
      laundryFlag: false,
      favoriteFlag: false,
      archivedFlag: false,
      wearCount: 0,
      lastWorn: null
    };
    state.items.unshift(newItem);
    checkMilestones();
    if (ui.bulkQueue.length && d.queueIndex < ui.bulkQueue.length - 1) {
      const nextIdx = d.queueIndex + 1;
      ui.addDraft = createFreshDraft({
        ...ui.bulkQueue[nextIdx],
        queueIndex: nextIdx,
        queueTotal: ui.bulkQueue.length
      });
      openSheet(renderAddItemSheet(ui.addDraft), 'add');
    } else {
      closeSheet();
      showToast(`Added ${newItem.name}`);
    }
    render();
  }

  // Outfit Actions & Slot Swap
  else if (action === 'save-outfit') {
    const outfit = findOutfitByRef(target.dataset.outfitId, target.dataset.combo);
    if (!outfit) return;
    const exists = state.savedOutfits.some(s => s.comboKey === outfit.comboKey);
    if (!exists) {
      state.savedOutfits.unshift({
        ...outfit,
        savedAt: new Date().toISOString(),
        itemRefs: (outfit.items || []).map(i => ({ id: i.id, name: i.name, subType: i.subType, primaryColorName: i.primaryColorName, cutoutUrl: i.cutoutUrl }))
      });
      state.reactions.push({ type: 'saved', comboKey: outfit.comboKey, itemIds: (outfit.items || []).map(i => i.id), createdAt: new Date().toISOString() });
      checkMilestones();
      showToast('Look saved');
    } else {
      state.savedOutfits = state.savedOutfits.filter(s => s.comboKey !== outfit.comboKey);
      showToast('Removed from saved');
    }
    render();
  } else if (action === 'wear-outfit') {
    const outfit = findOutfitByRef(target.dataset.outfitId, target.dataset.combo);
    if (!outfit) return;
    const now = new Date().toISOString();
    const itemList = outfit.items || outfit.itemRefs || [];
    for (const ref of itemList) {
      const live = state.items.find(i => i.id === ref.id);
      if (live) {
        live.wearCount = (live.wearCount || 0) + 1;
        live.lastWorn = now;
      }
    }
    state.wearLogs.unshift({ comboKey: outfit.comboKey, styleLabel: outfit.styleLabel, date: now });
    state.reactions.push({ type: 'worn', comboKey: outfit.comboKey, itemIds: itemList.map(i => i.id), createdAt: now });
    if (!state.savedOutfits.some(s => s.comboKey === outfit.comboKey)) {
      state.savedOutfits.unshift({
        ...outfit,
        savedAt: now,
        itemRefs: itemList.map(i => ({ id: i.id, name: i.name, subType: i.subType, primaryColorName: i.primaryColorName, cutoutUrl: i.cutoutUrl }))
      });
    }
    checkMilestones();
    showToast('Logged as worn today');
    render();
  } else if (action === 'open-slot-swap') {
    const outfit = findOutfitByRef(target.dataset.outfitId);
    const slotKey = target.dataset.slotKey;
    if (!outfit || !slotKey || slotKey.startsWith('acc_')) {
      showToast('Accessories auto-balance by metal & density');
      return;
    }
    const alts = getSwapAlternatives(outfit, slotKey, state.items);
    const currentId = outfit.slots?.[slotKey]?.id;
    const isLocked = ui.create.lockedSlots[slotKey] === currentId;
    openSheet(renderSlotSwapSheet(outfit, slotKey, alts, isLocked), 'swap');
  } else if (action === 'toggle-lock-direct') {
    const slot = target.dataset.slot;
    const itemId = target.dataset.itemId;
    if (ui.create.lockedSlots[slot] === itemId) delete ui.create.lockedSlots[slot];
    else ui.create.lockedSlots[slot] = itemId;
    render();
  } else if (action === 'toggle-lock-slot') {
    const slot = target.dataset.slot;
    const itemId = target.dataset.itemId;
    if (ui.create.lockedSlots[slot] === itemId) delete ui.create.lockedSlots[slot];
    else ui.create.lockedSlots[slot] = itemId;
    closeSheet();
    render();
  } else if (action === 'apply-slot-swap') {
    const outfit = findOutfitByRef(target.dataset.outfitId);
    const slot = target.dataset.slot;
    const newItem = state.items.find(i => i.id === target.dataset.itemId);
    if (outfit && newItem) {
      const oldId = outfit.slots[slot]?.id;
      outfit.slots[slot] = newItem;
      outfit.items = outfit.items.map(i => (i.id === oldId ? newItem : i));
      closeSheet();
      showToast(`Swapped in ${newItem.name}`);
      render();
    }
  } else if (action === 'open-outfit-detail') {
    const outfit = findOutfitByRef(target.dataset.outfitId, target.dataset.combo);
    if (outfit) {
      const isSaved = state.savedOutfits.some(s => s.comboKey === outfit.comboKey);
      openSheet(renderOutfitDetailSheet(outfit, isSaved), 'detail');
    }
  }

  // Inspire & Profile Actions
  else if (action === 'set-inspire-style') {
    ui.inspireStyleId = target.dataset.style;
    if (ui.activeDrawer === 'inspire') openSheet(renderInspireDrawer(state, ui), 'inspire');
    render();
  } else if (action === 'try-inspire-style') {
    ui.create.occasionId = 'casual_hangout';
    ui.create.styleIds = [target.dataset.style];
    closeSheet();
    runOutfitGeneration();
  } else if (action === 'quiz-toggle-style') {
    const s = target.dataset.style;
    const arr = ui.quizDraft.favoriteStyles;
    ui.quizDraft.favoriteStyles = arr.includes(s) ? arr.filter(x => x !== s) : [...arr, s];
    openSheet(renderProfileDrawer(state, ui), 'profile');
  } else if (action === 'quiz-set-fit') {
    ui.quizDraft.fitPreference = target.dataset.fit;
    openSheet(renderProfileDrawer(state, ui), 'profile');
  } else if (action === 'save-onboarding') {
    state.user.tasteProfile = { ...ui.quizDraft };
    closeSheet();
    showToast('Taste profile updated');
    render();
  } else if (action === 'export-data') {
    const blob = new Blob([JSON.stringify(state, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `fashiondrobe-export-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
    showToast('Wardrobe exported');
  } else if (action === 'load-demo-closet') {
    state = getDefaultState();
    closeSheet();
    showToast('Starter closet restored');
    render();
  } else if (action === 'clear-all-data') {
    state.items = [];
    state.savedOutfits = [];
    state.wearLogs = [];
    state.reactions = [];
    state.milestonesUnlocked = [];
    closeSheet();
    showToast('Closet data cleared');
    render();
  }
});

function syncDraftInputs() {
  if (!ui.addDraft) return;
  const nameEl = document.getElementById('draft-name');
  const catEl = document.getElementById('draft-category');
  const subEl = document.getElementById('draft-subtype');
  const colEl = document.getElementById('draft-color');
  const formEl = document.getElementById('draft-formality');
  if (nameEl) ui.addDraft.name = nameEl.value;
  if (catEl) ui.addDraft.category = catEl.value;
  if (subEl) ui.addDraft.subType = subEl.value;
  if (colEl) {
    ui.addDraft.primaryColorName = colEl.value;
    const found = NAMED_COLORS.find(c => c.name === colEl.value);
    if (found) ui.addDraft.primaryColorHex = found.hex;
  }
  if (formEl) ui.addDraft.formality = Number(formEl.value);
}

document.addEventListener('input', (e) => {
  if (e.target.id === 'closet-search-input') {
    ui.closetSearch = e.target.value;
    openSheet(renderSearchDrawer(state, ui), 'search');
    const el = document.getElementById('closet-search-input');
    if (el) {
      el.focus();
      el.setSelectionRange(el.value.length, el.value.length);
    }
  }
});

document.addEventListener('change', async (e) => {
  const id = e.target.id;
  if (id === 'filter-color') {
    ui.closetColorFilter = e.target.value;
    openSheet(renderSearchDrawer(state, ui), 'search');
  } else if (id === 'filter-style') {
    ui.closetStyleFilter = e.target.value;
    openSheet(renderSearchDrawer(state, ui), 'search');
  } else if (id === 'draft-category' && ui.addDraft) {
    syncDraftInputs();
    const catList = ui.addDraft.kind === 'accessory' ? ACCESSORY_TABS : CLOTHING_CATEGORIES;
    const cat = catList.find(c => c.id === ui.addDraft.category) || catList[0];
    ui.addDraft.subType = cat.subTypes[0];
    ui.addDraft.name = `${ui.addDraft.primaryColorName} ${ui.addDraft.subType}`;
    openSheet(renderAddItemSheet(ui.addDraft), 'add');
  } else if (id === 'item-photo-upload') {
    const files = Array.from(e.target.files || []).slice(0, 20);
    if (!files.length) return;
    showToast(`Processing ${files.length} photo${files.length > 1 ? 's' : ''}...`);
    try {
      const processed = await Promise.all(files.map(processUploadedPhoto));
      ui.bulkQueue = processed;
      ui.addDraft = createFreshDraft({
        ...processed[0],
        queueIndex: 0,
        queueTotal: processed.length
      });
      openSheet(renderAddItemSheet(ui.addDraft), 'add');
    } catch {
      showToast('Could not process image');
    }
  }
});

render();
