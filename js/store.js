import { createStarterCloset } from './data.js';

const STORAGE_KEY = 'fashiondrobe_state_v2';

export function getDefaultState() {
  return {
    theme: 'light',
    user: {
      id: 'user_1',
      email: 'ali@fashiondrobe.app',
      displayName: 'Ali',
      signedIn: true,
      onboardingCompleted: true,
      tasteProfile: {
        favoriteStyles: ['goth', 'old_money', 'streetwear'],
        usualColors: ['black', 'cream', 'navy'],
        fitPreference: 'oversized',
        genderExpression: 'fluid / no preference'
      },
      createdAt: new Date().toISOString()
    },
    items: createStarterCloset(),
    savedOutfits: [],
    reactions: [],
    wearLogs: [],
    milestonesUnlocked: ['items_5', 'items_15'],
    lastCreatedChoice: {
      occasionId: null,
      styleIds: []
    }
  };
}

export function loadState() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      const fresh = getDefaultState();
      saveState(fresh);
      return fresh;
    }
    const parsed = JSON.parse(raw);
    return { ...getDefaultState(), ...parsed };
  } catch {
    return getDefaultState();
  }
}

export function saveState(state) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch (e) {
    console.warn('Could not persist state to localStorage', e);
  }
}

export function computeWearStreak(wearLogs) {
  if (!wearLogs.length) return 0;
  const days = [...new Set(wearLogs.map(w => w.date.slice(0, 10)))].sort().reverse();
  let streak = 0;
  const today = new Date();
  for (let i = 0; i < days.length; i++) {
    const expected = new Date(today);
    expected.setDate(today.getDate() - i);
    const iso = expected.toISOString().slice(0, 10);
    if (days.includes(iso)) streak++;
    else break;
  }
  return streak;
}
