// ReactBits-inspired modular motion & interaction primitives (zero-dependency ESM)

/**
 * SplitText: Clip-path masked staggered word reveal on mount/render.
 */
export function splitTextHtml(text, baseDelayMs = 25) {
  const words = String(text || '').split(' ');
  return `<span class="rb-split-wrap">${words
    .map((w, i) => `<span class="rb-split-mask"><span class="rb-split-word" style="animation-delay:${i * baseDelayMs}ms">${escapeHtml(w)}</span></span>`)
    .join(' ')}</span>`;
}

/**
 * DecryptedText: Rapidly scrambles and resolves monospace numeric/text telemetry.
 */
export function animateDecryptedElements(root = document) {
  const chars = '0123456789ABCDEF%#';
  root.querySelectorAll('[data-decrypt]').forEach((el) => {
    if (el.dataset.decryptedDone === '1') return;
    el.dataset.decryptedDone = '1';
    const target = el.dataset.decrypt;
    let frame = 0;
    const totalFrames = 14;
    const tick = () => {
      frame++;
      if (frame >= totalFrames) {
        el.textContent = target;
        return;
      }
      const settled = Math.floor((frame / totalFrames) * target.length);
      let out = '';
      for (let i = 0; i < target.length; i++) {
        if (i < settled || target[i] === ' ' || target[i] === '/' || target[i] === '%') {
          out += target[i];
        } else {
          out += chars[Math.floor(Math.random() * chars.length)];
        }
      }
      el.textContent = out;
      requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  });
}

/**
 * ClickSpark: Emits crisp emerald radial sparks from a click/action coordinate.
 */
export function emitClickSpark(x, y, color = '#14B789') {
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const count = 10;
  const container = document.createElement('div');
  container.className = 'rb-spark-burst';
  container.style.left = `${x}px`;
  container.style.top = `${y}px`;

  for (let i = 0; i < count; i++) {
    const angle = (Math.PI * 2 * i) / count;
    const dist = 22 + Math.random() * 18;
    const line = document.createElement('span');
    line.className = 'rb-spark-ray';
    line.style.background = color;
    line.style.setProperty('--tx', `${Math.cos(angle) * dist}px`);
    line.style.setProperty('--ty', `${Math.sin(angle) * dist}px`);
    line.style.setProperty('--rot', `${(angle * 180) / Math.PI}deg`);
    container.appendChild(line);
  }
  document.body.appendChild(container);
  setTimeout(() => container.remove(), 520);
}

/**
 * Binds pointer-driven SpotlightCard, TiltedCard, MagnetButton, and Dock magnification.
 * Uses event delegation & direct CSS variable writes for 60fps zero-re-render performance.
 */
export function initInteractiveBits() {
  if (window.__rbBitsBound) return;
  window.__rbBitsBound = true;

  // Spotlight & 3D Tilt on pointer move
  document.addEventListener('pointermove', (e) => {
    const spot = e.target.closest('.rb-spotlight');
    if (spot) {
      const rect = spot.getBoundingClientRect();
      spot.style.setProperty('--mx', `${e.clientX - rect.left}px`);
      spot.style.setProperty('--my', `${e.clientY - rect.top}px`);
    }

    const tilt = e.target.closest('.rb-tilt');
    if (tilt && !window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      const rect = tilt.getBoundingClientRect();
      const px = (e.clientX - rect.left) / rect.width - 0.5;
      const py = (e.clientY - rect.top) / rect.height - 0.5;
      tilt.style.transform = `perspective(700px) rotateX(${(-py * 6).toFixed(2)}deg) rotateY(${(px * 6).toFixed(2)}deg) translateY(-2px)`;
    }

    const mag = e.target.closest('.rb-magnet');
    if (mag && !mag.disabled) {
      const rect = mag.getBoundingClientRect();
      const dx = (e.clientX - (rect.left + rect.width / 2)) * 0.16;
      const dy = (e.clientY - (rect.top + rect.height / 2)) * 0.22;
      mag.style.transform = `translate3d(${dx.toFixed(1)}px, ${dy.toFixed(1)}px, 0)`;
    }

    // Floating Dock magnification physics
    const dock = e.target.closest('.rb-dock');
    if (dock) {
      const items = dock.querySelectorAll('.rb-dock-item');
      items.forEach((item) => {
        const r = item.getBoundingClientRect();
        const cx = r.left + r.width / 2;
        const dist = Math.abs(e.clientX - cx);
        const scale = Math.max(1, 1.32 - dist / 140);
        const lift = (scale - 1) * 18;
        item.style.transform = `translateY(${-lift.toFixed(1)}px) scale(${scale.toFixed(3)})`;
      });
    }
  });

  // Reset tilt / magnet / dock when pointer leaves
  document.addEventListener('pointerout', (e) => {
    const tilt = e.target.closest('.rb-tilt');
    if (tilt && (!e.relatedTarget || !tilt.contains(e.relatedTarget))) {
      tilt.style.transform = '';
    }
    const mag = e.target.closest('.rb-magnet');
    if (mag && (!e.relatedTarget || !mag.contains(e.relatedTarget))) {
      mag.style.transform = '';
    }
    const dock = e.target.closest('.rb-dock');
    if (dock && (!e.relatedTarget || !dock.contains(e.relatedTarget))) {
      dock.querySelectorAll('.rb-dock-item').forEach((item) => {
        item.style.transform = '';
      });
    }
  });
}

/**
 * Attaches drag/swipe gesture physics to the active top card in a CardStack.
 */
export function bindCardStackGestures(containerEl, onSwipeLeft, onSwipeRight) {
  const topCard = containerEl?.querySelector('.rb-stack-card[data-stack-pos="0"]');
  if (!topCard) return;

  let startX = 0;
  let startY = 0;
  let dx = 0;
  let dragging = false;

  const onDown = (e) => {
    if (e.target.closest('button, a, [data-action="open-slot-swap"]')) return;
    dragging = true;
    startX = e.clientX;
    startY = e.clientY;
    dx = 0;
    topCard.style.transition = 'none';
    topCard.setPointerCapture?.(e.pointerId);
  };

  const onMove = (e) => {
    if (!dragging) return;
    dx = e.clientX - startX;
    const dy = (e.clientY - startY) * 0.25;
    const rot = dx * 0.045;
    topCard.style.transform = `translate3d(${dx}px, ${dy}px, 0) rotate(${rot}deg)`;

    const saveBadge = topCard.querySelector('.rb-swipe-badge.save');
    const skipBadge = topCard.querySelector('.rb-swipe-badge.skip');
    if (saveBadge) saveBadge.style.opacity = Math.min(1, Math.max(0, (dx - 24) / 70));
    if (skipBadge) skipBadge.style.opacity = Math.min(1, Math.max(0, (-dx - 24) / 70));
  };

  const onUp = () => {
    if (!dragging) return;
    dragging = false;
    topCard.style.transition = 'transform 280ms cubic-bezier(0.22, 1.2, 0.36, 1), opacity 220ms ease';

    if (dx > 95) {
      topCard.style.transform = 'translate3d(420px, -24px, 0) rotate(14deg)';
      topCard.style.opacity = '0';
      setTimeout(() => onSwipeRight(topCard.dataset.outfitId), 190);
    } else if (dx < -95) {
      topCard.style.transform = 'translate3d(-420px, -24px, 0) rotate(-14deg)';
      topCard.style.opacity = '0';
      setTimeout(() => onSwipeLeft(topCard.dataset.outfitId), 190);
    } else {
      topCard.style.transform = '';
      topCard.querySelectorAll('.rb-swipe-badge').forEach((b) => { b.style.opacity = '0'; });
    }
  };

  topCard.addEventListener('pointerdown', onDown);
  topCard.addEventListener('pointermove', onMove);
  topCard.addEventListener('pointerup', onUp);
  topCard.addEventListener('pointercancel', onUp);
}

function escapeHtml(str) {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}
