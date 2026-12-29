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
import { splitTextHtml } from './bits/motion.js';
import { esc, renderSpotlightItemCard } from './bits/SpotlightCard.js';
import { renderCardStack, renderOutfitCardInner } from './bits/CardStack.js';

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
    <div class="wb-head">
      <div>
        <h1 class="wb-title">${splitTextHtml('Taste Profile Setup')}</h1>
        <p class="wb-sub">Seed defaults once. Every generated outfit still asks occasion and style fresh.</p>
      </div>
    </div>

    <div style="max-width:620px;">
      <div class="wb-panel" style="margin-bottom:14px;">
        <div class="wb-param-head" style="margin-bottom:8px;">
          <span class="wb-param-title">First 5 wardrobe items</span>
          <span class="mono-tag">${Math.min(activeCount, 5)} / 5</span>
        </div>
        <div class="progress-track"><div class="progress-fill" style="width:${pct}%"></div></div>
      </div>

      <div class="wb-panel" style="margin-bottom:14px;">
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
        <button class="wb-btn-primary rb-magnet" data-action="save-onboarding">Save & open workbench</button>
        <button class="wb-btn-secondary" data-action="open-add-item">+ Add item</button>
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
    ? [{ id: 'all', label: 'All Accessories' }, ...ACCESSORY_TABS]
    : [{ id: 'all', label: 'All Clothing' }, ...CLOTHING_CATEGORIES];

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

  const countFor = (kind, catId) => {
    const src = kind === 'accessory' ? accessoryItems : clothingItems;
    return catId === 'all' ? src.length : src.filter(i => i.category === catId).length;
  };

  return `
    <div class="wb-head">
      <div>
        <span class="mono-tag">INVENTORY // ${activeItems.length} ITEMS</span>
        <h1 class="wb-title">${splitTextHtml('Wardrobe Workbench')}</h1>
        <p class="wb-sub">Real pieces only. Toggle laundry directly on any card or inspect tags & wear counts.</p>
      </div>
      <div style="display:flex;gap:8px;align-items:center;">
        <button class="wb-chip ${ui.closetOnlyClean ? 'is-active' : ''}" data-action="toggle-clean-only">Clean only</button>
        <button class="wb-btn-emerald rb-magnet" data-action="go-tab" data-tab="create">Open Studio →</button>
      </div>
    </div>

    ${activeItems.length < minTarget ? `
      <div class="wb-panel" style="margin-bottom:16px;">
        <div class="wb-param-head" style="margin-bottom:8px;">
          <span class="wb-param-title">Add ${minTarget - activeItems.length} more items to unlock outfit engine</span>
          <span class="mono-tag">${activeItems.length} / ${minTarget}</span>
        </div>
        <div class="progress-track"><div class="progress-fill" style="width:${pct}%"></div></div>
      </div>
    ` : ''}

    <div class="wb-closet-split">
      <!-- Unsloth-style Left Inventory Tree -->
      <aside class="wb-tree-panel" aria-label="Category Tree">
        <div class="wb-tree-head">Clothing (${clothingItems.length})</div>
        <button class="wb-tree-btn ${!isAcc && ui.closetCategory === 'all' ? 'is-active' : ''}"
                data-action="select-tree" data-kind="clothing" data-cat="all">
          <span>All clothing</span>
          <span class="wb-tree-count">${clothingItems.length}</span>
        </button>
        ${CLOTHING_CATEGORIES.map(c => `
          <button class="wb-tree-btn ${!isAcc && ui.closetCategory === c.id ? 'is-active' : ''}"
                  data-action="select-tree" data-kind="clothing" data-cat="${c.id}">
            <span>${esc(c.label)}</span>
            <span class="wb-tree-count">${countFor('clothing', c.id)}</span>
          </button>
        `).join('')}

        <div class="wb-tree-head" style="margin-top:12px;">Accessories (${accessoryItems.length})</div>
        <button class="wb-tree-btn ${isAcc && ui.closetCategory === 'all' ? 'is-active' : ''}"
                data-action="select-tree" data-kind="accessory" data-cat="all">
          <span>All accessories</span>
          <span class="wb-tree-count">${accessoryItems.length}</span>
        </button>
        ${ACCESSORY_TABS.map(a => `
          <button class="wb-tree-btn ${isAcc && ui.closetCategory === a.id ? 'is-active' : ''}"
                  data-action="select-tree" data-kind="accessory" data-cat="${a.id}">
            <span>${esc(a.label)}</span>
            <span class="wb-tree-count">${countFor('accessory', a.id)}</span>
          </button>
        `).join('')}
      </aside>

      <!-- Main Inventory Stage -->
      <section>
        <!-- Mobile Kind & Category Switcher -->
        <div class="wb-mobile-cats">
          <div class="wb-seg" style="margin-bottom:8px;">
            <button class="wb-seg-btn ${!isAcc ? 'is-active' : ''}" data-action="set-closet-kind" data-kind="clothing">Clothing (${clothingItems.length})</button>
            <button class="wb-seg-btn ${isAcc ? 'is-active' : ''}" data-action="set-closet-kind" data-kind="accessory">Accessories (${accessoryItems.length})</button>
          </div>
          <div class="wb-chip-rail">
            ${tabs.map(t => `
              <button class="wb-chip ${ui.closetCategory === t.id ? 'is-active' : ''}" data-action="set-closet-cat" data-cat="${t.id}">
                ${esc(t.label)}
              </button>
            `).join('')}
          </div>
        </div>

        <div class="wb-filter-bar">
          <div class="wb-search-wrap">
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="11" cy="11" r="8"/><path d="M21 21l-4.35-4.35"/></svg>
            <input class="wb-input" type="search" id="closet-search-input" placeholder="Search items, colors, materials..." value="${esc(ui.closetSearch)}" />
          </div>
          <select class="wb-select" id="filter-color">
            <option value="all">Color: All</option>
            ${uniqueColors.map(c => `<option value="${esc(c)}" ${ui.closetColorFilter === c ? 'selected' : ''}>${esc(c)}</option>`).join('')}
          </select>
          <select class="wb-select" id="filter-season">
            <option value="all">Season: All</option>
            <option value="all-year" ${ui.closetSeasonFilter === 'all-year' ? 'selected' : ''}>All-year</option>
            <option value="summer" ${ui.closetSeasonFilter === 'summer' ? 'selected' : ''}>Summer</option>
            <option value="winter" ${ui.closetSeasonFilter === 'winter' ? 'selected' : ''}>Winter</option>
          </select>
          <select class="wb-select" id="filter-style">
            <option value="all">Style: All</option>
            ${STYLES.map(s => `<option value="${s.id}" ${ui.closetStyleFilter === s.id ? 'selected' : ''}>${esc(s.name)}</option>`).join('')}
          </select>
        </div>

        ${filtered.length ? `
          <div class="wb-item-grid">
            ${filtered.map((item, idx) => renderSpotlightItemCard(item, idx)).join('')}
          </div>
        ` : `
          <div class="empty-panel">
            <div class="empty-title">No items match this filter</div>
            <p class="empty-sub">
              ${ui.closetCategory !== 'all' ? `Add pieces to ${ui.closetCategory.replace('_', ' ')} or clear filters.` : 'Clear search filters or upload a new item.'}
            </p>
            <button class="wb-btn-primary rb-magnet" style="max-width:200px;" data-action="open-add-item">+ Add item</button>
          </div>
        `}
      </section>
    </div>
  `;
}

