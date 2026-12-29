import {
  ACCESSORY_TABS,
  CLOTHING_CATEGORIES,
  makeItemSvg
} from './data.js';
import { NAMED_COLORS, processUploadedPhoto } from './color.js';
import { generateOutfits, getSwapAlternatives } from './engine.js';
import { computeWearStreak, getDefaultState, loadState, saveState } from './store.js';
import {
  animateDecryptedElements,
  bindCardStackGestures,
  emitClickSpark,
  initInteractiveBits
} from './bits/motion.js';
import { renderDock } from './bits/Dock.js';
import {
  renderAddItemSheet,
  renderClosetView,
  renderCreateView,
  renderInspireView,
  renderItemDetailSheet,
  renderLooksView,
  renderOnboardingView,
  renderOutfitDetailSheet,
  renderProfileView,
  renderSlotSwapSheet,
  renderStatsSheet
} from './views.js';

let state = loadState();

const ui = {
  activeTab: state.user.onboardingCompleted ? 'closet' : 'onboarding',
  closetKind: 'clothing',
  closetCategory: 'all',
  closetSearch: '',
  closetColorFilter: 'all',
  closetSeasonFilter: 'all',
  closetStyleFilter: 'all',
  closetOnlyClean: false,
  looksFilter: 'all',
  inspireStyleId: state.user.tasteProfile?.favoriteStyles?.[0] || 'goth',
  create: {
    step: 'picker', // 'picker' | 'results'
    viewMode: 'stack', // 'stack' | 'grid'
    deckIndex: 0,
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
  bulkQueue: []
};

const viewportEl = document.getElementById('viewport');
const dockMountEl = document.getElementById('dock-mount');
const telemetryEl = document.getElementById('topbar-telemetry');
const backdropEl = document.getElementById('sheet-backdrop');
const sheetEl = document.getElementById('sheet-panel');
const toastStackEl = document.getElementById('toast-stack');

initInteractiveBits();

function applyTheme() {
  const theme = state.theme || 'dark';
  document.documentElement.setAttribute('data-theme', theme);
  const svgIcon = theme === 'dark'
    ? '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.93 4.93l1.41 1.41M17.66 17.66l1.41 1.41M2 12h2M20 12h2M6.34 17.66l-1.41 1.41M19.07 4.93l-1.41 1.41"/></svg>'
    : '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z"/></svg>';

  document.querySelectorAll('.theme-icon-slot').forEach((el) => {
    el.innerHTML = svgIcon;
  });
}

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
  }, 2600);
}

function checkMilestones() {
  const activeCount = state.items.filter(i => !i.archivedFlag).length;
  const streak = computeWearStreak(state.wearLogs);
  const checks = [
    { key: 'items_5', cond: activeCount >= 5, msg: 'Milestone: First 5 items added' },
    { key: 'items_15', cond: activeCount >= 15, msg: 'Engine unlocked: 15+ wardrobe items' },
    { key: 'first_save', cond: state.savedOutfits.length >= 1, msg: 'Milestone: First outfit saved' },
    { key: 'streak_7', cond: streak >= 7, msg: 'Milestone: 7-day wear streak' }
  ];
  for (const c of checks) {
    if (c.cond && !state.milestonesUnlocked.includes(c.key)) {
      state.milestonesUnlocked.push(c.key);
      showToast(c.msg);
    }
  }
}

