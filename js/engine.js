import { ACCESSORY_TABS, OCCASIONS, STYLES } from './data.js';
import { deltaE, evaluateColorHarmony } from './color.js';

const LOUD_PATTERNS = new Set(['striped', 'plaid', 'graphic', 'floral']);

function mergeStyles(styleIds) {
  const chosen = styleIds.map(id => STYLES.find(s => s.id === id)).filter(Boolean);
  const primary = chosen[0] || STYLES[0];
  if (chosen.length <= 1) {
    return {
      ids: [primary.id],
      label: primary.name,
      palette: primary.palette,
      paletteNames: primary.paletteNames,
      avoidColors: primary.avoidColors,
      metalTone: primary.accessoryRules.metalTone,
      allowMixed: primary.accessoryRules.allowMixed,
      signature: primary.accessoryRules.signature,
      formalityRange: primary.formalityRange,
      keyItemTypes: primary.keyItemTypes
    };
  }
  const secondary = chosen[1];
  return {
    ids: [primary.id, secondary.id],
    label: `${primary.name} × ${secondary.name}`,
    palette: [...new Set([...primary.palette, ...secondary.palette])],
    paletteNames: [...new Set([...primary.paletteNames, ...secondary.paletteNames])],
    avoidColors: primary.avoidColors.filter(c => secondary.avoidColors.includes(c)),
    metalTone: primary.accessoryRules.metalTone === secondary.accessoryRules.metalTone
      ? primary.accessoryRules.metalTone
      : 'mixed',
    allowMixed: primary.accessoryRules.allowMixed || secondary.accessoryRules.allowMixed || primary.accessoryRules.metalTone !== secondary.accessoryRules.metalTone,
    signature: [...new Set([...primary.accessoryRules.signature, ...secondary.accessoryRules.signature])],
    formalityRange: [
      Math.min(primary.formalityRange[0], secondary.formalityRange[0]),
      Math.max(primary.formalityRange[1], secondary.formalityRange[1])
    ],
    keyItemTypes: [...new Set([...primary.keyItemTypes, ...secondary.keyItemTypes])]
  };
}

function daysSince(isoDate) {
  if (!isoDate) return 999;
  const diff = Date.now() - new Date(isoDate).getTime();
  return Math.max(0, Math.floor(diff / (1000 * 60 * 60 * 24)));
}

function isFormalShoeToneMatch(belt, footwear) {
  if (!belt || !footwear) return true;
  if ((footwear.formality || 2) < 4) return true;
  return deltaE(belt.primaryColorHex || '#121215', footwear.primaryColorHex || '#121215') < 38;
}

export function detectStyleGaps(items, styleIds, occasionId) {
  const active = items.filter(i => !i.archivedFlag && !i.laundryFlag);
  const style = mergeStyles(styleIds);
  const gaps = [];

  const matchesStyle = (item) => item.styleTags?.some(t => style.ids.includes(t));
  const styledItems = active.filter(matchesStyle);

  const styledTops = styledItems.filter(i => i.category === 'tops');
  const styledBottoms = styledItems.filter(i => i.category === 'bottoms' || i.category === 'one_pieces' || i.category === 'ethnic');
  const styledShoes = styledItems.filter(i => i.category === 'footwear');
  const styledAccessories = styledItems.filter(i => i.kind === 'accessory');

  if (!styledTops.length) {
    gaps.push(`No ${style.label.toLowerCase()}-aligned tops ready (check laundry or add a ${style.keyItemTypes[0] || 'top'})`);
  }
  if (!styledBottoms.length) {
    gaps.push(`No ${style.label.toLowerCase()} bottoms available — add ${style.paletteNames[0]} trousers or denim`);
  }
  if (!styledShoes.length) {
    const shoeHint = style.ids.includes('goth') || style.ids.includes('emo')
      ? 'dark boots or sneakers'
      : style.ids.includes('old_money')
        ? 'leather loafers'
        : 'matching footwear';
    gaps.push(`No ${shoeHint} for this ${style.label.toLowerCase()} look`);
  }
  if (!styledAccessories.length) {
    const accHint = style.metalTone === 'gold' ? 'gold watch or sunglasses' : 'silver rings or chain';
    gaps.push(`No ${style.label.toLowerCase()} accessories (${accHint}) to finish the look`);
  }

  if (occasionId === 'event' && !active.some(i => (i.formality || 2) >= 4)) {
    gaps.push('No level 4–5 formal pieces for an Event occasion');
  }

  return gaps;
}

