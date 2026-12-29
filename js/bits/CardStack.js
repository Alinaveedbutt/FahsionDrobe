// ReactBits Stack + MotionSites Exploded Lookbook Deck for Outfit Studio
import { esc } from './SpotlightCard.js';

function getSlots(outfit) {
  const slots = [];
  if (outfit.slots.top) slots.push({ key: 'top', label: 'TOP', item: outfit.slots.top });
  if (outfit.slots.base) slots.push({ key: 'base', label: 'BASE', item: outfit.slots.base });
  if (outfit.slots.bottom) slots.push({ key: 'bottom', label: 'BOTTOM', item: outfit.slots.bottom });
  if (outfit.slots.onePiece) slots.push({ key: 'onePiece', label: 'ONE-PIECE', item: outfit.slots.onePiece });
  if (outfit.slots.outerwear) slots.push({ key: 'outerwear', label: 'OUTER', item: outfit.slots.outerwear });
  if (outfit.slots.footwear) slots.push({ key: 'footwear', label: 'SHOES', item: outfit.slots.footwear });
  for (const acc of outfit.accessories || []) {
    slots.push({ key: `acc_${acc.id}`, label: acc.category.toUpperCase(), item: acc });
  }
  return slots;
}

export function renderOutfitCardInner(outfit, idx, state, lockedSlots = {}) {
  const isSaved = state.savedOutfits.some(s => s.comboKey === outfit.comboKey);
  const isWornToday = state.wearLogs.some(
    w => w.comboKey === outfit.comboKey && w.date.slice(0, 10) === new Date().toISOString().slice(0, 10)
  );
  const slotEntries = getSlots(outfit);

  return `
    <div class="deck-head">
      <div>
        <span class="mono-tag">LOOK 0${idx + 1} // ${esc(outfit.styleLabel.toUpperCase())}</span>
        <div class="deck-hint">Click any piece to swap or lock · Drag card to react</div>
      </div>
      <span class="score-badge"><span data-decrypt="${outfit.score}%">${outfit.score}%</span> MATCH</span>
    </div>

    <div class="deck-collage">
      ${slotEntries.slice(0, 6).map(s => `
        <button class="deck-slot ${lockedSlots[s.key] === s.item.id ? 'is-locked' : ''}"
                data-action="open-slot-swap" data-outfit-id="${outfit.id}" data-slot-key="${s.key}">
          <img src="${s.item.cutoutUrl || s.item.imageUrl}" alt="${esc(s.item.name)}" />
          <span class="deck-slot-lbl">${esc(s.label)}</span>
        </button>
      `).join('')}
    </div>

    <div class="deck-reason">${esc(outfit.reasonText)}</div>

    <div class="deck-actions">
      <button class="wb-btn-act ${isSaved ? 'is-emerald' : ''}" data-action="save-outfit" data-outfit-id="${outfit.id}">
        ${isSaved ? 'Saved ✓' : 'Save'}
      </button>
      <button class="wb-btn-act is-danger" data-action="dislike-outfit" data-outfit-id="${outfit.id}">
        Skip
      </button>
      <button class="wb-btn-act ${isWornToday ? 'is-emerald' : ''}" data-action="wear-outfit" data-outfit-id="${outfit.id}">
        ${isWornToday ? 'Worn ✓' : 'I wore this'}
      </button>
      <button class="wb-btn-act" data-action="open-outfit-detail" data-outfit-id="${outfit.id}">
        Inspect
      </button>
    </div>
  `;
}

export function renderCardStack(outfits, activeIndex, state, lockedSlots = {}) {
  if (!outfits.length) {
    return `
      <div class="empty-panel">
        <div class="empty-title">No outfits left in this batch</div>
        <p class="empty-sub">Regenerate or adjust your occasion and style parameters.</p>
        <button class="wb-btn-primary rb-magnet" data-action="regenerate-outfits">Re-run Outfit Engine</button>
      </div>
    `;
  }

  const ordered = [];
  for (let offset = 0; offset < Math.min(4, outfits.length); offset++) {
    const idx = (activeIndex + offset) % outfits.length;
    ordered.push({ outfit: outfits[idx], origIdx: idx, pos: offset });
  }

  const top = ordered[0].outfit;
  const b = top.breakdown || {};

  return `
    <div class="stack-stage">
      <div class="stack-topbar">
        <span class="mono-tag">DECK // ${activeIndex + 1} OF ${outfits.length}</span>
        <div class="stack-nav-btns">
          <button class="wb-chip" data-action="deck-prev">← Prev</button>
          <button class="wb-chip" data-action="deck-next">Next →</button>
        </div>
      </div>

      <div class="rb-card-stack" id="rb-card-stack">
        ${ordered.slice().reverse().map(({ outfit, origIdx, pos }) => `
          <article class="rb-stack-card rb-spotlight" data-stack-pos="${pos}" data-outfit-id="${outfit.id}">
            <div class="rb-swipe-badge save">SAVE</div>
            <div class="rb-swipe-badge skip">SKIP</div>
            ${renderOutfitCardInner(outfit, origIdx, state, lockedSlots)}
          </article>
        `).join('')}
      </div>

      <div class="telemetry-strip">
        <div class="tel-cell">
          <span class="tel-lbl">STYLE (35%)</span>
          <span class="tel-val" data-decrypt="${b.styleMatch ?? 0}%">${b.styleMatch ?? 0}%</span>
        </div>
        <div class="tel-cell">
          <span class="tel-lbl">CIELAB COLOR (25%)</span>
          <span class="tel-val" data-decrypt="${b.colorHarmony ?? 0}%">${b.colorHarmony ?? 0}%</span>
        </div>
        <div class="tel-cell">
          <span class="tel-lbl">OCCASION (15%)</span>
          <span class="tel-val" data-decrypt="${b.occasionFit ?? 0}%">${b.occasionFit ?? 0}%</span>
        </div>
        <div class="tel-cell">
          <span class="tel-lbl">FRESHNESS (10%)</span>
          <span class="tel-val" data-decrypt="${b.freshness ?? 0}%">${b.freshness ?? 0}%</span>
        </div>
      </div>
    </div>
  `;
}