function createFreshDraft(overrides = {}) {
  const kind = overrides.kind || (ui.closetKind === 'accessory' ? 'accessory' : 'clothing');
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

function openSheet(html) {
  sheetEl.innerHTML = html;
  backdropEl.classList.remove('hidden');
  sheetEl.classList.remove('hidden');
}

function closeSheet() {
  backdropEl.classList.add('hidden');
  sheetEl.classList.add('hidden');
  sheetEl.innerHTML = '';
}

function render() {
  applyTheme();
  saveState(state);

  const activeCount = state.items.filter(i => !i.archivedFlag).length;
  const cleanCount = state.items.filter(i => !i.archivedFlag && !i.laundryFlag).length;
  if (telemetryEl) {
    telemetryEl.textContent = `${cleanCount}/${activeCount} READY · ${state.savedOutfits.length} SAVED`;
  }

  if (dockMountEl) {
    dockMountEl.innerHTML = renderDock(ui.activeTab);
  }

  if (ui.activeTab === 'onboarding') {
    viewportEl.innerHTML = renderOnboardingView(state, ui);
  } else if (ui.activeTab === 'closet') {
    viewportEl.innerHTML = renderClosetView(state, ui);
  } else if (ui.activeTab === 'create') {
    viewportEl.innerHTML = renderCreateView(state, ui);
  } else if (ui.activeTab === 'looks') {
    viewportEl.innerHTML = renderLooksView(state, ui);
  } else if (ui.activeTab === 'inspire') {
    viewportEl.innerHTML = renderInspireView(state, ui);
  } else if (ui.activeTab === 'profile') {
    viewportEl.innerHTML = renderProfileView(state);
  }

  animateDecryptedElements(viewportEl);

  // Bind swipe/drag physics for ReactBits CardStack when in Deck mode
  const stackEl = document.getElementById('rb-card-stack');
  if (stackEl) {
    bindCardStackGestures(
      stackEl,
      (outfitId) => handleDislikeOutfit(outfitId),
      (outfitId) => handleSaveOutfit(outfitId, null, true)
    );
  }
}

function runOutfitGeneration() {
  const c = ui.create;
  if (!c.occasionId || !c.styleIds.length) return;

  state.lastCreatedChoice = {
    occasionId: c.occasionId,
    styleIds: [...c.styleIds]
  };

  c.isGenerating = true;
  c.deckIndex = 0;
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
    c.step = 'results';
    render();
  }, 360);
}

function findOutfitByRef(outfitId, comboKey) {
  const fromGen = ui.create.result?.outfits?.find(o => o.id === outfitId || (comboKey && o.comboKey === comboKey));
  if (fromGen) return fromGen;
  return state.savedOutfits.find(o => o.comboKey === comboKey || o.id === outfitId);
}

function handleSaveOutfit(outfitId, comboKey = null, advanceDeck = false, clickEvent = null) {
  const outfit = findOutfitByRef(outfitId, comboKey);
  if (!outfit) return;
  const exists = state.savedOutfits.some(s => s.comboKey === outfit.comboKey);
  if (!exists) {
    state.savedOutfits.unshift({
      ...outfit,
      savedAt: new Date().toISOString(),
      itemRefs: (outfit.items || []).map(i => ({
        id: i.id,
        name: i.name,
        subType: i.subType,
        primaryColorName: i.primaryColorName,
        cutoutUrl: i.cutoutUrl
      }))
    });
    state.reactions.push({
      type: 'saved',
      comboKey: outfit.comboKey,
      itemIds: (outfit.items || []).map(i => i.id),
      createdAt: new Date().toISOString()
    });
    if (clickEvent) emitClickSpark(clickEvent.clientX, clickEvent.clientY);
    checkMilestones();
    showToast('Look saved to archive');
  } else if (!advanceDeck) {
    state.savedOutfits = state.savedOutfits.filter(s => s.comboKey !== outfit.comboKey);
    showToast('Removed from saved looks');
  }
  if (advanceDeck && ui.create.result?.outfits?.length) {
    ui.create.deckIndex = (ui.create.deckIndex + 1) % ui.create.result.outfits.length;
  }
  render();
}

function handleDislikeOutfit(outfitId, comboKey = null) {
  const outfit = findOutfitByRef(outfitId, comboKey);
  if (!outfit) return;
  state.reactions.push({
    type: 'dislike',
    comboKey: outfit.comboKey,
    itemIds: (outfit.items || []).map(i => i.id),
    createdAt: new Date().toISOString()
  });
  if (ui.create.result?.outfits) {
    ui.create.result.outfits = ui.create.result.outfits.filter(o => o.id !== outfit.id);
    if (ui.create.deckIndex >= ui.create.result.outfits.length) {
      ui.create.deckIndex = 0;
    }
  }
  showToast('Skipped — scoring updated');
  render();
}

