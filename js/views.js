import {
  ACCESSORY_TABS,
  CLOTHING_CATEGORIES,
  OCCASIONS,
  STYLES,
  TASTE_QUIZ_OPTIONS
} from './data.js';
import { NAMED_COLORS } from './color.js';
import { computeWearStreak } from './store.js';
import { detectStyleGaps } from './engine.js';

function esc(str) {
  return String(str ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function getStyleName(id) {
  return STYLES.find(s => s.id === id)?.name || id;
}

function getOccasionName(id) {
  return OCCASIONS.find(o => o.id === id)?.name || id;
}

export function renderOnboardingView(state, ui) {
  const quiz = ui.quizDraft;
  const activeCount = state.items.filter(i => !i.archivedFlag).length;
  const pct = Math.min(100, Math.round((activeCount / 5) * 100));

  return `
    <div class="page-head">
      <div>
        <h1 class="display-title">Taste profile</h1>
        <p class="sub-copy">Seed your preferences once. Every outfit still starts with a fresh occasion and style pick.</p>
      </div>
    </div>

    <div style="max-width:600px;">
      <div class="milestone-card">
        <div class="milestone-top">
          <span class="milestone-label">First 5 wardrobe items</span>
          <span class="mono-badge">${Math.min(activeCount, 5)} / 5</span>
        </div>
        <div class="progress-track"><div class="progress-fill" style="width:${pct}%"></div></div>
      </div>

      <div class="control-box">
        <div class="field-group">
          <span class="field-label">Account</span>
          <div class="pill-select-grid">
            <button class="pill-opt selected" data-action="toast-info" data-msg="Signed in with Email">Email</button>
            <button class="pill-opt" data-action="toast-info" data-msg="Google Sign-In ready">Google</button>
            <button class="pill-opt" data-action="toast-info" data-msg="Apple Sign-In ready">Apple</button>
          </div>
        </div>

        <div class="field-group">
          <span class="field-label">Favorite styles</span>
          <div class="pill-select-grid">
            ${STYLES.filter(s => s.mvp).map(s => `
              <button class="pill-opt ${quiz.favoriteStyles.includes(s.id) ? 'selected' : ''}"
                data-action="quiz-toggle-style" data-style="${s.id}">
                ${esc(s.name)}
              </button>
            `).join('')}
          </div>
        </div>

        <div class="field-group">
          <span class="field-label">Usual colors</span>
          <div class="pill-select-grid">
            ${['black', 'white', 'cream', 'navy', 'charcoal', 'denim', 'brown', 'deep red', 'baby pink'].map(c => `
              <button class="pill-opt ${quiz.usualColors.includes(c) ? 'selected' : ''}"
                data-action="quiz-toggle-color" data-color="${c}">
                ${esc(c)}
              </button>
            `).join('')}
          </div>
        </div>

        <div class="field-group">
          <span class="field-label">Fit preference</span>
          <div class="pill-select-grid">
            ${TASTE_QUIZ_OPTIONS.fits.map(f => `
              <button class="pill-opt ${quiz.fitPreference === f ? 'selected' : ''}"
                data-action="quiz-set-fit" data-fit="${f}">
                ${esc(f)}
              </button>
            `).join('')}
          </div>
        </div>

        <div class="field-group" style="margin-bottom:0">
          <span class="field-label">Expression (optional)</span>
          <div class="pill-select-grid">
            ${TASTE_QUIZ_OPTIONS.expressions.map(ex => `
              <button class="pill-opt ${quiz.genderExpression === ex ? 'selected' : ''}"
                data-action="quiz-set-expr" data-expr="${esc(ex)}">
                ${esc(ex)}
              </button>
            `).join('')}
          </div>
        </div>
      </div>

      <div class="row-2">
        <button class="btn-primary" data-action="save-onboarding">Save & continue</button>
        <button class="btn-secondary" data-action="open-add-item">+ Add item</button>
      </div>
    </div>
  `;
}

export function renderClosetView(state, ui) {
  const activeItems = state.items.filter(i => !i.archivedFlag);
  const clothingItems = activeItems.filter(i => i.kind === 'clothing');
  const accessoryItems = activeItems.filter(i => i.kind === 'accessory');

  const isAcc = ui.closetKind === 'accessory';
  const tabs = isAcc
    ? [{ id: 'all', label: 'All' }, ...ACCESSORY_TABS]
    : [{ id: 'all', label: 'All' }, ...CLOTHING_CATEGORIES];

  const pool = isAcc ? accessoryItems : clothingItems;
  const filtered = pool.filter(item => {
    if (ui.closetCategory !== 'all' && item.category !== ui.closetCategory) return false;
    if (ui.closetSearch && !`${item.name} ${item.subType} ${item.primaryColorName} ${item.material}`.toLowerCase().includes(ui.closetSearch.toLowerCase())) {
      return false;
    }
    if (ui.closetColorFilter !== 'all' && item.primaryColorName !== ui.closetColorFilter) return false;
    if (ui.closetSeasonFilter !== 'all' && item.season !== ui.closetSeasonFilter) return false;
    if (ui.closetStyleFilter !== 'all' && !(item.styleTags || []).includes(ui.closetStyleFilter)) return false;
    if (ui.closetOnlyClean && item.laundryFlag) return false;
    return true;
  });

  const uniqueColors = [...new Set(pool.map(i => i.primaryColorName))].sort();
  const minTarget = 15;
  const pct = Math.min(100, Math.round((activeItems.length / minTarget) * 100));

  return `
    <div class="page-head">
      <div>
        <h1 class="display-title">Closet</h1>
        <p class="sub-copy">${activeItems.length} pieces cataloged across ${clothingItems.length} garments and ${accessoryItems.length} accessories.</p>
      </div>
      <div style="display:flex;gap:8px;align-items:center;">
        <button class="chip" data-action="open-stats">Closet stats</button>
      </div>
    </div>

    ${activeItems.length < minTarget ? `
      <div class="milestone-card">
        <div class="milestone-top">
          <span class="milestone-label">Add ${minTarget - activeItems.length} more item${minTarget - activeItems.length === 1 ? '' : 's'} to unlock outfit generation</span>
          <span class="mono-badge">${activeItems.length} / ${minTarget}</span>
        </div>
        <div class="progress-track"><div class="progress-fill" style="width:${pct}%"></div></div>
      </div>
    ` : ''}

    <div class="toolbar">
      <div class="seg-bar">
        <button class="seg-btn ${!isAcc ? 'active' : ''}" data-action="set-closet-kind" data-kind="clothing">
          Clothing (${clothingItems.length})
        </button>
        <button class="seg-btn ${isAcc ? 'active' : ''}" data-action="set-closet-kind" data-kind="accessory">
          Accessories (${accessoryItems.length})
        </button>
      </div>
    </div>

    <div class="chip-rail">
      ${tabs.map(t => `
        <button class="chip ${ui.closetCategory === t.id ? 'active' : ''}" data-action="set-closet-cat" data-cat="${t.id}">
          ${esc(t.label)}
        </button>
      `).join('')}
    </div>

    <div class="search-row">
      <div class="search-input-wrap">
        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="11" cy="11" r="8"/><path d="M21 21l-4.35-4.35"/></svg>
        <input class="input-field" type="search" id="closet-search-input" placeholder="Search items, colors, fabrics..." value="${esc(ui.closetSearch)}" />
      </div>
      <select class="select-field" id="filter-color">
        <option value="all">Color: All</option>
        ${uniqueColors.map(c => `<option value="${esc(c)}" ${ui.closetColorFilter === c ? 'selected' : ''}>${esc(c)}</option>`).join('')}
      </select>
      <select class="select-field" id="filter-season">
        <option value="all">Season: All</option>
        <option value="all-year" ${ui.closetSeasonFilter === 'all-year' ? 'selected' : ''}>All-year</option>
        <option value="summer" ${ui.closetSeasonFilter === 'summer' ? 'selected' : ''}>Summer</option>
        <option value="winter" ${ui.closetSeasonFilter === 'winter' ? 'selected' : ''}>Winter</option>
      </select>
      <select class="select-field" id="filter-style">
        <option value="all">Style: All</option>
        ${STYLES.map(s => `<option value="${s.id}" ${ui.closetStyleFilter === s.id ? 'selected' : ''}>${esc(s.name)}</option>`).join('')}
      </select>
      <button class="chip ${ui.closetOnlyClean ? 'active' : ''}" data-action="toggle-clean-only" title="Hide items in laundry">
        Clean only
      </button>
    </div>

    ${filtered.length ? `
      <div class="item-grid">
        ${filtered.map(item => `
          <div class="item-card ${item.laundryFlag ? 'in-laundry' : ''}" data-action="open-item-detail" data-id="${item.id}">
            <div class="item-thumb">
              <img src="${item.cutoutUrl || item.imageUrl}" alt="${esc(item.name)}" loading="lazy" />
              <div class="item-flags">
                <span>${item.laundryFlag ? '<span class="flag-pill laundry">Laundry</span>' : ''}</span>
                <span>${item.favoriteFlag ? '<span class="flag-pill">Saved</span>' : ''}</span>
              </div>
            </div>
            <div class="item-meta">
              <div class="item-name">${esc(item.name)}</div>
              <div class="item-sub">
                <span class="color-swatch-inline">
                  <span class="swatch-dot" style="background:${esc(item.primaryColorHex)}"></span>
                  ${esc(item.primaryColorName)}
                </span>
                <span>${item.wearCount || 0}× worn</span>
              </div>
            </div>
          </div>
        `).join('')}
      </div>
    ` : `
      <div class="inspire-card" style="text-align:center;padding:36px 20px;">
        <div style="font-weight:600;font-size:15px;margin-bottom:6px;">No matching items</div>
        <p class="sub-copy" style="margin:0 auto 16px;">
          ${ui.closetCategory !== 'all' ? `Add more ${ui.closetCategory.replace('_', ' ')} to expand outfit options.` : 'Adjust your filters or add a new item.'}
        </p>
        <button class="btn-primary" style="max-width:220px;" data-action="open-add-item">Add item</button>
      </div>
    `}
  `;
}

function renderOutfitCardHtml(outfit, idx, state, lockedSlots = {}) {
  const isSaved = state.savedOutfits.some(s => s.comboKey === outfit.comboKey);
  const isWornToday = state.wearLogs.some(w => w.comboKey === outfit.comboKey && w.date.slice(0, 10) === new Date().toISOString().slice(0, 10));
  const slotEntries = [];
  if (outfit.slots.top) slotEntries.push({ key: 'top', label: 'Top', item: outfit.slots.top });
  if (outfit.slots.base) slotEntries.push({ key: 'base', label: 'Base', item: outfit.slots.base });
  if (outfit.slots.bottom) slotEntries.push({ key: 'bottom', label: 'Bottom', item: outfit.slots.bottom });
  if (outfit.slots.onePiece) slotEntries.push({ key: 'onePiece', label: 'One-Piece', item: outfit.slots.onePiece });
  if (outfit.slots.outerwear) slotEntries.push({ key: 'outerwear', label: 'Outer', item: outfit.slots.outerwear });
  if (outfit.slots.footwear) slotEntries.push({ key: 'footwear', label: 'Shoes', item: outfit.slots.footwear });
  for (const acc of outfit.accessories) {
    slotEntries.push({ key: `acc_${acc.id}`, label: acc.category, item: acc, isAcc: true });
  }

  return `
    <article class="outfit-card" data-outfit-idx="${idx}">
      <div class="outfit-card-head">
        <div>
          <span style="font-weight:600;font-size:13px;">Look ${idx + 1} · ${esc(outfit.styleLabel)}</span>
          <span style="display:block;font-size:11px;color:var(--ink-muted);">Click a piece to swap or lock</span>
        </div>
        <span class="score-pill">${outfit.score}% match</span>
      </div>

      <div class="collage-grid">
        ${slotEntries.slice(0, 6).map(s => `
          <div class="collage-slot ${lockedSlots[s.key] === s.item.id ? 'locked' : ''}"
               data-action="open-slot-swap" data-outfit-id="${outfit.id}" data-slot-key="${s.key}">
            <img src="${s.item.cutoutUrl || s.item.imageUrl}" alt="${esc(s.item.name)}" />
            <span class="collage-slot-label">${esc(s.label)}</span>
          </div>
        `).join('')}
      </div>

      <div class="outfit-reason">${esc(outfit.reasonText)}</div>

      <div class="outfit-actions">
        <button class="act-btn ${isSaved ? 'active' : ''}" data-action="save-outfit" data-outfit-id="${outfit.id}">
          ${isSaved ? 'Saved' : 'Save'}
        </button>
        <button class="act-btn dislike" data-action="dislike-outfit" data-outfit-id="${outfit.id}">
          Skip
        </button>
        <button class="act-btn ${isWornToday ? 'active' : ''}" data-action="wear-outfit" data-outfit-id="${outfit.id}">
          ${isWornToday ? 'Worn' : 'Wore this'}
        </button>
        <button class="act-btn" data-action="open-outfit-detail" data-outfit-id="${outfit.id}">
          Details
        </button>
      </div>
    </article>
  `;
}

export function renderCreateView(state, ui) {
  const activeCount = state.items.filter(i => !i.archivedFlag).length;
  const c = ui.create;
  const lastStyleIds = state.lastCreatedChoice?.styleIds || [];

  const controlsHtml = `
    <div class="studio-controls">
      ${activeCount < 15 ? `
        <div class="missing-alert">
          <strong>${15 - activeCount} more items needed.</strong>
          Add ${15 - activeCount} items (15 minimum) to unlock outfit generation.
          <div style="margin-top:8px;">
            <button class="pill-btn-sm" data-action="open-add-item">Add items</button>
          </div>
        </div>
      ` : ''}

      <div class="section-row" style="margin-top:0;">
        <h2 class="section-title">1. Occasion</h2>
        <span style="font-size:12px;color:var(--ink-muted);">${c.occasionId ? getOccasionName(c.occasionId) : 'Select one'}</span>
      </div>
      <div class="occasion-grid">
        ${OCCASIONS.map(o => `
          <button class="occasion-card ${c.occasionId === o.id ? 'selected' : ''}"
            data-action="pick-occasion" data-occasion="${o.id}">
            <span class="occasion-title">${esc(o.name)}</span>
            <span class="occasion-desc">${esc(o.desc)}</span>
          </button>
        `).join('')}
      </div>

      <div class="section-row">
        <h2 class="section-title">2. Style</h2>
        <button class="chip ${c.blendMode ? 'active' : ''}" data-action="toggle-blend-mode" style="height:28px;font-size:11px;">
          ${c.blendMode ? 'Blending 2 styles' : 'Blend 2 styles'}
        </button>
      </div>
      <div class="style-grid">
        ${STYLES.filter(s => s.mvp).map(s => {
          const isSelected = c.styleIds.includes(s.id);
          const wasLast = lastStyleIds.includes(s.id) && !isSelected;
          return `
            <button class="style-card ${isSelected ? 'selected' : ''} ${wasLast ? 'last-used' : ''}"
              data-action="pick-style" data-style="${s.id}">
              <div class="style-palette-strip">
                ${s.palette.map(hex => `<span style="background:${hex}"></span>`).join('')}
              </div>
              <div class="style-card-name">${esc(s.name)}</div>
              <div class="style-card-tag">${esc(s.group)}</div>
            </button>
          `;
        }).join('')}
      </div>

      <div class="control-box">
        <div class="control-header">
          <span>Accessories</span>
          <span style="font-size:12px;color:var(--ink-muted);text-transform:capitalize;">${esc(c.accessoryLevel)}</span>
        </div>
        <div class="seg-bar" style="width:100%;display:flex;margin-bottom:12px;">
          ${['minimal', 'balanced', 'loaded'].map(lvl => `
            <button class="seg-btn ${c.accessoryLevel === lvl ? 'active' : ''}" style="flex:1;"
              data-action="set-acc-level" data-level="${lvl}">
              ${lvl.charAt(0).toUpperCase() + lvl.slice(1)}
            </button>
          `).join('')}
        </div>

        <div class="row-2">
          <div>
            <span class="field-label">Season</span>
            <select class="select-field" id="create-season" style="width:100%;">
              <option value="all" ${c.seasonFilter === 'all' ? 'selected' : ''}>Any</option>
              <option value="summer" ${c.seasonFilter === 'summer' ? 'selected' : ''}>Summer</option>
              <option value="winter" ${c.seasonFilter === 'winter' ? 'selected' : ''}>Winter</option>
            </select>
          </div>
          <div>
            <span class="field-label">Must include</span>
            <select class="select-field" id="create-must-include" style="width:100%;">
              <option value="">Any item</option>
              ${state.items.filter(i => !i.archivedFlag && !i.laundryFlag).map(i => `
                <option value="${i.id}" ${c.mustIncludeId === i.id ? 'selected' : ''}>${esc(i.name)}</option>
              `).join('')}
            </select>
          </div>
        </div>
      </div>

      <button class="btn-primary" data-action="generate-outfits"
        ${(!c.occasionId || !c.styleIds.length || activeCount < 15) ? 'disabled' : ''}>
        Generate outfits
      </button>
    </div>
  `;

  let outputHtml = '';
  if (c.isGenerating) {
    outputHtml = `
      <div class="results-grid">
        ${[1, 2, 3].map(() => `
          <div class="skeleton-card">
            <div class="skel-box" style="height:20px;width:45%;margin-bottom:12px;"></div>
            <div style="display:grid;grid-template-columns:repeat(3,1fr);gap:6px;margin-bottom:12px;">
              <div class="skel-box" style="aspect-ratio:1/1;"></div>
              <div class="skel-box" style="aspect-ratio:1/1;"></div>
              <div class="skel-box" style="aspect-ratio:1/1;"></div>
            </div>
            <div class="skel-box" style="height:14px;width:85%;"></div>
          </div>
        `).join('')}
      </div>
    `;
  } else if (c.step === 'results' && c.result) {
    const res = c.result;
    outputHtml = `
      <div>
        <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:16px;">
          <div style="font-size:14px;font-weight:600;">
            ${res.outfits.length} outfits for ${esc(getOccasionName(c.occasionId))} · ${esc(c.styleIds.map(getStyleName).join(' × '))}
          </div>
          <button class="chip" data-action="regenerate-outfits">Regenerate</button>
        </div>

        ${res.gaps?.length ? `
          <div class="missing-alert">
            <strong>Missing from your closet:</strong> ${esc(res.gaps[0])}
            <div style="margin-top:8px;display:flex;gap:8px;">
              <button class="pill-btn-sm" data-action="go-tab" data-tab="inspire">Reference look</button>
              <button class="chip" data-action="open-add-item">Add piece</button>
            </div>
          </div>
        ` : ''}

        <div class="results-grid">
          ${res.outfits.map((outfit, idx) => renderOutfitCardHtml(outfit, idx, state, c.lockedSlots)).join('')}
        </div>
      </div>
    `;
  } else {
    outputHtml = `
      <div class="studio-placeholder">
        <div style="font-weight:600;font-size:15px;color:var(--ink);margin-bottom:6px;">Ready to build looks</div>
        <p style="margin:0;font-size:13px;">Choose an occasion and one or two styles, then select Generate outfits.</p>
      </div>
    `;
  }

  return `
    <div class="page-head">
      <div>
        <h1 class="display-title">Create</h1>
        <p class="sub-copy">Pick an occasion and style to assemble complete outfits from items you own.</p>
      </div>
    </div>
    <div class="studio-split">
      ${controlsHtml}
      ${outputHtml}
    </div>
  `;
}

export function renderLooksView(state, ui) {
  const streak = computeWearStreak(state.wearLogs);
  const days = [];
  for (let i = 6; i >= 0; i--) {
    const d = new Date();
    d.setDate(d.getDate() - i);
    const iso = d.toISOString().slice(0, 10);
    const label = d.toLocaleDateString('en-US', { weekday: 'short' }).slice(0, 2);
    const hasWear = state.wearLogs.some(w => w.date.slice(0, 10) === iso);
    days.push({ label, dayNum: d.getDate(), hasWear });
  }

  const list = state.savedOutfits.filter(o => {
    if (ui.looksFilter === 'worn') return state.wearLogs.some(w => w.comboKey === o.comboKey);
    if (ui.looksFilter !== 'all') return (o.styleIds || []).includes(ui.looksFilter);
    return true;
  });

  return `
    <div class="page-head">
      <div>
        <h1 class="display-title">Looks</h1>
        <p class="sub-copy">Saved outfits and recent wear history.</p>
      </div>
    </div>

    <div class="stat-grid">
      <div class="stat-tile">
        <div class="stat-val">${state.savedOutfits.length}</div>
        <div class="stat-lbl">Saved looks</div>
      </div>
      <div class="stat-tile">
        <div class="stat-val">${state.wearLogs.length}</div>
        <div class="stat-lbl">Times worn</div>
      </div>
      <div class="stat-tile">
        <div class="stat-val">${streak}d</div>
        <div class="stat-lbl">Wear streak</div>
      </div>
    </div>

    <div class="section-row" style="margin-top:8px;">
      <h2 class="section-title">Last 7 days</h2>
    </div>
    <div class="calendar-strip">
      ${days.map(d => `
        <div class="cal-day ${d.hasWear ? 'worn' : ''}">
          <div style="color:var(--ink-muted);margin-bottom:2px;">${d.label}</div>
          <div style="font-weight:700;">${d.dayNum}</div>
        </div>
      `).join('')}
    </div>

    <div class="chip-rail">
      <button class="chip ${ui.looksFilter === 'all' ? 'active' : ''}" data-action="set-looks-filter" data-filter="all">All</button>
      <button class="chip ${ui.looksFilter === 'worn' ? 'active' : ''}" data-action="set-looks-filter" data-filter="worn">Worn</button>
      ${STYLES.filter(s => s.mvp).map(s => `
        <button class="chip ${ui.looksFilter === s.id ? 'active' : ''}" data-action="set-looks-filter" data-filter="${s.id}">${esc(s.name)}</button>
      `).join('')}
    </div>

    ${list.length ? `
      <div class="results-grid">
        ${list.map(look => {
          const resolvedItems = (look.itemRefs || []).map(ref => {
            const live = state.items.find(i => i.id === ref.id && !i.archivedFlag);
            return live ? { ...live, removed: false } : { ...ref, removed: true };
          });
          return `
            <article class="outfit-card" data-action="open-saved-detail" data-combo="${esc(look.comboKey)}" style="cursor:pointer;">
              <div class="outfit-card-head">
                <div>
                  <span style="font-weight:600;font-size:13px;">${esc(getOccasionName(look.occasionId))} · ${esc(look.styleLabel)}</span>
                  <span style="display:block;font-size:11px;color:var(--ink-muted);">${new Date(look.savedAt).toLocaleDateString()}</span>
                </div>
                <span class="score-pill">${look.score}%</span>
              </div>
              <div class="collage-grid">
                ${resolvedItems.slice(0, 6).map(it => `
                  <div class="collage-slot">
                    ${it.removed
                      ? `<span class="mono-badge">Removed</span>`
                      : `<img src="${it.cutoutUrl || it.imageUrl}" alt="${esc(it.name)}" />`}
                    <span class="collage-slot-label">${esc(it.removed ? 'Removed' : it.subType)}</span>
                  </div>
                `).join('')}
              </div>
              <div class="outfit-reason">${esc(look.reasonText)}</div>
            </article>
          `;
        }).join('')}
      </div>
    ` : `
      <div class="inspire-card" style="text-align:center;padding:32px 20px;">
        <div style="font-weight:600;font-size:15px;margin-bottom:6px;">No saved looks yet</div>
        <p class="sub-copy" style="margin:0 auto 16px;">Generate an outfit in Create and save it here for offline reference.</p>
        <button class="btn-primary" style="max-width:220px;" data-action="go-tab" data-tab="create">Create an outfit</button>
      </div>
    `}
  `;
}

export function renderInspireView(state, ui) {
  const focusStyleId = ui.inspireStyleId || state.user.tasteProfile?.favoriteStyles?.[0] || 'goth';
  const style = STYLES.find(s => s.id === focusStyleId) || STYLES[0];
  const gaps = detectStyleGaps(state.items, [style.id], 'casual_hangout');
  const pinterestUrl = `https://www.pinterest.com/search/pins/?q=${encodeURIComponent(style.keywords)}`;

  return `
    <div class="page-head">
      <div>
        <h1 class="display-title">Inspire</h1>
        <p class="sub-copy">Style references, palette rules, and what is missing in your closet for each aesthetic.</p>
      </div>
    </div>

    <div class="chip-rail">
      ${STYLES.map(s => `
        <button class="chip ${s.id === style.id ? 'active' : ''}" data-action="set-inspire-style" data-style="${s.id}">
          ${esc(s.name)}
        </button>
      `).join('')}
    </div>

    <div class="inspire-card">
      <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:12px;">
        <span class="mono-badge">${esc(style.group)}</span>
        <div class="style-palette-strip" style="margin:0;">
          ${style.palette.map(hex => `<span style="background:${hex}"></span>`).join('')}
        </div>
      </div>
      <h2 style="font-size:20px;font-weight:700;letter-spacing:-0.02em;margin:0 0 4px;">${esc(style.name)}</h2>
      <p class="sub-copy" style="margin-bottom:16px;">${esc(style.description)}</p>

      <div style="padding:14px;border-radius:6px;background:var(--surface-2);margin-bottom:16px;">
        <div style="font-size:12px;font-weight:600;margin-bottom:4px;">${esc(style.fallbackInspiration.title)}</div>
        <div style="font-size:13px;color:var(--ink-secondary);margin-bottom:8px;">${esc(style.fallbackInspiration.caption)}</div>
        <div style="font-size:12px;color:var(--ink-muted);">Silhouette: ${esc(style.silhouetteNotes)}</div>
      </div>

      <div class="row-2">
        <a class="btn-primary" href="${pinterestUrl}" target="_blank" rel="noopener noreferrer" style="text-decoration:none;">
          Browse on Pinterest ↗
        </a>
        <button class="btn-secondary" data-action="try-inspire-style" data-style="${style.id}">
          Build from closet
        </button>
      </div>
    </div>

    <div class="section-row">
      <h2 class="section-title">Closet readiness for ${esc(style.name)}</h2>
    </div>
    ${gaps.length ? `
      <div class="missing-alert" style="max-width:740px;">
        ${gaps.map(g => `<div style="margin-bottom:6px;">• ${esc(g)}</div>`).join('')}
        <div style="margin-top:10px;">
          <button class="pill-btn-sm" data-action="open-add-item">Add missing piece</button>
        </div>
      </div>
    ` : `
      <div class="inspire-card">
        <strong style="color:var(--success);">Your closet covers all core ${esc(style.name)} slots.</strong>
        <p class="sub-copy">Tops, bottoms, footwear, and matching accessories are ready to generate.</p>
      </div>
    `}
  `;
}

export function renderProfileView(state) {
  const activeCount = state.items.filter(i => !i.archivedFlag).length;
  const streak = computeWearStreak(state.wearLogs);
  const milestones = [
    { label: 'First 5 items', unlocked: activeCount >= 5 },
    { label: '15-item unlock', unlocked: activeCount >= 15 },
    { label: 'First saved look', unlocked: state.savedOutfits.length >= 1 },
    { label: '7-day wear streak', unlocked: streak >= 7 }
  ];

  return `
    <div class="page-head">
      <div>
        <h1 class="display-title">${esc(state.user.displayName)}</h1>
        <p class="sub-copy">${esc(state.user.email)} · Wardrobe data stays private on your device until you share an outfit.</p>
      </div>
    </div>

    <div style="max-width:640px;">
      <div class="control-box">
        <div class="control-header" style="margin-bottom:0;">
          <div>
            <div>Appearance</div>
            <div style="font-size:12px;font-weight:400;color:var(--ink-muted);">Switch between light studio white and dark obsidian</div>
          </div>
          <button class="chip active" data-action="toggle-theme">
            ${state.theme === 'dark' ? 'Dark' : 'Light'}
          </button>
        </div>
      </div>

      <div class="section-row"><h2 class="section-title">Milestones</h2></div>
      <div class="style-grid">
        ${milestones.map(m => `
          <div class="stat-tile" style="border:1px solid ${m.unlocked ? 'var(--ink)' : 'var(--border)'};background:var(--bg);">
            <div style="font-weight:600;font-size:13px;">${esc(m.label)}</div>
            <div class="stat-lbl">${m.unlocked ? 'Completed' : 'In progress'}</div>
          </div>
        `).join('')}
      </div>

      <div class="section-row">
        <h2 class="section-title">Taste profile</h2>
        <button class="link-btn" data-action="open-onboarding">Edit</button>
      </div>
      <div class="inspire-card">
        <div style="font-size:13px;margin-bottom:6px;"><strong>Styles:</strong> ${(state.user.tasteProfile?.favoriteStyles || []).map(getStyleName).join(', ') || 'None'}</div>
        <div style="font-size:13px;margin-bottom:6px;"><strong>Colors:</strong> ${(state.user.tasteProfile?.usualColors || []).join(', ') || 'None'}</div>
        <div style="font-size:13px;"><strong>Fit:</strong> ${esc(state.user.tasteProfile?.fitPreference || 'relaxed')}</div>
      </div>

      <div class="section-row"><h2 class="section-title">Data management</h2></div>
      <div style="display:flex;flex-direction:column;gap:8px;">
        <button class="btn-secondary" data-action="export-data">Export wardrobe (JSON)</button>
        <button class="btn-secondary" data-action="load-demo-closet">Restore starter closet (24 items)</button>
        <button class="btn-danger" data-action="clear-all-data">Delete all closet data</button>
      </div>
    </div>
  `;
}

export function renderAddItemSheet(draft) {
  const isAcc = draft.kind === 'accessory';
  const catList = isAcc ? ACCESSORY_TABS : CLOTHING_CATEGORIES;
  const activeCat = catList.find(c => c.id === draft.category) || catList[0];

  return `
    <div class="sheet-handle"></div>
    <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:16px;">
      <h2 style="font-size:18px;font-weight:700;letter-spacing:-0.02em;margin:0;">Add item</h2>
      <button class="chip" data-action="close-sheet">Close</button>
    </div>

    <div class="control-box" style="text-align:center;">
      ${draft.queueTotal > 1 ? `<div class="mono-badge" style="margin-bottom:8px;">Photo ${draft.queueIndex + 1} of ${draft.queueTotal}</div>` : ''}
      <div style="width:120px;height:132px;margin:0 auto 12px;border-radius:6px;background:var(--tile);display:grid;place-items:center;overflow:hidden;">
        <img src="${draft.cutoutUrl}" alt="Cutout preview" style="width:84%;height:84%;object-fit:contain;" />
      </div>
      <label class="btn-secondary" style="cursor:pointer;margin-bottom:6px;">
        <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M23 19a2 2 0 0 1-2 2H3a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h4l2-3h6l2 3h4a2 2 0 0 1 2 2z"/><circle cx="12" cy="13" r="4"/></svg>
        <span>Upload photo or bulk (up to 20)</span>
        <input type="file" id="item-photo-upload" accept="image/*" multiple style="display:none;" />
      </label>
      <div style="font-size:12px;color:var(--ink-muted);">Background removal & color detection run automatically</div>
    </div>

    <div class="seg-bar" style="width:100%;display:flex;margin-bottom:14px;">
      <button class="seg-btn ${!isAcc ? 'active' : ''}" style="flex:1;" data-action="draft-set-kind" data-kind="clothing">Clothing</button>
      <button class="seg-btn ${isAcc ? 'active' : ''}" style="flex:1;" data-action="draft-set-kind" data-kind="accessory">Accessory</button>
    </div>

    <div class="field-group">
      <span class="field-label">Item name</span>
      <input class="input-field plain" id="draft-name" type="text" value="${esc(draft.name)}" placeholder="e.g., Oversized Black Hoodie" />
    </div>

    <div class="row-2 field-group">
      <div>
        <span class="field-label">Category</span>
        <select class="select-field" id="draft-category" style="width:100%;">
          ${catList.map(c => `<option value="${c.id}" ${c.id === activeCat.id ? 'selected' : ''}>${esc(c.label)}</option>`).join('')}
        </select>
      </div>
      <div>
        <span class="field-label">Sub-type</span>
        <select class="select-field" id="draft-subtype" style="width:100%;">
          ${(activeCat.subTypes || []).map(st => `<option value="${esc(st)}" ${st === draft.subType ? 'selected' : ''}>${esc(st)}</option>`).join('')}
        </select>
      </div>
    </div>

    <div class="row-2 field-group">
      <div>
        <span class="field-label">Color</span>
        <select class="select-field" id="draft-color" style="width:100%;">
          ${NAMED_COLORS.map(c => `<option value="${esc(c.name)}" ${c.name === draft.primaryColorName ? 'selected' : ''}>${esc(c.name)}</option>`).join('')}
        </select>
      </div>
      <div>
        <span class="field-label">Pattern</span>
        <select class="select-field" id="draft-pattern" style="width:100%;">
          ${['solid', 'striped', 'plaid', 'graphic', 'floral', 'other'].map(p => `<option value="${p}" ${p === draft.pattern ? 'selected' : ''}>${p}</option>`).join('')}
        </select>
      </div>
    </div>

    <div class="row-2 field-group">
      <div>
        <span class="field-label">Season</span>
        <select class="select-field" id="draft-season" style="width:100%;">
          <option value="all-year" ${draft.season === 'all-year' ? 'selected' : ''}>All-year</option>
          <option value="summer" ${draft.season === 'summer' ? 'selected' : ''}>Summer</option>
          <option value="winter" ${draft.season === 'winter' ? 'selected' : ''}>Winter</option>
        </select>
      </div>
      <div>
        <span class="field-label">Formality</span>
        <select class="select-field" id="draft-formality" style="width:100%;">
          <option value="1" ${draft.formality == 1 ? 'selected' : ''}>1 · Loungewear</option>
          <option value="2" ${draft.formality == 2 ? 'selected' : ''}>2 · Casual</option>
          <option value="3" ${draft.formality == 3 ? 'selected' : ''}>3 · Smart</option>
          <option value="4" ${draft.formality == 4 ? 'selected' : ''}>4 · Dressy</option>
          <option value="5" ${draft.formality == 5 ? 'selected' : ''}>5 · Formal</option>
        </select>
      </div>
    </div>

    <div class="field-group">
      <span class="field-label">Style affinity</span>
      <div class="pill-select-grid">
        ${STYLES.filter(s => s.mvp).map(s => `
          <button class="pill-opt ${draft.styleTags.includes(s.id) ? 'selected' : ''}"
            data-action="draft-toggle-style" data-style="${s.id}">
            ${esc(s.name)}
          </button>
        `).join('')}
      </div>
    </div>

    <button class="btn-primary" data-action="confirm-add-item">
      ${draft.queueTotal > 1 && draft.queueIndex < draft.queueTotal - 1 ? 'Save & next photo' : 'Save to closet'}
    </button>
  `;
}

export function renderItemDetailSheet(item) {
  return `
    <div class="sheet-handle"></div>
    <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:16px;">
      <span style="font-size:12px;color:var(--ink-muted);text-transform:capitalize;">${esc(item.kind)} · ${esc(item.subType)}</span>
      <button class="chip" data-action="close-sheet">Close</button>
    </div>

    <div style="display:flex;gap:16px;align-items:center;margin-bottom:18px;">
      <div style="width:96px;height:112px;border-radius:6px;background:var(--tile);display:grid;place-items:center;flex-shrink:0;">
        <img src="${item.cutoutUrl || item.imageUrl}" alt="${esc(item.name)}" style="width:82%;height:82%;object-fit:contain;" />
      </div>
      <div style="min-width:0;">
        <h2 style="font-size:18px;font-weight:700;letter-spacing:-0.02em;margin:0 0 6px;">${esc(item.name)}</h2>
        <div class="color-swatch-inline" style="font-size:13px;color:var(--ink-secondary);margin-bottom:6px;">
          <span class="swatch-dot" style="background:${esc(item.primaryColorHex)}"></span>
          ${esc(item.primaryColorName)} · ${esc(item.pattern)} · Formality ${item.formality}/5
        </div>
        <div style="font-size:12px;color:var(--ink-muted);">
          Worn ${item.wearCount || 0}× · ${item.lastWorn ? `Last ${new Date(item.lastWorn).toLocaleDateString()}` : 'Not logged yet'}
        </div>
      </div>
    </div>

    <div class="row-2" style="margin-bottom:14px;">
      <button class="act-btn ${item.favoriteFlag ? 'active' : ''}" data-action="toggle-item-fav" data-id="${item.id}">
        <svg width="13" height="13" viewBox="0 0 24 24" fill="${item.favoriteFlag ? 'currentColor' : 'none'}" stroke="currentColor" stroke-width="1.8"><polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"/></svg>
        <span>${item.favoriteFlag ? 'Favorited' : 'Favorite'}</span>
      </button>
      <button class="act-btn ${item.laundryFlag ? 'active' : ''}" data-action="toggle-item-laundry" data-id="${item.id}">
        <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M20.38 3.46L16 2a4 4 0 0 1-8 0L3.62 3.46a2 2 0 0 0-1.34 2.23l.58 3.47a1 1 0 0 0 .99.84H6v10c0 1.1.9 2 2 2h8a2 2 0 0 0 2-2V10h2.15a1 1 0 0 0 .99-.84l.58-3.47a2 2 0 0 0-1.34-2.23z"/></svg>
        <span>${item.laundryFlag ? 'In laundry' : 'Clean'}</span>
      </button>
    </div>

    <div class="control-box">
      <span class="field-label">Style affinity</span>
      <div class="pill-select-grid">
        ${STYLES.filter(s => s.mvp).map(s => `
          <button class="pill-opt ${(item.styleTags || []).includes(s.id) ? 'selected' : ''}"
            data-action="item-toggle-style" data-id="${item.id}" data-style="${s.id}">
            ${esc(s.name)}
          </button>
        `).join('')}
      </div>
    </div>

    <div class="row-2">
      <button class="btn-secondary" data-action="duplicate-item" data-id="${item.id}">Duplicate</button>
      <button class="btn-danger" data-action="delete-item" data-id="${item.id}">Delete</button>
    </div>
  `;
}

export function renderStatsSheet(items) {
  const active = items.filter(i => !i.archivedFlag);
  const byCat = {};
  const byColor = {};
  for (const it of active) {
    byCat[it.category] = (byCat[it.category] || 0) + 1;
    byColor[it.primaryColorName] = (byColor[it.primaryColorName] || 0) + 1;
  }
  const sortedWear = [...active].sort((a, b) => (b.wearCount || 0) - (a.wearCount || 0));
  const mostWorn = sortedWear[0];
  const leastWorn = sortedWear[sortedWear.length - 1];
  const topColors = Object.entries(byColor).sort((a, b) => b[1] - a[1]).slice(0, 6);

  return `
    <div class="sheet-handle"></div>
    <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:16px;">
      <h2 style="font-size:18px;font-weight:700;letter-spacing:-0.02em;margin:0;">Closet stats</h2>
      <button class="chip" data-action="close-sheet">Close</button>
    </div>
    <div class="stat-grid">
      <div class="stat-tile"><div class="stat-val">${active.length}</div><div class="stat-lbl">Items</div></div>
      <div class="stat-tile"><div class="stat-val">${active.filter(i => i.laundryFlag).length}</div><div class="stat-lbl">Laundry</div></div>
      <div class="stat-tile"><div class="stat-val">${active.filter(i => i.favoriteFlag).length}</div><div class="stat-lbl">Saved</div></div>
    </div>
    <div class="inspire-card">
      <div style="font-weight:600;font-size:13px;margin-bottom:8px;">Wear highlights</div>
      <div style="font-size:13px;margin-bottom:4px;"><strong>Most worn:</strong> ${mostWorn ? `${esc(mostWorn.name)} (${mostWorn.wearCount}×)` : '—'}</div>
      <div style="font-size:13px;"><strong>Least worn:</strong> ${leastWorn ? `${esc(leastWorn.name)} (${leastWorn.wearCount}×)` : '—'}</div>
    </div>
    <div class="inspire-card">
      <div style="font-weight:600;font-size:13px;margin-bottom:8px;">Top colors</div>
      ${topColors.map(([c, count]) => `
        <div style="display:flex;justify-content:space-between;font-size:13px;margin-bottom:6px;">
          <span>${esc(c)}</span>
          <span style="color:var(--ink-muted);">${count}</span>
        </div>
      `).join('')}
    </div>
    <div class="inspire-card" style="margin-bottom:0;">
      <div style="font-weight:600;font-size:13px;margin-bottom:8px;">By category</div>
      ${Object.entries(byCat).map(([cat, count]) => `
        <div style="display:flex;justify-content:space-between;font-size:13px;margin-bottom:6px;">
          <span style="text-transform:capitalize;">${esc(cat.replace('_', ' '))}</span>
          <span style="color:var(--ink-muted);">${count}</span>
        </div>
      `).join('')}
    </div>
  `;
}

export function renderSlotSwapSheet(outfit, slotKey, alternatives, isLocked) {
  const current = outfit.slots?.[slotKey];
  return `
    <div class="sheet-handle"></div>
    <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:14px;">
      <h2 style="font-size:18px;font-weight:700;letter-spacing:-0.02em;margin:0;text-transform:capitalize;">Swap ${esc(slotKey)}</h2>
      <button class="chip" data-action="close-sheet">Close</button>
    </div>

    ${current ? `
      <div class="control-box" style="display:flex;justify-content:space-between;align-items:center;gap:10px;">
        <div style="display:flex;align-items:center;gap:10px;">
          <img src="${current.cutoutUrl || current.imageUrl}" alt="" style="width:46px;height:46px;object-fit:contain;" />
          <div>
            <div style="font-weight:600;font-size:13px;">${esc(current.name)}</div>
            <div style="font-size:12px;color:var(--ink-muted);">${esc(current.primaryColorName)}</div>
          </div>
        </div>
        <button class="chip ${isLocked ? 'active' : ''}" data-action="toggle-lock-slot" data-slot="${slotKey}" data-item-id="${current.id}">
          ${isLocked ? 'Locked' : 'Lock'}
        </button>
      </div>
    ` : ''}

    <div class="section-row"><h3 class="section-title">Alternatives from your closet</h3></div>
    ${alternatives.length ? alternatives.map(alt => `
      <div class="control-box" style="display:flex;justify-content:space-between;align-items:center;cursor:pointer;"
           data-action="apply-slot-swap" data-outfit-id="${outfit.id}" data-slot="${slotKey}" data-item-id="${alt.item.id}">
        <div style="display:flex;align-items:center;gap:10px;">
          <img src="${alt.item.cutoutUrl || alt.item.imageUrl}" alt="" style="width:44px;height:44px;object-fit:contain;" />
          <div>
            <div style="font-weight:600;font-size:13px;">${esc(alt.item.name)}</div>
            <div style="font-size:12px;color:var(--ink-muted);">${esc(alt.item.primaryColorName)} · ${alt.rankScore}% fit</div>
          </div>
        </div>
        <span class="pill-btn-sm">Swap</span>
      </div>
    `).join('') : `<p class="sub-copy">No other clean alternatives in this category.</p>`}
  `;
}

export function renderOutfitDetailSheet(outfit, isSaved) {
  const b = outfit.breakdown || {};
  const shareText = encodeURIComponent(`FashionDrobe Look (${outfit.styleLabel}): ${outfit.reasonText}`);
  const pinCreateUrl = `https://www.pinterest.com/pin/create/button/?description=${shareText}`;

  return `
    <div class="sheet-handle"></div>
    <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:14px;">
      <h2 style="font-size:18px;font-weight:700;letter-spacing:-0.02em;margin:0;">${esc(outfit.styleLabel)} · ${outfit.score}%</h2>
      <button class="chip" data-action="close-sheet">Close</button>
    </div>

    <p class="sub-copy" style="margin-bottom:16px;">${esc(outfit.reasonText)}</p>

    ${b.styleMatch !== undefined ? `
      <div class="control-box">
        <div style="font-weight:600;font-size:12px;margin-bottom:8px;">Score breakdown</div>
        <div style="display:grid;grid-template-columns:repeat(2,1fr);gap:6px;font-size:12px;color:var(--ink-secondary);">
          <div>Style match (35%): <strong style="color:var(--ink);">${b.styleMatch}%</strong></div>
          <div>Color harmony (25%): <strong style="color:var(--ink);">${b.colorHarmony}%</strong></div>
          <div>Occasion fit (15%): <strong style="color:var(--ink);">${b.occasionFit}%</strong></div>
          <div>Accessories (10%): <strong style="color:var(--ink);">${b.accessoryFit}%</strong></div>
          <div>Freshness (10%): <strong style="color:var(--ink);">${b.freshness}%</strong></div>
          <div>Taste (5%): <strong style="color:var(--ink);">${b.personalTaste}%</strong></div>
        </div>
      </div>
    ` : ''}

    <div class="section-row"><h3 class="section-title">Pieces</h3></div>
    ${(outfit.items || outfit.itemRefs || []).map(it => `
      <div class="control-box" style="display:flex;align-items:center;gap:12px;padding:10px 12px;">
        <img src="${it.cutoutUrl || it.imageUrl || ''}" alt="" style="width:42px;height:42px;object-fit:contain;" />
        <div style="flex:1;">
          <div style="font-weight:600;font-size:13px;">${esc(it.name)}</div>
          <div style="font-size:12px;color:var(--ink-muted);">${esc(it.subType || '')} · ${esc(it.primaryColorName || '')}</div>
        </div>
      </div>
    `).join('')}

    <div style="display:flex;flex-direction:column;gap:8px;margin-top:14px;">
      <button class="btn-primary" data-action="wear-outfit" data-outfit-id="${outfit.id || ''}" data-combo="${esc(outfit.comboKey)}">
        Log as worn today
      </button>
      <div class="row-2">
        <button class="btn-secondary" data-action="save-outfit" data-outfit-id="${outfit.id || ''}" data-combo="${esc(outfit.comboKey)}">
          ${isSaved ? 'Saved' : 'Save look'}
        </button>
        <a class="btn-secondary" href="${pinCreateUrl}" target="_blank" rel="noopener noreferrer" style="text-decoration:none;">
          Save to Pinterest ↗
        </a>
      </div>
    </div>
  `;
}