export function generateOutfits({
  items,
  occasionId,
  styleIds,
  seasonFilter = 'all',
  mood = '',
  mustIncludeId = null,
  accessoryLevel = 'balanced',
  lockedSlots = {},
  reactions = [],
  tasteProfile = {}
}) {
  const activeAll = items.filter(i => !i.archivedFlag);
  if (activeAll.length < 15) {
    return {
      needsMoreItems: true,
      currentCount: activeAll.length,
      neededCount: 15 - activeAll.length,
      outfits: [],
      gaps: [`Add ${15 - activeAll.length} more item${15 - activeAll.length === 1 ? '' : 's'} to reach the 15-item closet minimum.`]
    };
  }

  const occasion = OCCASIONS.find(o => o.id === occasionId) || OCCASIONS[0];
  const style = mergeStyles(styleIds);
  const [occMin, occMax] = occasion.formalityRange;

  // STEP 1: FILTER (drop laundry, wrong season, out-of-range formality with graceful relaxation)
  const cleanPool = activeAll.filter(i => {
    if (i.laundryFlag) return false;
    if (seasonFilter !== 'all' && i.season !== 'all-year' && i.season !== seasonFilter) return false;
    return true;
  });

  const mustItem = mustIncludeId ? cleanPool.find(i => i.id === mustIncludeId) : null;

  const inOccasion = (item, pad = 0) => {
    const f = item.formality || 2;
    return f >= occMin - pad && f <= occMax + pad;
  };

  const getPool = (cat, allowRelax = true) => {
    let list = cleanPool.filter(i => i.category === cat && inOccasion(i, 0));
    if (!list.length && allowRelax) {
      list = cleanPool.filter(i => i.category === cat && inOccasion(i, 1));
    }
    if (!list.length && allowRelax) {
      list = cleanPool.filter(i => i.category === cat);
    }
    return list;
  };

  const tops = getPool('tops');
  const baseLayers = getPool('base_layers');
  const bottoms = getPool('bottoms');
  const onePieces = getPool('one_pieces');
  const ethnicItems = getPool('ethnic');
  const footwear = getPool('footwear');
  const outerwear = getPool('outerwear');
  const accessories = cleanPool.filter(i => i.kind === 'accessory');

  // STEP 2: ASSEMBLE candidates
  const candidates = [];

  const lockedTop = lockedSlots.top ? cleanPool.find(i => i.id === lockedSlots.top) : (mustItem?.category === 'tops' ? mustItem : null);
  const lockedBottom = lockedSlots.bottom ? cleanPool.find(i => i.id === lockedSlots.bottom) : (mustItem?.category === 'bottoms' ? mustItem : null);
  const lockedShoes = lockedSlots.footwear ? cleanPool.find(i => i.id === lockedSlots.footwear) : (mustItem?.category === 'footwear' ? mustItem : null);
  const lockedOuter = lockedSlots.outerwear ? cleanPool.find(i => i.id === lockedSlots.outerwear) : (mustItem?.category === 'outerwear' ? mustItem : null);

  const topCandidates = lockedTop ? [lockedTop] : tops.slice(0, 8);
  const bottomCandidates = lockedBottom ? [lockedBottom] : bottoms.slice(0, 8);
  const shoeCandidates = lockedShoes ? [lockedShoes] : footwear.slice(0, 6);
  const outerCandidates = lockedOuter ? [lockedOuter] : [null, ...outerwear.slice(0, 4)];

  for (const top of topCandidates) {
    for (const bottom of bottomCandidates) {
      for (const shoes of shoeCandidates) {
        for (const outer of outerCandidates) {
          const base = (seasonFilter === 'winter' || style.ids.includes('emo')) && baseLayers.length
            ? baseLayers[0]
            : null;
          const core = [top, bottom, shoes];
          if (base) core.push(base);
          if (outer) core.push(outer);
          if (mustItem && !core.some(x => x.id === mustItem.id) && mustItem.kind === 'clothing' && mustItem.category !== 'one_pieces' && mustItem.category !== 'ethnic') {
            continue;
          }
          candidates.push({
            slots: { top, base, bottom, footwear: shoes, outerwear: outer },
            clothingItems: core
          });
        }
      }
    }
  }

  // Also include one-pieces / ethnic outfits when available
  const singlePieces = [...onePieces, ...ethnicItems];
  for (const piece of singlePieces) {
    if (lockedTop || lockedBottom) continue;
    if (mustItem && mustItem.kind === 'clothing' && (mustItem.category === 'tops' || mustItem.category === 'bottoms')) continue;
    for (const shoes of shoeCandidates) {
      candidates.push({
        slots: { onePiece: piece, footwear: shoes, outerwear: null },
        clothingItems: [piece, shoes]
      });
    }
  }

  // Select accessories per candidate respecting placement rules & accessoryLevel
  const targetAccCount = accessoryLevel === 'minimal' ? 1 : accessoryLevel === 'loaded' ? 4 : 2;

  const pickAccessories = (clothingItems, shoes) => {
    const selected = [];
    const counts = {};

    // Prioritize must-include accessory
    if (mustItem && mustItem.kind === 'accessory') {
      selected.push(mustItem);
      counts[mustItem.category] = 1;
    }

    const sortedAcc = [...accessories].sort((a, b) => {
      const aMatch = (a.styleTags || []).some(t => style.ids.includes(t)) ? 1 : 0;
      const bMatch = (b.styleTags || []).some(t => style.ids.includes(t)) ? 1 : 0;
      if (aMatch !== bMatch) return bMatch - aMatch;
      const aSig = style.signature.includes(a.category) ? 1 : 0;
      const bSig = style.signature.includes(b.category) ? 1 : 0;
      return bSig - aSig;
    });

    for (const acc of sortedAcc) {
      if (selected.length >= targetAccCount) break;
      if (selected.some(s => s.id === acc.id)) continue;

      const tabDef = ACCESSORY_TABS.find(t => t.id === acc.category);
      const maxForTab = tabDef ? tabDef.maxPerOutfit : 1;
      if ((counts[acc.category] || 0) >= maxForTab) continue;

      // Placement rule: socks visible only with low shoes
      if (acc.category === 'socks' && shoes?.height !== 'low') continue;

      // Placement rule: belt must match shoe tone for formal looks
      if (acc.category === 'belts' && !isFormalShoeToneMatch(acc, shoes)) continue;

      // Metal consistency check unless mixed allowed
      const accMetal = acc.metal || (acc.primaryColorName === 'gold' ? 'gold' : acc.primaryColorName === 'silver' ? 'silver' : null);
      if (!style.allowMixed && accMetal && style.metalTone !== 'mixed' && accMetal !== style.metalTone) {
        continue;
      }

      selected.push(acc);
      counts[acc.category] = (counts[acc.category] || 0) + 1;
    }
    return selected;
  };

  // Reaction & taste lookup maps
  const likedItemIds = new Set();
  const dislikedPairKeys = new Set();
  const wornPairKeys = new Set();

  for (const r of reactions) {
    if (r.type === 'like' || r.type === 'saved') {
      (r.itemIds || []).forEach(id => likedItemIds.add(id));
    } else if (r.type === 'dislike' && r.comboKey) {
      dislikedPairKeys.add(r.comboKey);
    } else if (r.type === 'worn' && r.comboKey) {
      wornPairKeys.add(r.comboKey);
    }
  }

  // STEP 3: SCORE (0..100) with exact weights from spec page 5
  const scored = candidates.map(cand => {
    const accs = pickAccessories(cand.clothingItems, cand.slots.footwear);
    const allItems = [...cand.clothingItems, ...accs];
    const comboKey = cand.clothingItems.map(i => i.id).sort().join('|');

    // 1. Style match (35%)
    const styleHits = cand.clothingItems.reduce((acc, item) => {
      const tags = item.styleTags || [];
      const exactMatches = style.ids.filter(id => tags.includes(id)).length;
      const hit = exactMatches > 0 ? Math.min(1, 0.75 + exactMatches * 0.25) : 0.15;
      return acc + hit;
    }, 0);
    const styleMatch = styleHits / cand.clothingItems.length;

    // 2. Color harmony (25%) + max 1 loud pattern
    let colorHarmony = evaluateColorHarmony(cand.clothingItems, style.palette, style.avoidColors);
    const loudCount = cand.clothingItems.filter(i => LOUD_PATTERNS.has(i.pattern)).length;
    if (loudCount > 1) colorHarmony = Math.max(0.15, colorHarmony - 0.3);

    // 3. Occasion fit (15%)
    const occHits = cand.clothingItems.reduce((acc, item) => {
      const f = item.formality || 2;
      if (f >= occMin && f <= occMax) return acc + 1;
      if (Math.abs(f - occMin) === 1 || Math.abs(f - occMax) === 1) return acc + 0.5;
      return acc + 0.15;
    }, 0);
    const occasionFit = occHits / cand.clothingItems.length;

    // 4. Accessory fit (10%)
    let accessoryFit = 0.75;
    if (accs.length > 0) {
      const metals = accs.map(a => a.metal).filter(Boolean);
      const uniqueMetals = new Set(metals);
      const metalConsistent = style.allowMixed || uniqueMetals.size <= 1;
      const accStyleHits = accs.filter(a => (a.styleTags || []).some(t => style.ids.includes(t))).length / accs.length;
      accessoryFit = (metalConsistent ? 0.55 : 0.2) + accStyleHits * 0.45;
    }

    // 5. Freshness (10%)
    const avgDays = cand.clothingItems.reduce((acc, it) => acc + Math.min(14, daysSince(it.lastWorn)), 0) / cand.clothingItems.length;
    let freshness = Math.min(1, avgDays / 10);
    if (wornPairKeys.has(comboKey)) freshness *= 0.25;
    if (dislikedPairKeys.has(comboKey)) freshness = 0;

    // 6. Personal taste (5%)
    const likeHits = allItems.filter(i => likedItemIds.has(i.id) || i.favoriteFlag).length;
    const fitBonus = tasteProfile?.fitPreference && cand.clothingItems.some(i => i.fit === tasteProfile.fitPreference) ? 0.25 : 0;
    const personalTaste = Math.min(1, 0.4 + likeHits * 0.2 + fitBonus);

    const rawScore =
      styleMatch * 35 +
      colorHarmony * 25 +
      occasionFit * 15 +
      accessoryFit * 10 +
      freshness * 10 +
      personalTaste * 5;

    const score = Math.round(Math.max(10, Math.min(99, rawScore)));

    // STEP 4: EXPLAIN (concise human-readable reason line)
    const colorSummary = [...new Set(cand.clothingItems.map(i => i.primaryColorName))].slice(0, 2).join(' & ');
    const anchorPiece = cand.slots.outerwear?.subType || cand.slots.top?.subType || cand.slots.onePiece?.subType || 'silhouette';
    const accSnippet = accs.length ? ` with ${accs[0].name.toLowerCase()}` : '';
    const moodNote = mood ? ` (${mood})` : '';
    const reasonText = `${capitalize(colorSummary)} ${anchorPiece.toLowerCase()}${accSnippet} — built for ${style.label.toLowerCase()} at ${occasion.name.toLowerCase()}${moodNote}.`;

    return {
      id: `out_${Math.random().toString(36).slice(2, 9)}`,
      comboKey,
      occasionId: occasion.id,
      styleIds: style.ids,
      styleLabel: style.label,
      score,
      breakdown: {
        styleMatch: Math.round(styleMatch * 100),
        colorHarmony: Math.round(colorHarmony * 100),
        occasionFit: Math.round(occasionFit * 100),
        accessoryFit: Math.round(accessoryFit * 100),
        freshness: Math.round(freshness * 100),
        personalTaste: Math.round(personalTaste * 100)
      },
      reasonText,
      slots: cand.slots,
      accessories: accs,
      items: allItems,
      createdAt: new Date().toISOString()
    };
  });

  scored.sort((a, b) => b.score - a.score);

  // Pick 3 to 5 diverse outfits (avoiding showing the same top+bottom combo twice)
  const results = [];
  const seenCore = new Set();
  for (const cand of scored) {
    const coreSig = cand.slots.onePiece
      ? cand.slots.onePiece.id
      : `${cand.slots.top?.id}_${cand.slots.bottom?.id}`;
    if (seenCore.has(coreSig)) continue;
    seenCore.add(coreSig);
    results.push(cand);
    if (results.length >= 5) break;
  }

  // Fallback if fewer than 3 distinct core pairs exist
  if (results.length < 3) {
    for (const cand of scored) {
      if (results.some(r => r.comboKey === cand.comboKey)) continue;
      results.push(cand);
      if (results.length >= 3) break;
    }
  }

  const gaps = detectStyleGaps(activeAll, styleIds, occasionId);
  const lowQuality = !results.length || results[0].score < 62;

  return {
    needsMoreItems: false,
    outfits: results,
    gaps: lowQuality || gaps.length ? gaps : [],
    lowQuality
  };
}