export function renderCreateView(state, ui) {
  const activeCount = state.items.filter(i => !i.archivedFlag).length;
  const c = ui.create;
  const lastStyleIds = state.lastCreatedChoice?.styleIds || [];

  const configPanel = `
    <div class="wb-panel">
      ${activeCount < 15 ? `
        <div class="wb-alert">
          <strong>${15 - activeCount} items short of 15-item minimum.</strong>
          Add more pieces to enable generation.
        </div>
      ` : ''}

      <div class="wb-param-head">
        <span class="wb-param-title">1 // Occasion</span>
        <span class="mono-tag">${c.occasionId ? esc(getOccasionName(c.occasionId).toUpperCase()) : 'REQUIRED'}</span>
      </div>
      <div class="wb-opt-grid">
        ${OCCASIONS.map(o => `
          <button class="wb-opt-card ${c.occasionId === o.id ? 'is-selected' : ''}"
            data-action="pick-occasion" data-occasion="${o.id}">
            <span class="wb-opt-name">${esc(o.name)}</span>
            <span class="wb-opt-sub">${esc(o.desc)}</span>
          </button>
        `).join('')}
      </div>

      <div class="wb-param-head">
        <span class="wb-param-title">2 // Style</span>
        <button class="wb-chip ${c.blendMode ? 'is-active' : ''}" data-action="toggle-blend-mode" style="height:24px;font-size:11px;">
          ${c.blendMode ? 'Blend 2: ON' : 'Blend 2'}
        </button>
      </div>
      <div class="wb-opt-grid">
        ${STYLES.filter(s => s.mvp).map(s => {
          const isSelected = c.styleIds.includes(s.id);
          const wasLast = lastStyleIds.includes(s.id) && !isSelected;
          return `
            <button class="wb-opt-card ${isSelected ? 'is-selected' : ''} ${wasLast ? 'is-last' : ''}"
              data-action="pick-style" data-style="${s.id}">
              <div class="palette-dots">
                ${s.palette.map(hex => `<span style="background:${hex}"></span>`).join('')}
              </div>
              <span class="wb-opt-name">${esc(s.name)}</span>
              <span class="wb-opt-sub">${esc(s.group)}</span>
            </button>
          `;
        }).join('')}
      </div>

      <div class="wb-param-head">
        <span class="wb-param-title">3 // Accessories & Filters</span>
        <span class="mono-tag">${esc(c.accessoryLevel.toUpperCase())}</span>
      </div>
      <div class="wb-seg">
        ${['minimal', 'balanced', 'loaded'].map(lvl => `
          <button class="wb-seg-btn ${c.accessoryLevel === lvl ? 'is-active' : ''}"
            data-action="set-acc-level" data-level="${lvl}">
            ${lvl.charAt(0).toUpperCase() + lvl.slice(1)}
          </button>
        `).join('')}
      </div>

      <div class="row-2 field-group">
        <div>
          <span class="field-label">Season</span>
          <select class="wb-select" id="create-season" style="width:100%;">
            <option value="all" ${c.seasonFilter === 'all' ? 'selected' : ''}>Any</option>
            <option value="summer" ${c.seasonFilter === 'summer' ? 'selected' : ''}>Summer</option>
            <option value="winter" ${c.seasonFilter === 'winter' ? 'selected' : ''}>Winter</option>
          </select>
        </div>
        <div>
          <span class="field-label">Must include</span>
          <select class="wb-select" id="create-must-include" style="width:100%;">
            <option value="">Any piece</option>
            ${state.items.filter(i => !i.archivedFlag && !i.laundryFlag).map(i => `
              <option value="${i.id}" ${c.mustIncludeId === i.id ? 'selected' : ''}>${esc(i.name)}</option>
            `).join('')}
          </select>
        </div>
      </div>

      <button class="wb-btn-primary rb-magnet" data-action="generate-outfits"
        ${(!c.occasionId || !c.styleIds.length || activeCount < 15) ? 'disabled' : ''}>
        Run Outfit Engine →
      </button>
    </div>
  `;

  let stageHtml = '';
  if (c.isGenerating) {
    stageHtml = `
      <div class="wb-panel">
        <div class="skel-box" style="height:20px;width:45%;margin-bottom:14px;"></div>
        <div style="display:grid;grid-template-columns:repeat(3,1fr);gap:8px;margin-bottom:14px;">
          <div class="skel-box" style="aspect-ratio:1/1;"></div>
          <div class="skel-box" style="aspect-ratio:1/1;"></div>
          <div class="skel-box" style="aspect-ratio:1/1;"></div>
        </div>
        <div class="skel-box" style="height:16px;width:82%;"></div>
      </div>
    `;
  } else if (c.step === 'results' && c.result) {
    const res = c.result;
    const isGrid = c.viewMode === 'grid';
    stageHtml = `
      <div>
        <div style="display:flex;justify-content:space-between;align-items:center;gap:10px;flex-wrap:wrap;margin-bottom:14px;">
          <div>
            <span class="mono-tag">RESULTS // ${res.outfits.length} OUTFITS · ${esc(getOccasionName(c.occasionId).toUpperCase())}</span>
          </div>
          <div style="display:flex;gap:6px;align-items:center;">
            <div class="wb-seg" style="margin:0;">
              <button class="wb-seg-btn ${!isGrid ? 'is-active' : ''}" data-action="set-studio-mode" data-mode="stack" style="padding:0 10px;">Deck</button>
              <button class="wb-seg-btn ${isGrid ? 'is-active' : ''}" data-action="set-studio-mode" data-mode="grid" style="padding:0 10px;">Grid</button>
            </div>
            <button class="wb-chip" data-action="regenerate-outfits">↻ Re-run</button>
          </div>
        </div>

        ${res.gaps?.length ? `
          <div class="wb-alert">
            <strong>Gap detected:</strong> ${esc(res.gaps[0])}
            <div style="margin-top:8px;display:flex;gap:8px;">
              <button class="wb-chip" data-action="go-tab" data-tab="inspire">See blueprint</button>
              <button class="wb-chip" data-action="open-add-item">+ Add piece</button>
            </div>
          </div>
        ` : ''}

        ${isGrid ? `
          <div class="wb-cards-grid">
            ${res.outfits.map((outfit, idx) => `
              <article class="wb-outfit-card rb-spotlight">
                ${renderOutfitCardInner(outfit, idx, state, c.lockedSlots)}
              </article>
            `).join('')}
          </div>
        ` : renderCardStack(res.outfits, c.deckIndex, state, c.lockedSlots)}
      </div>
    `;
  } else {
    stageHtml = `
      <div class="empty-panel">
        <span class="mono-tag" style="display:block;margin-bottom:8px;">OUTFIT DECK READY</span>
        <div class="empty-title">Configure Occasion & Style</div>
        <p class="empty-sub">Every run scores clean wardrobe pieces across style affinity, CIELAB color distance, formality, metal consistency, and wear freshness.</p>
      </div>
    `;
  }

  return `
    <div class="wb-head">
      <div>
        <span class="mono-tag">RULE-BASED ENGINE // EXPLAINABLE SCORING</span>
        <h1 class="wb-title">${splitTextHtml('Outfit Studio')}</h1>
      </div>
    </div>
    <div class="studio-workbench">
      ${configPanel}
      ${stageHtml}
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
    <div class="wb-head">
      <div>
        <span class="mono-tag">OFFLINE ARCHIVE // WEAR LOG</span>
        <h1 class="wb-title">${splitTextHtml('Saved Looks')}</h1>
      </div>
    </div>

    <div class="stat-grid">
      <div class="stat-tile">
        <div class="stat-val" data-decrypt="${state.savedOutfits.length}">${state.savedOutfits.length}</div>
        <div class="stat-lbl">SAVED</div>
      </div>
      <div class="stat-tile">
        <div class="stat-val" data-decrypt="${state.wearLogs.length}">${state.wearLogs.length}</div>
        <div class="stat-lbl">WORN LOGS</div>
      </div>
      <div class="stat-tile">
        <div class="stat-val" data-decrypt="${streak}d">${streak}d</div>
        <div class="stat-lbl">STREAK</div>
      </div>
    </div>

    <div class="calendar-strip">
      ${days.map(d => `
        <div class="cal-day ${d.hasWear ? 'worn' : ''}">
          <div style="opacity:0.75;margin-bottom:2px;">${d.label}</div>
          <div style="font-weight:700;">${d.dayNum}</div>
        </div>
      `).join('')}
    </div>

    <div class="wb-chip-rail" style="margin-bottom:16px;">
      <button class="wb-chip ${ui.looksFilter === 'all' ? 'is-active' : ''}" data-action="set-looks-filter" data-filter="all">All</button>
      <button class="wb-chip ${ui.looksFilter === 'worn' ? 'is-active' : ''}" data-action="set-looks-filter" data-filter="worn">Worn</button>
      ${STYLES.filter(s => s.mvp).map(s => `
        <button class="wb-chip ${ui.looksFilter === s.id ? 'is-active' : ''}" data-action="set-looks-filter" data-filter="${s.id}">${esc(s.name)}</button>
      `).join('')}
    </div>

    ${list.length ? `
      <div class="wb-cards-grid">
        ${list.map(look => {
          const resolvedItems = (look.itemRefs || []).map(ref => {
            const live = state.items.find(i => i.id === ref.id && !i.archivedFlag);
            return live ? { ...live, removed: false } : { ...ref, removed: true };
          });
          return `
            <article class="wb-outfit-card rb-spotlight" data-action="open-saved-detail" data-combo="${esc(look.comboKey)}" style="cursor:pointer;">
              <div class="deck-head">
                <div>
                  <span class="mono-tag">${esc(getOccasionName(look.occasionId).toUpperCase())} · ${esc(look.styleLabel.toUpperCase())}</span>
                  <div class="deck-hint">${new Date(look.savedAt).toLocaleDateString()}</div>
                </div>
                <span class="score-badge">${look.score}%</span>
              </div>
              <div class="deck-collage">
                ${resolvedItems.slice(0, 6).map(it => `
                  <div class="deck-slot">
                    ${it.removed
                      ? `<span class="mono-tag">REMOVED</span>`
                      : `<img src="${it.cutoutUrl || it.imageUrl}" alt="${esc(it.name)}" />`}
                    <span class="deck-slot-lbl">${esc(it.removed ? 'REMOVED' : it.subType)}</span>
                  </div>
                `).join('')}
              </div>
              <div class="deck-reason">${esc(look.reasonText)}</div>
            </article>
          `;
        }).join('')}
      </div>
    ` : `
      <div class="empty-panel">
        <div class="empty-title">No saved looks yet</div>
        <p class="empty-sub">Swipe right or click Save on any outfit in the Studio to keep it available offline.</p>
        <button class="wb-btn-primary rb-magnet" style="max-width:220px;" data-action="go-tab" data-tab="create">Open Outfit Studio</button>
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
    <div class="wb-head">
      <div>
        <span class="mono-tag">STYLE RULES // CLOSET GAP ANALYZER</span>
        <h1 class="wb-title">${splitTextHtml('Inspire & Gaps')}</h1>
      </div>
    </div>

    <div class="wb-chip-rail" style="margin-bottom:16px;">
      ${STYLES.map(s => `
        <button class="wb-chip ${s.id === style.id ? 'is-active' : ''}" data-action="set-inspire-style" data-style="${s.id}">
          ${esc(s.name)}
        </button>
      `).join('')}
    </div>

    <div class="studio-workbench" style="grid-template-columns:repeat(auto-fit, minmax(300px, 1fr));">
      <div class="wb-panel rb-spotlight">
        <div class="wb-param-head">
          <span class="mono-tag">${esc(style.group.toUpperCase())}</span>
          <div class="palette-dots" style="margin:0;">
            ${style.palette.map(hex => `<span style="background:${hex}"></span>`).join('')}
          </div>
        </div>
        <h2 style="font-family:var(--font-display);font-size:22px;margin:0 0 6px;">${esc(style.name)}</h2>
        <p class="wb-sub" style="margin-bottom:14px;">${esc(style.description)}</p>

        <div style="padding:12px;border-radius:8px;background:var(--bg);border:1px solid var(--border);margin-bottom:14px;">
          <div class="mono-tag" style="margin-bottom:4px;">REFERENCE SILHOUETTE</div>
          <div style="font-weight:600;font-size:13px;margin-bottom:4px;">${esc(style.fallbackInspiration.title)}</div>
          <div style="font-size:12px;color:var(--ink-secondary);margin-bottom:6px;">${esc(style.fallbackInspiration.caption)}</div>
          <div class="mono-tag">KEY: ${esc(style.keyItemTypes.join(' · '))}</div>
        </div>

        <div class="row-2">
          <a class="wb-btn-primary rb-magnet" href="${pinterestUrl}" target="_blank" rel="noopener noreferrer" style="text-decoration:none;">
            Pinterest Looks ↗
          </a>
          <button class="wb-btn-secondary" data-action="try-inspire-style" data-style="${style.id}">
            Run in Studio
          </button>
        </div>
      </div>

      <div class="wb-panel">
        <div class="wb-param-head">
          <span class="wb-param-title">Closet coverage // ${esc(style.name)}</span>
          <span class="mono-tag">${gaps.length ? `${gaps.length} GAPS` : '100% READY'}</span>
        </div>
        ${gaps.length ? `
          <div class="wb-alert" style="margin-bottom:12px;">
            ${gaps.map(g => `<div style="margin-bottom:6px;">• ${esc(g)}</div>`).join('')}
          </div>
          <button class="wb-btn-primary rb-magnet" data-action="open-add-item">+ Add Missing Piece</button>
        ` : `
          <div style="padding:16px;border-radius:8px;background:var(--emerald-soft);border:1px solid var(--emerald);color:var(--emerald);font-weight:600;font-size:13px;">
            All core slots covered for ${esc(style.name)} — tops, bottoms, footwear, and matching metal accessories are ready.
          </div>
        `}
      </div>
    </div>
  `;
}

export function renderProfileView(state) {
  const activeCount = state.items.filter(i => !i.archivedFlag).length;
  const streak = computeWearStreak(state.wearLogs);
  const milestones = [
    { label: 'First 5 items', unlocked: activeCount >= 5 },
    { label: '15-item engine unlock', unlocked: activeCount >= 15 },
    { label: 'First saved look', unlocked: state.savedOutfits.length >= 1 },
    { label: '7-day wear streak', unlocked: streak >= 7 }
  ];

  return `
    <div class="wb-head">
      <div>
        <span class="mono-tag">ACCOUNT // PRIVATE BY DEFAULT</span>
        <h1 class="wb-title">${splitTextHtml(state.user.displayName)}</h1>
        <p class="wb-sub">${esc(state.user.email)} · Wardrobe photos remain local until you share a look.</p>
      </div>
    </div>

    <div style="max-width:680px;display:flex;flex-direction:column;gap:14px;">
      <div class="wb-panel">
        <div class="wb-param-head" style="margin-bottom:0;">
          <div>
            <div style="font-weight:600;">Workbench Theme</div>
            <div class="wb-sub" style="margin:0;">Obsidian Slate (dark) or Crisp Paper (light)</div>
          </div>
          <button class="wb-chip is-active" data-action="toggle-theme">
            ${state.theme === 'dark' ? 'Dark Mode' : 'Light Mode'}
          </button>
        </div>
      </div>

      <div class="wb-panel">
        <div class="wb-param-head">
          <span class="wb-param-title">Milestones</span>
        </div>
        <div class="wb-opt-grid" style="margin-bottom:0;">
          ${milestones.map(m => `
            <div class="wb-opt-card ${m.unlocked ? 'is-selected' : ''}" style="cursor:default;">
              <span class="wb-opt-name">${esc(m.label)}</span>
              <span class="wb-opt-sub">${m.unlocked ? 'Unlocked' : 'In progress'}</span>
            </div>
          `).join('')}
        </div>
      </div>

      <div class="wb-panel">
        <div class="wb-param-head">
          <span class="wb-param-title">Taste Profile</span>
          <button class="wb-chip" data-action="open-onboarding">Edit quiz</button>
        </div>
        <div style="font-size:13px;margin-bottom:5px;"><strong>Styles:</strong> ${(state.user.tasteProfile?.favoriteStyles || []).map(getStyleName).join(', ') || 'None'}</div>
        <div style="font-size:13px;margin-bottom:5px;"><strong>Colors:</strong> ${(state.user.tasteProfile?.usualColors || []).join(', ') || 'None'}</div>
        <div style="font-size:13px;"><strong>Fit:</strong> ${esc(state.user.tasteProfile?.fitPreference || 'relaxed')}</div>
      </div>

      <div class="wb-panel">
        <div class="wb-param-head"><span class="wb-param-title">Data & Privacy</span></div>
        <div style="display:flex;flex-direction:column;gap:8px;">
          <button class="wb-btn-secondary" data-action="export-data">Export wardrobe & looks (JSON)</button>
          <button class="wb-btn-secondary" data-action="load-demo-closet">Restore 24-item starter closet</button>
          <button class="wb-btn-danger" data-action="clear-all-data">Delete all closet data</button>
        </div>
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
    <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:14px;">
      <div>
        <span class="mono-tag">FAST CAPTURE // <= 3 TAPS</span>
        <h2 style="font-family:var(--font-display);font-size:18px;margin:2px 0 0;">Add to Wardrobe</h2>
      </div>
      <button class="wb-chip" data-action="close-sheet">Close</button>
    </div>

    <div class="wb-panel" style="text-align:center;margin-bottom:12px;">
      ${draft.queueTotal > 1 ? `<div class="mono-tag" style="margin-bottom:8px;">QUEUE ${draft.queueIndex + 1} / ${draft.queueTotal}</div>` : ''}
      <div style="width:116px;height:124px;margin:0 auto 10px;border-radius:8px;background:var(--bg-tile);display:grid;place-items:center;overflow:hidden;">
        <img src="${draft.cutoutUrl}" alt="Cutout preview" style="width:84%;height:84%;object-fit:contain;" />
      </div>
      <label class="wb-btn-secondary" style="cursor:pointer;margin-bottom:6px;">
        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M23 19a2 2 0 0 1-2 2H3a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h4l2-3h6l2 3h4a2 2 0 0 1 2 2z"/><circle cx="12" cy="13" r="4"/></svg>
        <span>Upload photo or bulk (up to 20)</span>
        <input type="file" id="item-photo-upload" accept="image/*" multiple style="display:none;" />
      </label>
      <div style="font-size:11px;color:var(--ink-muted);">Auto-cutout & CIELAB color extraction</div>
    </div>

    <div class="wb-seg">
      <button class="wb-seg-btn ${!isAcc ? 'is-active' : ''}" data-action="draft-set-kind" data-kind="clothing">Clothing</button>
      <button class="wb-seg-btn ${isAcc ? 'is-active' : ''}" data-action="draft-set-kind" data-kind="accessory">Accessory</button>
    </div>

    <div class="field-group">
      <span class="field-label">Item name</span>
      <input class="wb-input plain" id="draft-name" type="text" value="${esc(draft.name)}" placeholder="e.g., Heavyweight Boxy Tee" />
    </div>

    <div class="row-2 field-group">
      <div>
        <span class="field-label">Category</span>
        <select class="wb-select" id="draft-category" style="width:100%;">
          ${catList.map(c => `<option value="${c.id}" ${c.id === activeCat.id ? 'selected' : ''}>${esc(c.label)}</option>`).join('')}
        </select>
      </div>
      <div>
        <span class="field-label">Sub-type</span>
        <select class="wb-select" id="draft-subtype" style="width:100%;">
          ${(activeCat.subTypes || []).map(st => `<option value="${esc(st)}" ${st === draft.subType ? 'selected' : ''}>${esc(st)}</option>`).join('')}
        </select>
      </div>
    </div>

    <div class="row-2 field-group">
      <div>
        <span class="field-label">Color</span>
        <select class="wb-select" id="draft-color" style="width:100%;">
          ${NAMED_COLORS.map(c => `<option value="${esc(c.name)}" ${c.name === draft.primaryColorName ? 'selected' : ''}>${esc(c.name)}</option>`).join('')}
        </select>
      </div>
      <div>
        <span class="field-label">Pattern</span>
        <select class="wb-select" id="draft-pattern" style="width:100%;">
          ${['solid', 'striped', 'plaid', 'graphic', 'floral', 'other'].map(p => `<option value="${p}" ${p === draft.pattern ? 'selected' : ''}>${p}</option>`).join('')}
        </select>
      </div>
    </div>

    <div class="row-2 field-group">
      <div>
        <span class="field-label">Season</span>
        <select class="wb-select" id="draft-season" style="width:100%;">
          <option value="all-year" ${draft.season === 'all-year' ? 'selected' : ''}>All-year</option>
          <option value="summer" ${draft.season === 'summer' ? 'selected' : ''}>Summer</option>
          <option value="winter" ${draft.season === 'winter' ? 'selected' : ''}>Winter</option>
        </select>
      </div>
      <div>
        <span class="field-label">Formality</span>
        <select class="wb-select" id="draft-formality" style="width:100%;">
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

    <button class="wb-btn-primary rb-magnet" data-action="confirm-add-item">
      ${draft.queueTotal > 1 && draft.queueIndex < draft.queueTotal - 1 ? 'Confirm & next photo →' : 'Confirm & save'}
    </button>
  `;
}

export function renderItemDetailSheet(item) {
  return `
    <div class="sheet-handle"></div>
    <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:14px;">
      <span class="mono-tag">${esc(item.kind.toUpperCase())} // ${esc(item.subType.toUpperCase())}</span>
      <button class="wb-chip" data-action="close-sheet">Close</button>
    </div>

    <div style="display:flex;gap:14px;align-items:center;margin-bottom:16px;">
      <div style="width:94px;height:106px;border-radius:8px;background:var(--bg-tile);display:grid;place-items:center;flex-shrink:0;">
        <img src="${item.cutoutUrl || item.imageUrl}" alt="${esc(item.name)}" style="width:82%;height:82%;object-fit:contain;" />
      </div>
      <div style="min-width:0;">
        <h2 style="font-family:var(--font-display);font-size:18px;margin:0 0 6px;">${esc(item.name)}</h2>
        <div class="wb-color-chip" style="font-size:12px;color:var(--ink-secondary);margin-bottom:6px;">
          <span class="wb-swatch" style="background:${esc(item.primaryColorHex)}"></span>
          ${esc(item.primaryColorName)} · ${esc(item.pattern)} · F${item.formality}
        </div>
        <div class="mono-tag">
          WORN ${item.wearCount || 0}× · ${item.lastWorn ? `LAST ${new Date(item.lastWorn).toLocaleDateString()}` : 'UNWORN'}
        </div>
      </div>
    </div>

    <div class="row-2" style="margin-bottom:12px;">
      <button class="wb-btn-act ${item.favoriteFlag ? 'is-emerald' : ''}" data-action="toggle-item-fav" data-id="${item.id}">
        ${item.favoriteFlag ? 'Favorited ✓' : 'Favorite'}
      </button>
      <button class="wb-btn-act ${item.laundryFlag ? 'is-emerald' : ''}" data-action="toggle-item-laundry" data-id="${item.id}">
        ${item.laundryFlag ? 'In Laundry' : 'Clean / Ready'}
      </button>
    </div>

    <div class="wb-panel" style="margin-bottom:12px;">
      <span class="field-label">Style tags</span>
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
      <button class="wb-btn-secondary" data-action="duplicate-item" data-id="${item.id}">Duplicate</button>
      <button class="wb-btn-danger" data-action="delete-item" data-id="${item.id}">Delete</button>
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
    <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:14px;">
      <h2 style="font-family:var(--font-display);font-size:18px;margin:0;">Closet Telemetry</h2>
      <button class="wb-chip" data-action="close-sheet">Close</button>
    </div>
    <div class="stat-grid">
      <div class="stat-tile"><div class="stat-val">${active.length}</div><div class="stat-lbl">TOTAL</div></div>
      <div class="stat-tile"><div class="stat-val">${active.filter(i => i.laundryFlag).length}</div><div class="stat-lbl">LAUNDRY</div></div>
      <div class="stat-tile"><div class="stat-val">${active.filter(i => i.favoriteFlag).length}</div><div class="stat-lbl">FAVORITES</div></div>
    </div>
    <div class="wb-panel" style="margin-bottom:12px;">
      <div class="mono-tag" style="margin-bottom:6px;">WEAR EXTREMES</div>
      <div style="font-size:12px;margin-bottom:4px;"><strong>Most worn:</strong> ${mostWorn ? `${esc(mostWorn.name)} (${mostWorn.wearCount}×)` : '—'}</div>
      <div style="font-size:12px;"><strong>Least worn:</strong> ${leastWorn ? `${esc(leastWorn.name)} (${leastWorn.wearCount}×)` : '—'}</div>
    </div>
    <div class="wb-panel" style="margin-bottom:12px;">
      <div class="mono-tag" style="margin-bottom:6px;">COLOR DISTRIBUTION</div>
      ${topColors.map(([c, count]) => `
        <div style="display:flex;justify-content:space-between;font-size:12px;margin-bottom:4px;">
          <span>${esc(c)}</span>
          <span class="mono-tag">${count}</span>
        </div>
      `).join('')}
    </div>
    <div class="wb-panel">
      <div class="mono-tag" style="margin-bottom:6px;">CATEGORY COUNTS</div>
      ${Object.entries(byCat).map(([cat, count]) => `
        <div style="display:flex;justify-content:space-between;font-size:12px;margin-bottom:4px;">
          <span>${esc(cat.replace('_', ' '))}</span>
          <span class="mono-tag">${count}</span>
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
      <h2 style="font-family:var(--font-display);font-size:18px;margin:0;text-transform:capitalize;">Swap ${esc(slotKey)}</h2>
      <button class="wb-chip" data-action="close-sheet">Close</button>
    </div>

    ${current ? `
      <div class="wb-panel" style="display:flex;justify-content:space-between;align-items:center;gap:10px;margin-bottom:14px;">
        <div style="display:flex;align-items:center;gap:10px;">
          <img src="${current.cutoutUrl || current.imageUrl}" alt="" style="width:46px;height:46px;object-fit:contain;" />
          <div>
            <div style="font-weight:600;font-size:13px;">${esc(current.name)}</div>
            <div style="font-size:11px;color:var(--ink-muted);">${esc(current.primaryColorName)}</div>
          </div>
        </div>
        <button class="wb-chip ${isLocked ? 'is-active' : ''}" data-action="toggle-lock-slot" data-slot="${slotKey}" data-item-id="${current.id}">
          ${isLocked ? 'Locked ✓' : 'Lock'}
        </button>
      </div>
    ` : ''}

    <div class="mono-tag" style="margin-bottom:8px;">RANKED ALTERNATIVES</div>
    ${alternatives.length ? alternatives.map(alt => `
      <div class="wb-panel" style="display:flex;justify-content:space-between;align-items:center;cursor:pointer;margin-bottom:8px;padding:10px 12px;"
           data-action="apply-slot-swap" data-outfit-id="${outfit.id}" data-slot="${slotKey}" data-item-id="${alt.item.id}">
        <div style="display:flex;align-items:center;gap:10px;">
          <img src="${alt.item.cutoutUrl || alt.item.imageUrl}" alt="" style="width:42px;height:42px;object-fit:contain;" />
          <div>
            <div style="font-weight:600;font-size:13px;">${esc(alt.item.name)}</div>
            <div style="font-size:11px;color:var(--ink-muted);">${esc(alt.item.primaryColorName)} · ${alt.rankScore}% fit</div>
          </div>
        </div>
        <span class="wb-chip is-active">Swap</span>
      </div>
    `).join('') : `<p class="wb-sub">No other clean alternatives in this category.</p>`}
  `;
}

export function renderOutfitDetailSheet(outfit, isSaved) {
  const b = outfit.breakdown || {};
  const shareText = encodeURIComponent(`FashionDrobe Look (${outfit.styleLabel}): ${outfit.reasonText}`);
  const pinCreateUrl = `https://www.pinterest.com/pin/create/button/?description=${shareText}`;

  return `
    <div class="sheet-handle"></div>
    <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:12px;">
      <h2 style="font-family:var(--font-display);font-size:18px;margin:0;">${esc(outfit.styleLabel)} · ${outfit.score}%</h2>
      <button class="wb-chip" data-action="close-sheet">Close</button>
    </div>

    <p class="wb-sub" style="margin-bottom:14px;">${esc(outfit.reasonText)}</p>

    ${b.styleMatch !== undefined ? `
      <div class="wb-panel" style="margin-bottom:14px;">
        <div class="mono-tag" style="margin-bottom:8px;">ENGINE SCORE BREAKDOWN</div>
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

    <div class="mono-tag" style="margin-bottom:8px;">GARMENTS & ACCESSORIES</div>
    ${(outfit.items || outfit.itemRefs || []).map(it => `
      <div class="wb-panel" style="display:flex;align-items:center;gap:12px;padding:10px 12px;margin-bottom:8px;">
        <img src="${it.cutoutUrl || it.imageUrl || ''}" alt="" style="width:40px;height:40px;object-fit:contain;" />
        <div style="flex:1;">
          <div style="font-weight:600;font-size:13px;">${esc(it.name)}</div>
          <div style="font-size:11px;color:var(--ink-muted);">${esc(it.subType || '')} · ${esc(it.primaryColorName || '')}</div>
        </div>
      </div>
    `).join('')}

    <div style="display:flex;flex-direction:column;gap:8px;margin-top:14px;">
      <button class="wb-btn-primary rb-magnet" data-action="wear-outfit" data-outfit-id="${outfit.id || ''}" data-combo="${esc(outfit.comboKey)}">
        I wore this today
      </button>
      <div class="row-2">
        <button class="wb-btn-secondary" data-action="save-outfit" data-outfit-id="${outfit.id || ''}" data-combo="${esc(outfit.comboKey)}">
          ${isSaved ? 'Saved ✓' : 'Save look'}
        </button>
        <a class="wb-btn-secondary" href="${pinCreateUrl}" target="_blank" rel="noopener noreferrer" style="text-decoration:none;">
          Save to Pinterest ↗
        </a>
      </div>
    </div>
  `;
}
