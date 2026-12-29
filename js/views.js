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

export function esc(str) {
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

const STAR_SVG = `<svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M12 0 L14.8 9.2 L24 12 L14.8 14.8 L12 24 L9.2 14.8 L0 12 L9.2 9.2 Z"/></svg>`;
const ARROW_R = `<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12h14M13 6l6 6-6 6"/></svg>`;
const ARROW_L = `<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M19 12H5M11 6l-6 6 6 6"/></svg>`;

const RUNWAY_MODEL_IMGS = ['assets/look-1.jpg', 'assets/look-2.jpg', 'assets/look-3.jpg'];

export function renderMainApp(state, ui) {
  const activeItems = state.items.filter(i => !i.archivedFlag);
  const c = ui.create;
  const lastStyleIds = state.lastCreatedChoice?.styleIds || [];

  // Determine Runway Carousel looks (either generated outfits or 3 preview combinations from user's real closet)
  const previewLooks = buildPreviewLooks(activeItems);
  const activeLooks = c.result?.outfits?.length ? c.result.outfits : previewLooks;
  const activeIdx = Math.min(ui.runwayIndex, Math.max(0, activeLooks.length - 1));
  const currentLook = activeLooks[activeIdx];
  const prevIdx = (activeIdx - 1 + activeLooks.length) % activeLooks.length;
  const nextIdx = (activeIdx + 1) % activeLooks.length;

  const modelSlots = [
    { idx: prevIdx, pos: 'pos-left', img: RUNWAY_MODEL_IMGS[prevIdx % 3], look: activeLooks[prevIdx] },
    { idx: activeIdx, pos: 'pos-center', img: RUNWAY_MODEL_IMGS[activeIdx % 3], look: currentLook },
    { idx: nextIdx, pos: 'pos-right', img: RUNWAY_MODEL_IMGS[nextIdx % 3], look: activeLooks[nextIdx] }
  ];

  const topTagLabel = (currentLook?.slots?.top?.subType || currentLook?.slots?.onePiece?.subType || 'BOXY TEE').toUpperCase();
  const bottomTagLabel = (currentLook?.slots?.bottom?.subType || currentLook?.slots?.footwear?.subType || 'BAGGY JEANS').toUpperCase();

  // Closet 01 filtered items
  const closetPool = activeItems.filter(i => {
    if (ui.dropFilter === 'all') return true;
    if (ui.dropFilter === 'accessories') return i.kind === 'accessory';
    return i.category === ui.dropFilter;
  });

  // Inspire 02 style & gap
  const inspireStyle = STYLES.find(s => s.id === ui.inspireStyleId) || STYLES[0];
  const inspireGaps = detectStyleGaps(activeItems, [inspireStyle.id], 'casual_hangout');
  const hotspotLabel = inspireGaps.length ? 'MISSING PIECE' : 'ARCHIVE LOOK';

  const lookPieces = currentLook
    ? [
        currentLook.slots?.top && { key: 'top', item: currentLook.slots.top },
        currentLook.slots?.bottom && { key: 'bottom', item: currentLook.slots.bottom },
        currentLook.slots?.outerwear && { key: 'outerwear', item: currentLook.slots.outerwear },
        currentLook.slots?.onePiece && { key: 'onePiece', item: currentLook.slots.onePiece },
        currentLook.slots?.footwear && { key: 'footwear', item: currentLook.slots.footwear },
        ...(currentLook.accessories || []).slice(0, 2).map(a => ({ key: `acc_${a.id}`, item: a, isAcc: true }))
      ].filter(Boolean)
    : [];

  const isSaved = currentLook && state.savedOutfits.some(s => s.comboKey === currentLook.comboKey);
  const isWornToday = currentLook && state.wearLogs.some(
    w => w.comboKey === currentLook.comboKey && w.date.slice(0, 10) === new Date().toISOString().slice(0, 10)
  );

  return `
    <!-- SECTION 1: HERO -->
    <section class="hero" id="hero">
      <div class="hero-top">
        <div class="hero-star-row">
          <span style="color:var(--accent);display:inline-flex;">${STAR_SVG}</span>
          <span>REAL CLOSET · ${activeItems.length} ITEMS</span>
        </div>
        <button class="cbtn solid" style="width:204px;" data-action="scroll-to" data-target="runway">
          <span>CREATE OUTFIT</span>
          ${ARROW_R}
        </button>
        <button class="cbtn outline" style="width:204px;" data-action="open-add-item">
          <span>+ ADD ITEM</span>
          ${ARROW_R}
        </button>
      </div>

      <div class="hero-figure-wrap">
        <img class="hero-figure" src="assets/hero-figure.jpg" alt="Streetwear lookbook silhouette" />
      </div>

      <h1 class="hero-headline">
        <span class="hero-line-1 bk">WEAR YOUR</span>
        <span class="hero-line-2 it">CLOSET.</span>
      </h1>
    </section>

    <!-- SECTION 2: RUNWAY & OUTFIT BUILDER -->
    <section class="runway-sec" id="runway">
      <h2 class="sec-h2 bk">RUNWAY</h2>

      <!-- Fresh Occasion & Style Chooser (never auto-applied without asking) -->
      <div class="studio-picker">
        <div class="picker-lbl-row">
          <span class="eyebrow-row"><span class="sq"></span> 1 / OCCASION</span>
          <span style="font-size:11px;font-weight:700;color:var(--mid);text-transform:uppercase;">
            ${c.occasionId ? esc(getOccasionName(c.occasionId)) : 'REQUIRED'}
          </span>
        </div>
        <div class="picker-grid">
          ${OCCASIONS.map(o => `
            <button class="pill ${c.occasionId === o.id ? 'on' : ''}" data-action="pick-occasion" data-occasion="${o.id}">
              ${esc(o.name)}
            </button>
          `).join('')}
        </div>

        <div class="picker-lbl-row">
          <span class="eyebrow-row"><span class="sq"></span> 2 / STYLE</span>
          <button class="pill ${c.blendMode ? 'on' : ''}" style="height:26px;padding:0 9px;font-size:10px;" data-action="toggle-blend-mode">
            ${c.blendMode ? 'BLEND 2: ON' : 'BLEND 2'}
          </button>
        </div>
        <div class="picker-grid">
          ${STYLES.filter(s => s.mvp).slice(0, 9).map(s => {
            const selected = c.styleIds.includes(s.id);
            const wasLast = lastStyleIds.includes(s.id) && !selected;
            return `
              <button class="pill ${selected ? 'on' : ''} ${wasLast ? 'was-last' : ''}" data-action="pick-style" data-style="${s.id}">
                ${esc(s.name)}
              </button>
            `;
          }).join('')}
        </div>

        <div class="picker-lbl-row">
          <span class="eyebrow-row"><span class="sq"></span> ACCESSORIES</span>
          <span style="font-size:11px;font-weight:700;color:var(--mid);text-transform:uppercase;">${esc(c.accessoryLevel)}</span>
        </div>
        <div class="picker-grid" style="margin-bottom:12px;">
          ${['minimal', 'balanced', 'loaded'].map(lvl => `
            <button class="pill ${c.accessoryLevel === lvl ? 'on' : ''}" data-action="set-acc-level" data-level="${lvl}">
              ${esc(lvl)}
            </button>
          `).join('')}
        </div>

        <button class="cbtn solid full" data-action="generate-outfits"
          ${(!c.occasionId || !c.styleIds.length || activeItems.length < 15) ? 'disabled' : ''}>
          <span>${c.isGenerating ? 'ASSEMBLING LOOKS...' : 'GENERATE LOOKS'}</span>
          ${ARROW_R}
        </button>

        ${activeItems.length < 15 ? `
          <div class="alert-box" style="margin-top:10px;margin-bottom:0;">
            Add ${15 - activeItems.length} more items (15 minimum) to unlock the outfit engine.
          </div>
        ` : ''}
      </div>

      ${c.result?.gaps?.length ? `
        <div class="alert-box">
          <strong>MISSING PIECE:</strong> ${esc(c.result.gaps[0])}
        </div>
      ` : ''}

      <!-- 3-Model Depth-Scaled Carousel (.ring) -->
      <div class="ring" id="runway-ring">
        ${modelSlots.map(slot => `
          <div class="ring-slot ${slot.pos}" data-action="set-runway-idx" data-idx="${slot.idx}">
            <img src="${slot.img}" alt="Runway look ${slot.idx + 1}" />
            ${slot.pos === 'pos-center' ? `
              <span class="tag t-top" data-action="open-slot-swap" data-outfit-id="${currentLook?.id || ''}" data-slot-key="top">
                <span class="tag-line"></span><b>${esc(topTagLabel)}</b>
              </span>
              <span class="tag t-bottom" data-action="open-slot-swap" data-outfit-id="${currentLook?.id || ''}" data-slot-key="bottom">
                <b>${esc(bottomTagLabel)}</b><span class="tag-line"></span>
              </span>
            ` : ''}
          </div>
        `).join('')}
      </div>

      <!-- Carousel Controls -->
      <div class="ring-ctrl">
        <button class="circ" data-action="runway-prev" aria-label="Previous look">${ARROW_L}</button>
        <div class="ring-nums">
          ${activeLooks.map((_, i) => `
            <button class="ring-num ${i === activeIdx ? 'on' : ''}" data-action="set-runway-idx" data-idx="${i}">${i + 1}</button>
          `).join('')}
        </div>
        <button class="circ" data-action="runway-next" aria-label="Next look">${ARROW_R}</button>
        <button class="play-btn ${ui.runwayAutoplay ? 'on' : ''}" data-action="toggle-runway-play">
          <span>${ui.runwayAutoplay ? '❚❚ PAUSE' : '► PLAY'}</span>
        </button>
      </div>

      <!-- Shoppable Look Breakdown Panel -->
      ${currentLook ? `
        <div class="look-panel">
          <div class="eyebrow-row">
            <span class="sq"></span>
            <span>LOOK ${activeIdx + 1} / ${c.result ? `${currentLook.score}% MATCH` : 'CLOSET PREVIEW'}</span>
          </div>
          <h3 class="look-title">${esc(currentLook.styleLabel)} · ${esc(getOccasionName(currentLook.occasionId))}</h3>
          <p class="look-reason">${esc(currentLook.reasonText)}</p>

          ${lookPieces.map(({ key, item, isAcc }) => {
            const isLocked = c.lockedSlots[key] === item.id;
            return `
              <div class="garment-row">
                <div class="garment-head">
                  <div class="garment-thumb" data-action="open-item-detail" data-id="${item.id}" style="cursor:pointer;">
                    <img src="${item.cutoutUrl || item.imageUrl}" alt="${esc(item.name)}" />
                  </div>
                  <div>
                    <div class="garment-name">${esc(item.name)}</div>
                    <div class="garment-meta">${esc(item.primaryColorName)} · ${item.wearCount || 0}× WORN</div>
                  </div>
                </div>
                <div class="pill-row-4">
                  <button class="pill" data-action="open-slot-swap" data-outfit-id="${currentLook.id}" data-slot-key="${key}">
                    ${isAcc ? 'BALANCED' : 'SWAP'}
                  </button>
                  <button class="pill ${isLocked ? 'on' : ''}" data-action="toggle-lock-direct" data-slot="${key}" data-item-id="${item.id}">
                    ${isLocked ? 'LOCKED' : 'LOCK'}
                  </button>
                  <button class="pill ${item.favoriteFlag ? 'on' : ''}" data-action="quick-toggle-fav" data-id="${item.id}">
                    ${item.favoriteFlag ? 'FAV ✓' : 'FAV'}
                  </button>
                  <button class="pill ${item.laundryFlag ? 'on' : ''}" data-action="quick-toggle-laundry" data-id="${item.id}">
                    ${item.laundryFlag ? 'LAUNDRY' : 'CLEAN'}
                  </button>
                </div>
              </div>
            `;
          }).join('')}

          <div style="display:flex;flex-direction:column;gap:8px;margin-top:16px;">
            <button class="cbtn solid full" data-action="wear-outfit" data-outfit-id="${currentLook.id}" data-combo="${esc(currentLook.comboKey)}">
              <span>${isWornToday ? 'LOGGED AS WORN TODAY ✓' : 'I WORE THIS — SAVE LOOK'}</span>
              ${ARROW_R}
            </button>
            <div class="row-2">
              <button class="pill ${isSaved ? 'on' : ''}" style="height:40px;" data-action="save-outfit" data-outfit-id="${currentLook.id}" data-combo="${esc(currentLook.comboKey)}">
                ${isSaved ? 'SAVED ✓' : 'SAVE LOOK'}
              </button>
              <button class="pill" style="height:40px;" data-action="open-outfit-detail" data-outfit-id="${currentLook.id}" data-combo="${esc(currentLook.comboKey)}">
                SCORE BREAKDOWN
              </button>
            </div>
          </div>
        </div>
      ` : ''}
    </section>

    <!-- LOWER DARK HALF (#151919) -->
    <div class="dark-half">
      <!-- SECTION 3: CLOSET 01 -->
      <section class="drop-sec" id="drop">
        <div class="drop-head">
          <h2 class="drop-h2 bk">CLOSET 01</h2>
          <button class="shop-all" data-action="open-search">
            <span>VIEW ALL</span>
            ${ARROW_R}
          </button>
        </div>

        <div class="drop-cats">
          <button class="dark-pill ${ui.dropFilter === 'all' ? 'on' : ''}" data-action="set-drop-filter" data-filter="all">ALL (${activeItems.length})</button>
          ${CLOTHING_CATEGORIES.map(cat => `
            <button class="dark-pill ${ui.dropFilter === cat.id ? 'on' : ''}" data-action="set-drop-filter" data-filter="${cat.id}">${esc(cat.label)}</button>
          `).join('')}
          <button class="dark-pill ${ui.dropFilter === 'accessories' ? 'on' : ''}" data-action="set-drop-filter" data-filter="accessories">ACCESSORIES</button>
        </div>

        <div class="drop-track" id="drop-track">
          ${closetPool.map((item, idx) => `
            <article class="drop-card" data-action="open-item-detail" data-id="${item.id}">
              <div class="drop-img-box">
                <img src="${item.cutoutUrl || item.imageUrl}" alt="${esc(item.name)}" loading="lazy" />
                ${item.laundryFlag ? `<span class="drop-laundry">LAUNDRY</span>` : ''}
              </div>
              <div class="eyebrow-row" style="color:#ECEAE7;">
                <span class="sq"></span>
                <span>${idx + 1} / ${esc(item.category.replace('_', ' '))}</span>
              </div>
              <h4 class="drop-card-title">${esc(item.name)}</h4>
              <div class="drop-card-meta">${esc(item.primaryColorName)} · ${item.wearCount || 0}× WORN</div>
            </article>
          `).join('')}
        </div>

        <div class="drop-prog-wrap">
          <div class="drop-prog-track">
            <div class="drop-prog-fill" id="drop-prog-fill"></div>
          </div>
        </div>
      </section>

      <!-- SECTION 4: INSPIRE 02 -->
      <section class="camp-sec" id="campaign">
        <div class="eyebrow-row" style="color:#ECEAE7;">
          <span class="sq"></span>
          <span>INSPIRE 02 · ${esc(inspireStyle.name)}</span>
        </div>

        <h2 class="camp-h2">
          <span class="camp-l1 bk">YOUR STYLE</span>
          <span class="camp-l2 it">REMIXED.</span>
        </h2>

        <button class="cbtn light-solid" style="width:220px;" data-action="open-inspire-drawer">
          <span>GET INSPIRED</span>
          ${ARROW_R}
        </button>

        <div class="poster ${ui.hidePosterHud ? 'hide-hud' : ''}" id="inspire-poster">
          <img src="assets/campaign-poster.jpg" alt="Street style crosswalk inspiration" />
          <span class="poster-star">${STAR_SVG}</span>
          <button class="poster-x" data-action="toggle-poster-hud" aria-label="Toggle look tags">×</button>
          <button class="poster-hotspot" data-action="open-inspire-drawer" aria-label="Inspect style gaps">
            <span class="poster-hotspot-tag">${hotspotLabel}</span>
          </button>
          <div class="poster-wm bk">FASHIONDROBE</div>
        </div>
      </section>
    </div>
  `;
}

function buildPreviewLooks(items) {
  const pick = (cat, fallbackIdx = 0) => items.find(i => i.category === cat && !i.laundryFlag) || items[fallbackIdx];
  const l1Top = items.find(i => i.id === 'it_5') || pick('tops', 0);
  const l1Bot = items.find(i => i.id === 'it_9') || pick('bottoms', 1);
  const l1Shoe = items.find(i => i.id === 'it_15') || pick('footwear', 2);

  const l2Top = items.find(i => i.id === 'it_1') || pick('tops', 0);
  const l2Bot = items.find(i => i.id === 'it_11') || pick('bottoms', 1);
  const l2Shoe = items.find(i => i.id === 'it_17') || pick('footwear', 2);

  const l3Top = items.find(i => i.id === 'it_3') || pick('tops', 0);
  const l3Bot = items.find(i => i.id === 'it_10') || pick('bottoms', 1);
  const l3Shoe = items.find(i => i.id === 'it_16') || pick('footwear', 2);

  const mk = (id, styleLabel, occasionId, reason, top, bottom, footwear) => ({
    id,
    comboKey: [top?.id, bottom?.id, footwear?.id].filter(Boolean).sort().join('|'),
    styleIds: [styleLabel.toLowerCase().replace(' ', '_')],
    styleLabel,
    occasionId,
    score: 92,
    reasonText: reason,
    slots: { top, bottom, footwear },
    accessories: items.filter(i => i.kind === 'accessory').slice(0, 2),
    items: [top, bottom, footwear].filter(Boolean)
  });

  return [
    mk('prev_1', 'Goth', 'party', 'Charcoal graphic hoodie with black cargos and combat boots — pick an occasion & style above to generate custom looks.', l1Top, l1Bot, l1Shoe),
    mk('prev_2', 'Streetwear', 'college', 'Heavyweight boxy black tee paired with baggy washed denim and crisp sneakers.', l2Top, l2Bot, l2Shoe),
    mk('prev_3', 'Old money', 'date_night', 'Cream knit polo tucked into pleated navy trousers with espresso loafers.', l3Top, l3Bot, l3Shoe)
  ];
}

/* DRAWERS */

export function renderSearchDrawer(state, ui) {
  const activeItems = state.items.filter(i => !i.archivedFlag);
  const uniqueColors = [...new Set(activeItems.map(i => i.primaryColorName))].sort();
  const filtered = activeItems.filter(item => {
    if (ui.closetKind !== 'all' && item.kind !== ui.closetKind) return false;
    if (ui.closetSearch && !`${item.name} ${item.subType} ${item.primaryColorName}`.toLowerCase().includes(ui.closetSearch.toLowerCase())) return false;
    if (ui.closetColorFilter !== 'all' && item.primaryColorName !== ui.closetColorFilter) return false;
    if (ui.closetStyleFilter !== 'all' && !(item.styleTags || []).includes(ui.closetStyleFilter)) return false;
    if (ui.closetOnlyClean && item.laundryFlag) return false;
    return true;
  });

  return `
    <div class="sheet-top">
      <div>
        <div class="eyebrow-row"><span class="sq"></span> FULL INVENTORY · ${activeItems.length}</div>
        <h2 style="font-size:20px;font-weight:800;text-transform:uppercase;margin:4px 0 0;">WARDROBE</h2>
      </div>
      <button class="pill" style="padding:0 12px;height:32px;" data-action="close-sheet">CLOSE</button>
    </div>

    <div class="field-group">
      <input class="k-input" type="search" id="closet-search-input" placeholder="Search tee, silver, cargo..." value="${esc(ui.closetSearch)}" />
    </div>

    <div class="row-2 field-group">
      <select class="k-select" id="filter-color">
        <option value="all">COLOR: ALL</option>
        ${uniqueColors.map(c => `<option value="${esc(c)}" ${ui.closetColorFilter === c ? 'selected' : ''}>${esc(c.toUpperCase())}</option>`).join('')}
      </select>
      <select class="k-select" id="filter-style">
        <option value="all">STYLE: ALL</option>
        ${STYLES.map(s => `<option value="${s.id}" ${ui.closetStyleFilter === s.id ? 'selected' : ''}>${esc(s.name.toUpperCase())}</option>`).join('')}
      </select>
    </div>

    <div class="grid-2" style="margin-bottom:14px;">
      <button class="pill ${ui.closetKind === 'all' ? 'on' : ''}" data-action="set-drawer-kind" data-kind="all">ALL (${activeItems.length})</button>
      <button class="pill ${ui.closetOnlyClean ? 'on' : ''}" data-action="toggle-clean-only">CLEAN ONLY</button>
    </div>

    <div class="grid-2">
      ${filtered.map(item => `
        <div style="cursor:pointer;" data-action="open-item-detail" data-id="${item.id}">
          <div style="aspect-ratio:1/1.05;background:var(--sheet);display:grid;place-items:center;padding:12px;position:relative;margin-bottom:6px;">
            <img src="${item.cutoutUrl || item.imageUrl}" alt="${esc(item.name)}" style="width:82%;height:82%;object-fit:contain;" />
            ${item.laundryFlag ? `<span class="drop-laundry">LAUNDRY</span>` : ''}
          </div>
          <div style="font-size:12px;font-weight:800;text-transform:uppercase;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">${esc(item.name)}</div>
          <div style="font-size:11px;font-weight:700;color:var(--mid);text-transform:uppercase;">${esc(item.primaryColorName)} · ${item.wearCount || 0}×</div>
        </div>
      `).join('')}
    </div>
  `;
}

export function renderLooksDrawer(state) {
  const streak = computeWearStreak(state.wearLogs);
  const days = [];
  for (let i = 6; i >= 0; i--) {
    const d = new Date();
    d.setDate(d.getDate() - i);
    const iso = d.toISOString().slice(0, 10);
    const label = d.toLocaleDateString('en-US', { weekday: 'short' }).slice(0, 2).toUpperCase();
    const hasWear = state.wearLogs.some(w => w.date.slice(0, 10) === iso);
    days.push({ label, dayNum: d.getDate(), hasWear });
  }

  return `
    <div class="sheet-top">
      <div>
        <div class="eyebrow-row"><span class="sq"></span> SAVED & WORN LOGS</div>
        <h2 style="font-size:20px;font-weight:800;text-transform:uppercase;margin:4px 0 0;">LOOKBOOK (${state.savedOutfits.length})</h2>
      </div>
      <button class="pill" style="padding:0 12px;height:32px;" data-action="close-sheet">CLOSE</button>
    </div>

    <div class="row-2" style="margin-bottom:14px;">
      <div style="background:var(--sheet);padding:12px;">
        <div style="font-size:22px;font-weight:800;">${state.wearLogs.length}</div>
        <div style="font-size:11px;font-weight:700;color:var(--mid);">OUTFITS WORN</div>
      </div>
      <div style="background:var(--sheet);padding:12px;">
        <div style="font-size:22px;font-weight:800;">${streak}D</div>
        <div style="font-size:11px;font-weight:700;color:var(--mid);">WEAR STREAK</div>
      </div>
    </div>

    <div style="display:grid;grid-template-columns:repeat(7,1fr);gap:4px;margin-bottom:18px;">
      ${days.map(d => `
        <div style="padding:7px 2px;text-align:center;border:1px solid var(--pill-border);background:${d.hasWear ? 'var(--ink)' : 'transparent'};color:${d.hasWear ? 'var(--bg)' : 'var(--ink)'};font-size:10px;font-weight:700;">
          <div>${d.label}</div>
          <div>${d.dayNum}</div>
        </div>
      `).join('')}
    </div>

    ${state.savedOutfits.length ? state.savedOutfits.map(look => {
      const resolved = (look.itemRefs || []).map(ref => {
        const live = state.items.find(i => i.id === ref.id && !i.archivedFlag);
        return live ? { ...live, removed: false } : { ...ref, removed: true };
      });
      return `
        <div style="border:1px solid var(--pill-border);padding:12px;margin-bottom:12px;cursor:pointer;" data-action="open-outfit-detail" data-combo="${esc(look.comboKey)}">
          <div style="display:flex;justify-content:space-between;font-size:11px;font-weight:800;text-transform:uppercase;margin-bottom:8px;">
            <span>${esc(getOccasionName(look.occasionId))} · ${esc(look.styleLabel)}</span>
            <span style="color:var(--accent);">${look.score}% MATCH</span>
          </div>
          <div style="display:grid;grid-template-columns:repeat(3,1fr);gap:4px;margin-bottom:8px;">
            ${resolved.slice(0, 6).map(it => `
              <div style="aspect-ratio:1/1;background:var(--sheet);display:grid;place-items:center;padding:6px;">
                ${it.removed
                  ? `<span style="font-size:9px;font-weight:700;">REMOVED</span>`
                  : `<img src="${it.cutoutUrl || it.imageUrl}" alt="" style="width:82%;height:82%;object-fit:contain;" />`}
              </div>
            `).join('')}
          </div>
          <div style="font-size:12px;color:var(--mid);">${esc(look.reasonText)}</div>
        </div>
      `;
    }).join('') : `
      <div class="alert-box">No saved looks yet. Tap "I WORE THIS — SAVE LOOK" on any look in Runway.</div>
    `}
  `;
}

export function renderInspireDrawer(state, ui) {
  const style = STYLES.find(s => s.id === ui.inspireStyleId) || STYLES[0];
  const gaps = detectStyleGaps(state.items, [style.id], 'casual_hangout');
  const pinterestUrl = `https://www.pinterest.com/search/pins/?q=${encodeURIComponent(style.keywords)}`;

  return `
    <div class="sheet-top">
      <div>
        <div class="eyebrow-row"><span class="sq"></span> INSPIRE & GAPS</div>
        <h2 style="font-size:20px;font-weight:800;text-transform:uppercase;margin:4px 0 0;">STYLE LIBRARY</h2>
      </div>
      <button class="pill" style="padding:0 12px;height:32px;" data-action="close-sheet">CLOSE</button>
    </div>

    <div class="picker-grid" style="margin-bottom:14px;">
      ${STYLES.filter(s => s.mvp).map(s => `
        <button class="pill ${s.id === style.id ? 'on' : ''}" data-action="set-inspire-style" data-style="${s.id}">${esc(s.name)}</button>
      `).join('')}
    </div>

    <div style="background:var(--sheet);padding:14px;margin-bottom:14px;">
      <div style="font-size:11px;font-weight:800;text-transform:uppercase;color:var(--mid);margin-bottom:4px;">${esc(style.group)}</div>
      <div style="font-size:18px;font-weight:800;text-transform:uppercase;margin-bottom:6px;">${esc(style.fallbackInspiration.title)}</div>
      <div style="font-size:13px;margin-bottom:10px;">${esc(style.fallbackInspiration.caption)}</div>
      <div style="font-size:11px;font-weight:700;text-transform:uppercase;">SILHOUETTE: ${esc(style.silhouetteNotes)}</div>
    </div>

    <div class="eyebrow-row" style="margin-bottom:8px;"><span class="sq"></span> CLOSET GAPS FOR ${esc(style.name)}</div>
    ${gaps.length ? `
      <div class="alert-box">
        ${gaps.map(g => `<div style="margin-bottom:4px;">• ${esc(g)}</div>`).join('')}
      </div>
    ` : `<div class="alert-box">Your closet already covers all core slots for ${esc(style.name)}.</div>`}

    <div style="display:flex;flex-direction:column;gap:8px;">
      <a class="cbtn solid full" href="${pinterestUrl}" target="_blank" rel="noopener noreferrer" style="text-decoration:none;">
        <span>OPEN PINTEREST LOOKS</span>
        ${ARROW_R}
      </a>
      <button class="cbtn outline full" data-action="try-inspire-style" data-style="${style.id}">
        <span>TRY THIS STYLE IN RUNWAY</span>
        ${ARROW_R}
      </button>
    </div>
  `;
}

export function renderProfileDrawer(state, ui) {
  const active = state.items.filter(i => !i.archivedFlag);
  const byCat = {};
  for (const it of active) byCat[it.category] = (byCat[it.category] || 0) + 1;

  return `
    <div class="sheet-top">
      <div>
        <div class="eyebrow-row"><span class="sq"></span> PROFILE & STATS</div>
        <h2 style="font-size:20px;font-weight:800;text-transform:uppercase;margin:4px 0 0;">${esc(state.user.displayName)}</h2>
      </div>
      <button class="pill" style="padding:0 12px;height:32px;" data-action="close-sheet">CLOSE</button>
    </div>

    <div class="row-2" style="margin-bottom:14px;">
      <div style="background:var(--sheet);padding:12px;">
        <div style="font-size:22px;font-weight:800;">${active.length}</div>
        <div style="font-size:11px;font-weight:700;color:var(--mid);">TOTAL ITEMS</div>
      </div>
      <div style="background:var(--sheet);padding:12px;">
        <div style="font-size:22px;font-weight:800;">${active.filter(i => i.laundryFlag).length}</div>
        <div style="font-size:11px;font-weight:700;color:var(--mid);">IN LAUNDRY</div>
      </div>
    </div>

    <div class="eyebrow-row" style="margin-bottom:8px;"><span class="sq"></span> TASTE QUIZ (SEEDS SUGGESTIONS)</div>
    <div class="picker-grid" style="margin-bottom:10px;">
      ${STYLES.filter(s => s.mvp).slice(0, 6).map(s => `
        <button class="pill ${ui.quizDraft.favoriteStyles.includes(s.id) ? 'on' : ''}" data-action="quiz-toggle-style" data-style="${s.id}">
          ${esc(s.name)}
        </button>
      `).join('')}
    </div>
    <div class="picker-grid" style="grid-template-columns:repeat(4,1fr);margin-bottom:14px;">
      ${TASTE_QUIZ_OPTIONS.fits.map(f => `
        <button class="pill ${ui.quizDraft.fitPreference === f ? 'on' : ''}" data-action="quiz-set-fit" data-fit="${f}">${esc(f)}</button>
      `).join('')}
    </div>

    <div class="eyebrow-row" style="margin-bottom:8px;"><span class="sq"></span> CLOSET BREAKDOWN</div>
    <div style="border:1px solid var(--pill-border);padding:10px 12px;margin-bottom:16px;">
      ${Object.entries(byCat).map(([cat, count]) => `
        <div style="display:flex;justify-content:space-between;font-size:12px;font-weight:700;text-transform:uppercase;padding:3px 0;">
          <span>${esc(cat.replace('_', ' '))}</span>
          <span>${count}</span>
        </div>
      `).join('')}
    </div>

    <div style="display:flex;flex-direction:column;gap:8px;">
      <button class="cbtn solid full" data-action="save-onboarding">
        <span>SAVE TASTE PROFILE</span>
        ${ARROW_R}
      </button>
      <button class="pill" style="height:42px;" data-action="export-data">EXPORT WARDROBE (JSON)</button>
      <button class="pill" style="height:42px;" data-action="load-demo-closet">RESTORE 24-ITEM STARTER CLOSET</button>
      <button class="pill" style="height:42px;border-color:#B91C1C;color:#B91C1C;" data-action="clear-all-data">DELETE ALL DATA</button>
    </div>
  `;
}

export function renderAddItemSheet(draft) {
  const isAcc = draft.kind === 'accessory';
  const catList = isAcc ? ACCESSORY_TABS : CLOTHING_CATEGORIES;
  const activeCat = catList.find(c => c.id === draft.category) || catList[0];

  return `
    <div class="sheet-top">
      <div>
        <div class="eyebrow-row"><span class="sq"></span> UNDER 10S · <= 3 TAPS</div>
        <h2 style="font-size:20px;font-weight:800;text-transform:uppercase;margin:4px 0 0;">ADD TO CLOSET</h2>
      </div>
      <button class="pill" style="padding:0 12px;height:32px;" data-action="close-sheet">CLOSE</button>
    </div>

    <div style="text-align:center;background:var(--sheet);padding:14px;margin-bottom:14px;">
      ${draft.queueTotal > 1 ? `<div style="font-size:11px;font-weight:800;margin-bottom:6px;">PHOTO ${draft.queueIndex + 1} OF ${draft.queueTotal}</div>` : ''}
      <img src="${draft.cutoutUrl}" alt="Cutout preview" style="width:110px;height:110px;object-fit:contain;display:block;margin:0 auto 10px;" />
      <label class="cbtn outline full" style="cursor:pointer;">
        <span>UPLOAD PHOTO OR BULK (UP TO 20)</span>
        ${ARROW_R}
        <input type="file" id="item-photo-upload" accept="image/*" multiple style="display:none;" />
      </label>
    </div>

    <div class="row-2 field-group">
      <button class="pill ${!isAcc ? 'on' : ''}" data-action="draft-set-kind" data-kind="clothing">CLOTHING</button>
      <button class="pill ${isAcc ? 'on' : ''}" data-action="draft-set-kind" data-kind="accessory">ACCESSORY</button>
    </div>

    <div class="field-group">
      <span class="field-label">Item name</span>
      <input class="k-input" id="draft-name" type="text" value="${esc(draft.name)}" />
    </div>

    <div class="row-2 field-group">
      <div>
        <span class="field-label">Category</span>
        <select class="k-select" id="draft-category">
          ${catList.map(c => `<option value="${c.id}" ${c.id === activeCat.id ? 'selected' : ''}>${esc(c.label)}</option>`).join('')}
        </select>
      </div>
      <div>
        <span class="field-label">Sub-type</span>
        <select class="k-select" id="draft-subtype">
          ${(activeCat.subTypes || []).map(st => `<option value="${esc(st)}" ${st === draft.subType ? 'selected' : ''}>${esc(st)}</option>`).join('')}
        </select>
      </div>
    </div>

    <div class="row-2 field-group">
      <div>
        <span class="field-label">Color</span>
        <select class="k-select" id="draft-color">
          ${NAMED_COLORS.map(c => `<option value="${esc(c.name)}" ${c.name === draft.primaryColorName ? 'selected' : ''}>${esc(c.name)}</option>`).join('')}
        </select>
      </div>
      <div>
        <span class="field-label">Formality</span>
        <select class="k-select" id="draft-formality">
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
      <div class="picker-grid">
        ${STYLES.filter(s => s.mvp).slice(0, 6).map(s => `
          <button class="pill ${draft.styleTags.includes(s.id) ? 'on' : ''}" data-action="draft-toggle-style" data-style="${s.id}">
            ${esc(s.name)}
          </button>
        `).join('')}
      </div>
    </div>

    <button class="cbtn solid full" data-action="confirm-add-item">
      <span>${draft.queueTotal > 1 && draft.queueIndex < draft.queueTotal - 1 ? 'CONFIRM & NEXT PHOTO' : 'CONFIRM & SAVE'}</span>
      ${ARROW_R}
    </button>
  `;
}

export function renderItemDetailSheet(item) {
  return `
    <div class="sheet-top">
      <div>
        <div class="eyebrow-row"><span class="sq"></span> ${esc(item.kind)} · ${esc(item.subType)}</div>
        <h2 style="font-size:18px;font-weight:800;text-transform:uppercase;margin:4px 0 0;">${esc(item.name)}</h2>
      </div>
      <button class="pill" style="padding:0 12px;height:32px;" data-action="close-sheet">CLOSE</button>
    </div>

    <div style="background:var(--sheet);padding:18px;display:grid;place-items:center;margin-bottom:14px;">
      <img src="${item.cutoutUrl || item.imageUrl}" alt="${esc(item.name)}" style="width:130px;height:130px;object-fit:contain;" />
    </div>

    <div style="font-size:12px;font-weight:700;text-transform:uppercase;color:var(--mid);margin-bottom:12px;">
      ${esc(item.primaryColorName)} · ${esc(item.pattern)} · FORMALITY ${item.formality}/5 · WORN ${item.wearCount || 0}×
    </div>

    <div class="row-2" style="margin-bottom:14px;">
      <button class="pill ${item.favoriteFlag ? 'on' : ''}" data-action="toggle-item-fav" data-id="${item.id}">
        ${item.favoriteFlag ? 'FAVORITED ✓' : 'FAVORITE'}
      </button>
      <button class="pill ${item.laundryFlag ? 'on' : ''}" data-action="toggle-item-laundry" data-id="${item.id}">
        ${item.laundryFlag ? 'IN LAUNDRY' : 'CLEAN / READY'}
      </button>
    </div>

    <span class="field-label">Style affinity</span>
    <div class="picker-grid" style="margin-bottom:16px;">
      ${STYLES.filter(s => s.mvp).slice(0, 6).map(s => `
        <button class="pill ${(item.styleTags || []).includes(s.id) ? 'on' : ''}" data-action="item-toggle-style" data-id="${item.id}" data-style="${s.id}">
          ${esc(s.name)}
        </button>
      `).join('')}
    </div>

    <div class="row-2">
      <button class="pill" style="height:40px;" data-action="duplicate-item" data-id="${item.id}">DUPLICATE</button>
      <button class="pill" style="height:40px;border-color:#B91C1C;color:#B91C1C;" data-action="delete-item" data-id="${item.id}">DELETE</button>
    </div>
  `;
}

export function renderSlotSwapSheet(outfit, slotKey, alternatives, isLocked) {
  const current = outfit.slots?.[slotKey];
  return `
    <div class="sheet-top">
      <div>
        <div class="eyebrow-row"><span class="sq"></span> SWAP OR LOCK</div>
        <h2 style="font-size:20px;font-weight:800;text-transform:uppercase;margin:4px 0 0;">${esc(slotKey)} SLOT</h2>
      </div>
      <button class="pill" style="padding:0 12px;height:32px;" data-action="close-sheet">CLOSE</button>
    </div>

    ${current ? `
      <div style="display:flex;justify-content:space-between;align-items:center;background:var(--sheet);padding:10px 12px;margin-bottom:14px;">
        <div style="display:flex;align-items:center;gap:10px;">
          <img src="${current.cutoutUrl || current.imageUrl}" alt="" style="width:46px;height:46px;object-fit:contain;" />
          <div>
            <div style="font-size:13px;font-weight:800;text-transform:uppercase;">${esc(current.name)}</div>
            <div style="font-size:11px;font-weight:700;color:var(--mid);">${esc(current.primaryColorName)}</div>
          </div>
        </div>
        <button class="pill ${isLocked ? 'on' : ''}" style="padding:0 10px;" data-action="toggle-lock-slot" data-slot="${slotKey}" data-item-id="${current.id}">
          ${isLocked ? 'LOCKED' : 'LOCK'}
        </button>
      </div>
    ` : ''}

    <div class="eyebrow-row" style="margin-bottom:8px;"><span class="sq"></span> RANKED ALTERNATIVES</div>
    ${alternatives.length ? alternatives.map(alt => `
      <div style="display:flex;justify-content:space-between;align-items:center;border:1px solid var(--pill-border);padding:8px 10px;margin-bottom:8px;cursor:pointer;"
           data-action="apply-slot-swap" data-outfit-id="${outfit.id}" data-slot="${slotKey}" data-item-id="${alt.item.id}">
        <div style="display:flex;align-items:center;gap:10px;">
          <img src="${alt.item.cutoutUrl || alt.item.imageUrl}" alt="" style="width:44px;height:44px;object-fit:contain;background:var(--sheet);padding:4px;" />
          <div>
            <div style="font-size:12.5px;font-weight:800;text-transform:uppercase;">${esc(alt.item.name)}</div>
            <div style="font-size:11px;font-weight:700;color:var(--mid);">${esc(alt.item.primaryColorName)} · ${alt.rankScore}% FIT</div>
          </div>
        </div>
        <span class="pill on" style="padding:0 10px;height:28px;">SWAP</span>
      </div>
    `).join('') : `<p style="font-size:13px;color:var(--mid);">No other clean alternatives in this category.</p>`}
  `;
}

export function renderOutfitDetailSheet(outfit, isSaved) {
  const b = outfit.breakdown || {};
  const shareText = encodeURIComponent(`FashionDrobe Look (${outfit.styleLabel}): ${outfit.reasonText}`);
  const pinCreateUrl = `https://www.pinterest.com/pin/create/button/?description=${shareText}`;

  return `
    <div class="sheet-top">
      <div>
        <div class="eyebrow-row"><span class="sq"></span> ENGINE SCORE · ${outfit.score}%</div>
        <h2 style="font-size:20px;font-weight:800;text-transform:uppercase;margin:4px 0 0;">${esc(outfit.styleLabel)}</h2>
      </div>
      <button class="pill" style="padding:0 12px;height:32px;" data-action="close-sheet">CLOSE</button>
    </div>

    <p style="font-size:13px;color:var(--mid);margin:0 0 14px;">${esc(outfit.reasonText)}</p>

    ${b.styleMatch !== undefined ? `
      <div style="border:1px solid var(--pill-border);padding:12px;margin-bottom:14px;">
        <div class="grid-2" style="font-size:12px;font-weight:700;text-transform:uppercase;">
          <div>STYLE (35%): ${b.styleMatch}%</div>
          <div>CIELAB (25%): ${b.colorHarmony}%</div>
          <div>OCCASION (15%): ${b.occasionFit}%</div>
          <div>ACCESSORY (10%): ${b.accessoryFit}%</div>
          <div>FRESHNESS (10%): ${b.freshness}%</div>
          <div>TASTE (5%): ${b.personalTaste}%</div>
        </div>
      </div>
    ` : ''}

    <div style="display:flex;flex-direction:column;gap:8px;margin-bottom:16px;">
      ${(outfit.items || outfit.itemRefs || []).map(it => `
        <div style="display:flex;align-items:center;gap:10px;background:var(--sheet);padding:8px 10px;">
          <img src="${it.cutoutUrl || it.imageUrl || ''}" alt="" style="width:42px;height:42px;object-fit:contain;" />
          <div>
            <div style="font-size:12.5px;font-weight:800;text-transform:uppercase;">${esc(it.name)}</div>
            <div style="font-size:11px;font-weight:700;color:var(--mid);">${esc(it.primaryColorName || '')}</div>
          </div>
        </div>
      `).join('')}
    </div>

    <div style="display:flex;flex-direction:column;gap:8px;">
      <button class="cbtn solid full" data-action="wear-outfit" data-outfit-id="${outfit.id || ''}" data-combo="${esc(outfit.comboKey)}">
        <span>I WORE THIS TODAY</span>
        ${ARROW_R}
      </button>
      <div class="row-2">
        <button class="pill ${isSaved ? 'on' : ''}" style="height:40px;" data-action="save-outfit" data-outfit-id="${outfit.id || ''}" data-combo="${esc(outfit.comboKey)}">
          ${isSaved ? 'SAVED ✓' : 'SAVE LOOK'}
        </button>
        <a class="pill" href="${pinCreateUrl}" target="_blank" rel="noopener noreferrer" style="height:40px;text-decoration:none;">
          SAVE TO PINTEREST ↗
        </a>
      </div>
    </div>
  `;
}