// Ranked swap alternatives for a single slot inside an outfit
export function getSwapAlternatives(outfit, slotKey, allItems) {
  const active = allItems.filter(i => !i.archivedFlag && !i.laundryFlag);
  const style = mergeStyles(outfit.styleIds);
  const targetCat = slotKey === 'top' ? 'tops'
    : slotKey === 'bottom' ? 'bottoms'
      : slotKey === 'footwear' ? 'footwear'
        : slotKey === 'outerwear' ? 'outerwear'
          : slotKey === 'onePiece' ? 'one_pieces'
            : null;

  const currentId = outfit.slots?.[slotKey]?.id;
  const pool = targetCat ? active.filter(i => i.category === targetCat && i.id !== currentId) : [];

  return pool
    .map(item => {
      const styleHit = (item.styleTags || []).some(t => style.ids.includes(t)) ? 1 : 0;
      const otherItems = outfit.items.filter(i => i.id !== currentId);
      const colorScore = evaluateColorHarmony([...otherItems, item], style.palette, style.avoidColors);
      return {
        item,
        rankScore: Math.round((styleHit * 0.55 + colorScore * 0.45) * 100)
      };
    })
    .sort((a, b) => b.rankScore - a.rankScore)
    .slice(0, 8);
}

function capitalize(str) {
  if (!str) return '';
  return str.charAt(0).toUpperCase() + str.slice(1);
}