// Delegated Click Actions
document.addEventListener('click', (e) => {
  const target = e.target.closest('[data-action]');
  if (!target) return;
  const action = target.dataset.action;

  if (action === 'go-tab') {
    const tab = target.dataset.tab;
    if (tab === 'create' && ui.activeTab !== 'create') {
      // Fresh Occasion & Style choice every time entering Studio
      ui.create.step = 'picker';
      ui.create.occasionId = null;
      ui.create.styleIds = [];
      ui.create.lockedSlots = {};
      ui.create.result = null;
      ui.create.deckIndex = 0;
    }
    ui.activeTab = tab;
    window.scrollTo({ top: 0, behavior: 'smooth' });
    render();
  } else if (action === 'toggle-theme') {
    state.theme = state.theme === 'dark' ? 'light' : 'dark';
    render();
  } else if (action === 'toast-info') {
    showToast(target.dataset.msg);
  } else if (action === 'close-sheet') {
    closeSheet();
  }

  // Onboarding Quiz
  else if (action === 'quiz-toggle-style') {
    const s = target.dataset.style;
    const arr = ui.quizDraft.favoriteStyles;
    ui.quizDraft.favoriteStyles = arr.includes(s) ? arr.filter(x => x !== s) : [...arr, s];
    render();
  } else if (action === 'quiz-toggle-color') {
    const col = target.dataset.color;
    const arr = ui.quizDraft.usualColors;
    ui.quizDraft.usualColors = arr.includes(col) ? arr.filter(x => x !== col) : [...arr, col];
    render();
  } else if (action === 'quiz-set-fit') {
    ui.quizDraft.fitPreference = target.dataset.fit;
    render();
  } else if (action === 'quiz-set-expr') {
    ui.quizDraft.genderExpression = target.dataset.expr;
    render();
  } else if (action === 'save-onboarding') {
    state.user.tasteProfile = { ...ui.quizDraft };
    state.user.onboardingCompleted = true;
    ui.activeTab = 'closet';
    showToast('Taste profile saved');
    render();
  } else if (action === 'open-onboarding') {
    ui.activeTab = 'onboarding';
    render();
  }

  // Closet Workbench Tree & Quick Toggles
  else if (action === 'select-tree') {
    ui.closetKind = target.dataset.kind;
    ui.closetCategory = target.dataset.cat;
    render();
  } else if (action === 'set-closet-kind') {
    ui.closetKind = target.dataset.kind;
    ui.closetCategory = 'all';
    render();
  } else if (action === 'set-closet-cat') {
    ui.closetCategory = target.dataset.cat;
    render();
  } else if (action === 'toggle-clean-only') {
    ui.closetOnlyClean = !ui.closetOnlyClean;
    render();
  } else if (action === 'quick-toggle-fav') {
    e.stopPropagation();
    const item = state.items.find(i => i.id === target.dataset.id);
    if (item) {
      item.favoriteFlag = !item.favoriteFlag;
      emitClickSpark(e.clientX, e.clientY);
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
  } else if (action === 'open-stats') {
    openSheet(renderStatsSheet(state.items));
  } else if (action === 'open-item-detail') {
    const item = state.items.find(i => i.id === target.dataset.id);
    if (item) openSheet(renderItemDetailSheet(item));
  } else if (action === 'toggle-item-fav') {
    const item = state.items.find(i => i.id === target.dataset.id);
    if (item) {
      item.favoriteFlag = !item.favoriteFlag;
      saveState(state);
      openSheet(renderItemDetailSheet(item));
      render();
    }
  } else if (action === 'toggle-item-laundry') {
    const item = state.items.find(i => i.id === target.dataset.id);
    if (item) {
      item.laundryFlag = !item.laundryFlag;
      showToast(item.laundryFlag ? 'Moved to laundry' : 'Marked clean & ready');
      saveState(state);
      openSheet(renderItemDetailSheet(item));
      render();
    }
  } else if (action === 'item-toggle-style') {
    const item = state.items.find(i => i.id === target.dataset.id);
    const st = target.dataset.style;
    if (item) {
      const tags = item.styleTags || [];
      item.styleTags = tags.includes(st) ? tags.filter(t => t !== st) : [...tags, st];
      saveState(state);
      openSheet(renderItemDetailSheet(item));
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
    showToast('Item deleted (saved looks preserved)');
    render();
  }

  // Add Item Sheet
  else if (action === 'open-add-item') {
    ui.bulkQueue = [];
    ui.addDraft = createFreshDraft();
    openSheet(renderAddItemSheet(ui.addDraft));
  } else if (action === 'draft-set-kind') {
    ui.addDraft = createFreshDraft({
      kind: target.dataset.kind,
      imageUrl: ui.addDraft.imageUrl,
      cutoutUrl: ui.addDraft.cutoutUrl,
      primaryColorName: ui.addDraft.primaryColorName,
      primaryColorHex: ui.addDraft.primaryColorHex
    });
    openSheet(renderAddItemSheet(ui.addDraft));
  } else if (action === 'draft-toggle-style') {
    const s = target.dataset.style;
    const arr = ui.addDraft.styleTags;
    ui.addDraft.styleTags = arr.includes(s) ? arr.filter(x => x !== s) : [...arr, s];
    openSheet(renderAddItemSheet(ui.addDraft));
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
      pattern: d.pattern,
      material: d.material,
      season: d.season,
      formality: Number(d.formality) || 2,
      styleTags: d.styleTags.length ? d.styleTags : ['casual'],
      laundryFlag: false,
      favoriteFlag: false,
      archivedFlag: false,
      wearCount: 0,
      lastWorn: null
    };
    state.items.unshift(newItem);
    emitClickSpark(e.clientX, e.clientY);
    checkMilestones();

    if (ui.bulkQueue.length && d.queueIndex < ui.bulkQueue.length - 1) {
      const nextIdx = d.queueIndex + 1;
      const nextProcessed = ui.bulkQueue[nextIdx];
      ui.addDraft = createFreshDraft({
        ...nextProcessed,
        queueIndex: nextIdx,
        queueTotal: ui.bulkQueue.length
      });
      openSheet(renderAddItemSheet(ui.addDraft));
    } else {
      closeSheet();
      showToast(`Added "${newItem.name}"`);
    }
    render();
  }

  // Outfit Studio Controls & Deck Navigation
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
  } else if (action === 'set-studio-mode') {
    ui.create.viewMode = target.dataset.mode;
    render();
  } else if (action === 'deck-next') {
    const len = ui.create.result?.outfits?.length || 1;
    ui.create.deckIndex = (ui.create.deckIndex + 1) % len;
    render();
  } else if (action === 'deck-prev') {
    const len = ui.create.result?.outfits?.length || 1;
    ui.create.deckIndex = (ui.create.deckIndex - 1 + len) % len;
    render();
  } else if (action === 'generate-outfits' || action === 'regenerate-outfits') {
    emitClickSpark(e.clientX, e.clientY);
    runOutfitGeneration();
  }

  // Outfit Reactions & Slot Swap
  else if (action === 'save-outfit') {
    handleSaveOutfit(target.dataset.outfitId, target.dataset.combo, false, e);
  } else if (action === 'dislike-outfit') {
    handleDislikeOutfit(target.dataset.outfitId, target.dataset.combo);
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
    emitClickSpark(e.clientX, e.clientY);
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
    openSheet(renderSlotSwapSheet(outfit, slotKey, alts, isLocked));
  } else if (action === 'toggle-lock-slot') {
    const slot = target.dataset.slot;
    const itemId = target.dataset.itemId;
    if (ui.create.lockedSlots[slot] === itemId) {
      delete ui.create.lockedSlots[slot];
      showToast('Slot unlocked');
    } else {
      ui.create.lockedSlots[slot] = itemId;
      showToast('Item locked for re-run');
    }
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
  } else if (action === 'open-outfit-detail' || action === 'open-saved-detail') {
    const outfit = findOutfitByRef(target.dataset.outfitId, target.dataset.combo);
    if (outfit) {
      const isSaved = state.savedOutfits.some(s => s.comboKey === outfit.comboKey);
      openSheet(renderOutfitDetailSheet(outfit, isSaved));
    }
  }

  // Looks & Inspire
  else if (action === 'set-looks-filter') {
    ui.looksFilter = target.dataset.filter;
    render();
  } else if (action === 'set-inspire-style') {
    ui.inspireStyleId = target.dataset.style;
    render();
  } else if (action === 'try-inspire-style') {
    ui.activeTab = 'create';
    ui.create.step = 'picker';
    ui.create.occasionId = 'casual_hangout';
    ui.create.styleIds = [target.dataset.style];
    render();
  }

  // Data Controls
  else if (action === 'export-data') {
    const blob = new Blob([JSON.stringify(state, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `fashiondrobe-export-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
    showToast('Wardrobe exported as JSON');
  } else if (action === 'load-demo-closet') {
    state = getDefaultState();
    showToast('24-item starter closet restored');
    render();
  } else if (action === 'clear-all-data') {
    state.items = [];
    state.savedOutfits = [];
    state.wearLogs = [];
    state.reactions = [];
    state.milestonesUnlocked = [];
    showToast('All closet data deleted');
    render();
  }
});

function syncDraftInputs() {
  if (!ui.addDraft) return;
  const nameEl = document.getElementById('draft-name');
  const catEl = document.getElementById('draft-category');
  const subEl = document.getElementById('draft-subtype');
  const colEl = document.getElementById('draft-color');
  const patEl = document.getElementById('draft-pattern');
  const seaEl = document.getElementById('draft-season');
  const formEl = document.getElementById('draft-formality');
  if (nameEl) ui.addDraft.name = nameEl.value;
  if (catEl) ui.addDraft.category = catEl.value;
  if (subEl) ui.addDraft.subType = subEl.value;
  if (colEl) {
    ui.addDraft.primaryColorName = colEl.value;
    const found = NAMED_COLORS.find(c => c.name === colEl.value);
    if (found) ui.addDraft.primaryColorHex = found.hex;
  }
  if (patEl) ui.addDraft.pattern = patEl.value;
  if (seaEl) ui.addDraft.season = seaEl.value;
  if (formEl) ui.addDraft.formality = Number(formEl.value);
}

document.addEventListener('input', (e) => {
  if (e.target.id === 'closet-search-input') {
    ui.closetSearch = e.target.value;
    render();
    const el = document.getElementById('closet-search-input');
    if (el) {
      el.focus();
      el.setSelectionRange(el.value.length, el.value.length);
    }
  }
});

document.addEventListener('change', async (e) => {
  const id = e.target.id;
  if (id === 'filter-color') { ui.closetColorFilter = e.target.value; render(); }
  else if (id === 'filter-season') { ui.closetSeasonFilter = e.target.value; render(); }
  else if (id === 'filter-style') { ui.closetStyleFilter = e.target.value; render(); }
  else if (id === 'create-season') { ui.create.seasonFilter = e.target.value; }
  else if (id === 'create-must-include') { ui.create.mustIncludeId = e.target.value || null; }
  else if (id === 'draft-category' && ui.addDraft) {
    syncDraftInputs();
    const catList = ui.addDraft.kind === 'accessory' ? ACCESSORY_TABS : CLOTHING_CATEGORIES;
    const cat = catList.find(c => c.id === ui.addDraft.category) || catList[0];
    ui.addDraft.subType = cat.subTypes[0];
    ui.addDraft.name = `${ui.addDraft.primaryColorName} ${ui.addDraft.subType}`;
    openSheet(renderAddItemSheet(ui.addDraft));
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
      openSheet(renderAddItemSheet(ui.addDraft));
    } catch {
      showToast('Could not process one of the selected images');
    }
  }
});

render();
