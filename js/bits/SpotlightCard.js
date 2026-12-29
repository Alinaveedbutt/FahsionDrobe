// ReactBits SpotlightCard + TiltedCard adapted for Unsloth Wardrobe Items

export function esc(str) {
  return String(str ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

export function renderSpotlightItemCard(item, idx = 0) {
  const delay = Math.min(idx * 24, 240);
  return `
    <article class="wb-item-card rb-spotlight rb-tilt rb-stagger-in ${item.laundryFlag ? 'is-laundry' : ''}"
             style="animation-delay:${delay}ms"
             data-action="open-item-detail" data-id="${item.id}">
      <div class="wb-item-stage">
        <img src="${item.cutoutUrl || item.imageUrl}" alt="${esc(item.name)}" loading="lazy" />
        <div class="wb-item-quick">
          <button class="wb-qbtn ${item.favoriteFlag ? 'is-on' : ''}"
                  data-action="quick-toggle-fav" data-id="${item.id}"
                  title="Toggle favorite" aria-label="Favorite ${esc(item.name)}">
            <svg width="13" height="13" viewBox="0 0 24 24" fill="${item.favoriteFlag ? 'currentColor' : 'none'}" stroke="currentColor" stroke-width="2"><polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"/></svg>
          </button>
          <button class="wb-qbtn ${item.laundryFlag ? 'is-warn' : ''}"
                  data-action="quick-toggle-laundry" data-id="${item.id}"
                  title="${item.laundryFlag ? 'Mark clean' : 'Move to laundry'}" aria-label="Toggle laundry for ${esc(item.name)}">
            <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M20.38 3.46L16 2a4 4 0 0 1-8 0L3.62 3.46a2 2 0 0 0-1.34 2.23l.58 3.47a1 1 0 0 0 .99.84H6v10c0 1.1.9 2 2 2h8a2 2 0 0 0 2-2V10h2.15a1 1 0 0 0 .99-.84l.58-3.47a2 2 0 0 0-1.34-2.23z"/></svg>
          </button>
        </div>
        ${item.laundryFlag ? `<span class="wb-status-tag warn">LAUNDRY</span>` : ''}
      </div>

      <div class="wb-item-body">
        <div class="wb-item-title">${esc(item.name)}</div>
        <div class="wb-item-meta">
          <span class="wb-color-chip">
            <span class="wb-swatch" style="background:${esc(item.primaryColorHex)}"></span>
            ${esc(item.primaryColorName)}
          </span>
          <span class="wb-mono-dim">F${item.formality || 2} · ${item.wearCount || 0}×</span>
        </div>
      </div>
    </article>
  `;
}
