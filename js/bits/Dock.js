// ReactBits Floating Magnification Dock

export const DOCK_ITEMS = [
  {
    id: 'closet',
    label: 'Closet',
    icon: `<svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M3 7l9-4 9 4v13a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1V7z"/><path d="M12 3v18"/></svg>`
  },
  {
    id: 'create',
    label: 'Studio',
    isPrimary: true,
    icon: `<svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3l1.9 5.8L20 10.5l-5.2 3.8L16.5 20 12 16.6 7.5 20l1.7-5.7L4 10.5l6.1-1.7L12 3z"/></svg>`
  },
  {
    id: 'looks',
    label: 'Looks',
    icon: `<svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="3" width="8" height="10" rx="1"/><rect x="13" y="3" width="8" height="6" rx="1"/><rect x="13" y="11" width="8" height="10" rx="1"/><rect x="3" y="15" width="8" height="6" rx="1"/></svg>`
  },
  {
    id: 'inspire',
    label: 'Inspire',
    icon: `<svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="9"/><polygon points="10 14 12 8 14 14 12 16 10 14"/></svg>`
  },
  {
    id: 'profile',
    label: 'Profile',
    icon: `<svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="8" r="4"/><path d="M4 20c0-4 3.6-6 8-6s8 2 8 6"/></svg>`
  }
];

export function renderDock(activeTab) {
  return `
    <nav class="rb-dock" id="rb-dock" aria-label="Primary Navigation">
      ${DOCK_ITEMS.map((item) => `
        <button class="rb-dock-item ${activeTab === item.id ? 'is-active' : ''} ${item.isPrimary ? 'is-primary' : ''}"
                data-action="go-tab" data-tab="${item.id}" aria-label="${item.label}">
          <span class="rb-dock-icon">${item.icon}</span>
          <span class="rb-dock-label">${item.label}</span>
        </button>
      `).join('')}
    </nav>
  `;
}
