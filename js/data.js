// FashionDrobe core domain schema, launch styles, occasions, and bespoke cutout graphics

export const CLOTHING_CATEGORIES = [
  {
    id: 'tops',
    label: 'Tops',
    subTypes: ['T-shirts', 'Button-downs', 'Polos', 'Tank tops', 'Hoodies', 'Sweaters', 'Crop tops', 'Blouses'],
    extraTags: [
      { key: 'sleeveLength', label: 'Sleeve length', options: ['sleeveless', 'short', 'long'] },
      { key: 'neckline', label: 'Neckline', options: ['crew', 'v-neck', 'collar', 'turtleneck', 'square'] },
      { key: 'fit', label: 'Fit', options: ['fitted', 'relaxed', 'oversized', 'cropped'] }
    ]
  },
  {
    id: 'base_layers',
    label: 'Base layers',
    subTypes: ['Undershirts', 'Thermals', 'Camisoles'],
    extraTags: [
      { key: 'sleeveLength', label: 'Sleeve length', options: ['sleeveless', 'short', 'long'] },
      { key: 'visibleLayer', label: 'Visibility', options: ['visible', 'hidden'] }
    ]
  },
  {
    id: 'bottoms',
    label: 'Bottoms',
    subTypes: ['Jeans', 'Trousers', 'Cargos', 'Shorts', 'Skirts', 'Leggings', 'Joggers'],
    extraTags: [
      { key: 'rise', label: 'Rise', options: ['low', 'mid', 'high'] },
      { key: 'fit', label: 'Fit', options: ['skinny', 'straight', 'baggy'] },
      { key: 'length', label: 'Length', options: ['mini', 'knee', 'full'] }
    ]
  },
  {
    id: 'outerwear',
    label: 'Outerwear',
    subTypes: ['Jackets', 'Blazers', 'Coats', 'Denim jackets', 'Cardigans'],
    extraTags: [
      { key: 'weight', label: 'Weight', options: ['light', 'heavy'] },
      { key: 'closure', label: 'Closure', options: ['zip', 'button', 'open'] }
    ]
  },
  {
    id: 'one_pieces',
    label: 'One-pieces',
    subTypes: ['Dresses', 'Jumpsuits', 'Co-ords'],
    extraTags: [
      { key: 'length', label: 'Length', options: ['mini', 'midi', 'maxi'] },
      { key: 'occasionLevel', label: 'Occasion level', options: ['casual', 'dressy', 'formal'] }
    ]
  },
  {
    id: 'footwear',
    label: 'Footwear',
    subTypes: ['Sneakers', 'Boots', 'Loafers', 'Heels', 'Sandals'],
    extraTags: [
      { key: 'height', label: 'Shaft height', options: ['low', 'mid', 'high'] },
      { key: 'formality', label: 'Shoe tone', options: ['casual', 'smart', 'formal'] }
    ]
  },
  {
    id: 'ethnic',
    label: 'Ethnic & occasion',
    subTypes: ['Shalwar kameez', 'Kurtas', 'Sherwanis', 'Formal suits'],
    extraTags: [
      { key: 'season', label: 'Season', options: ['summer', 'winter', 'all-year'] }
    ]
  }
];

export const ACCESSORY_TABS = [
  { id: 'glasses', label: 'Glasses', fullLabel: 'Glasses and sunglasses', maxPerOutfit: 1, tags: ['frameShape', 'frameColor', 'lensTint'], subTypes: ['Sunglasses', 'Optical frames', 'Y2K tinted'] },
  { id: 'rings', label: 'Rings', fullLabel: 'Rings', maxPerOutfit: 4, tags: ['metal', 'ringStyle'], subTypes: ['Chunky ring', 'Thin band', 'Stone ring', 'Signet ring'] },
  { id: 'necklaces', label: 'Necklaces', fullLabel: 'Necklaces and chains', maxPerOutfit: 3, tags: ['metal', 'chainLength', 'pendant'], subTypes: ['Choker', 'Silver chain', 'Pearl strand', 'Pendant necklace'] },
  { id: 'bracelets', label: 'Bracelets', fullLabel: 'Bracelets and bangles', maxPerOutfit: 3, tags: ['metal', 'width', 'material'], subTypes: ['Cuff', 'Chain bracelet', 'Beaded', 'Leather strap'] },
  { id: 'watches', label: 'Watches', fullLabel: 'Watches', maxPerOutfit: 1, tags: ['metal', 'strap', 'formality'], subTypes: ['Leather dress watch', 'Metal link watch', 'Digital watch'] },
  { id: 'earrings', label: 'Earrings', fullLabel: 'Earrings', maxPerOutfit: 2, tags: ['metal', 'earringType'], subTypes: ['Studs', 'Hoops', 'Drops'] },
  { id: 'belts', label: 'Belts', fullLabel: 'Belts', maxPerOutfit: 1, tags: ['buckle', 'width', 'primaryColorName'], subTypes: ['Leather belt', 'Studded belt', 'Chain belt'] },
  { id: 'hats', label: 'Hats', fullLabel: 'Hats and caps', maxPerOutfit: 1, tags: ['hatType', 'primaryColorName'], subTypes: ['Beanie', 'Cap', 'Bucket hat'] },
  { id: 'bags', label: 'Bags', fullLabel: 'Bags', maxPerOutfit: 1, tags: ['bagType', 'size'], subTypes: ['Tote', 'Backpack', 'Crossbody', 'Shoulder bag'] },
  { id: 'scarves', label: 'Scarves', fullLabel: 'Scarves and ties', maxPerOutfit: 1, tags: ['pattern', 'material'], subTypes: ['Silk scarf', 'Knit scarf', 'Necktie'] },
  { id: 'socks', label: 'Socks', fullLabel: 'Socks', maxPerOutfit: 1, tags: ['sockLength', 'pattern'], subTypes: ['Crew socks', 'Ankle socks', 'Fishnet socks'] },
  { id: 'others', label: 'Others', fullLabel: 'Others', maxPerOutfit: 2, tags: ['customLabel'], subTypes: ['Pin', 'Hair clip', 'Keychain'] }
];

export const OCCASIONS = [
  { id: 'college', name: 'College', desc: 'Effortless campus rotation', formalityRange: [1, 3] },
  { id: 'date_night', name: 'Date night', desc: 'Sharp, memorable silhouette', formalityRange: [3, 5] },
  { id: 'party', name: 'Party', desc: 'High contrast, statement pieces', formalityRange: [2, 4] },
  { id: 'work', name: 'Work', desc: 'Clean, composed, reliable', formalityRange: [3, 5] },
  { id: 'casual_hangout', name: 'Casual hangout', desc: 'Relaxed everyday ease', formalityRange: [1, 3] },
  { id: 'event', name: 'Event', desc: 'Weddings, dinners, formal invites', formalityRange: [4, 5] },
  { id: 'just_for_fun', name: 'Just for fun', desc: 'No limits, pure aesthetic play', formalityRange: [1, 5] }
];

export const STYLES = [
  {
    id: 'goth',
    name: 'Goth',
    group: 'Subculture',
    mvp: true,
    description: 'Monochrome shadows, heavy boots, silver hardware',
    palette: ['#121215', '#34363D', '#7A1C24', '#C5CAD3'],
    paletteNames: ['black', 'charcoal', 'deep red', 'silver'],
    avoidColors: ['baby pink', 'butter yellow', 'camel'],
    keyItemTypes: ['Boots', 'Band tee', 'Choker', 'Chunky ring', 'Leather jacket', 'Jackets'],
    silhouetteNotes: 'Layered dark proportions, combat boots, silver chains',
    accessoryRules: { metalTone: 'silver', allowMixed: false, signature: ['rings', 'necklaces', 'belts'] },
    formalityRange: [2, 4],
    seasonBias: 'all-year',
    keywords: 'goth street outfit black boots silver rings',
    fallbackInspiration: {
      title: 'Velvet Shadow & Silver Hardware',
      caption: 'Black ribbed knit or graphic tee layered under cropped jacket, baggy black denim, lug-sole boots, stacked silver rings.',
      missingTip: 'Chunky silver rings & black combat boots anchor this silhouette.'
    }
  },
  {
    id: 'emo',
    name: 'Emo',
    group: 'Subculture',
    mvp: true,
    description: 'Band graphics, slim dark denim, studded accents',
    palette: ['#121215', '#7A1C24', '#34363D', '#F4F3EE'],
    paletteNames: ['black', 'deep red', 'charcoal', 'white'],
    avoidColors: ['beige', 'camel', 'butter yellow'],
    keyItemTypes: ['Hoodies', 'T-shirts', 'Jeans', 'Sneakers', 'Belts', 'Bracelets'],
    silhouetteNotes: 'Slim or layered tee over thermal, canvas sneakers, studded belt',
    accessoryRules: { metalTone: 'silver', allowMixed: false, signature: ['bracelets', 'belts', 'necklaces'] },
    formalityRange: [1, 3],
    seasonBias: 'all-year',
    keywords: 'modern emo aesthetic outfit band tee dark jeans',
    fallbackInspiration: {
      title: '2000s Revival Layered Tee',
      caption: 'Graphic tee layered over striped long-sleeve base, dark jeans with studded belt and canvas low-tops.',
      missingTip: 'A long-sleeve base layer + studded belt immediately sells emo.'
    }
  },
  {
    id: 'old_money',
    name: 'Old money',
    group: 'Classic',
    mvp: true,
    description: 'Tailored neutrals, crisp collars, quiet gold',
    palette: ['#EDE6D6', '#1B2845', '#B98D5D', '#234B38'],
    paletteNames: ['cream', 'navy', 'camel', 'forest green'],
    avoidColors: ['baby pink', 'metallic'],
    keyItemTypes: ['Polos', 'Button-downs', 'Trousers', 'Loafers', 'Blazers', 'Watches'],
    silhouetteNotes: 'Tailored, relaxed drape, zero loud logos, matched belt & shoe leather',
    accessoryRules: { metalTone: 'gold', allowMixed: false, signature: ['watches', 'belts', 'glasses'] },
    formalityRange: [3, 5],
    seasonBias: 'all-year',
    keywords: 'old money outfit tailored trousers loafers knit polo',
    fallbackInspiration: {
      title: 'Riviera Tailoring',
      caption: 'Cream knit polo tucked into pleated navy trousers, brown leather loafers, slim gold dress watch.',
      missingTip: 'Loafers + a clean leather watch lift casual trousers to old money.'
    }
  },
  {
    id: 'y2k',
    name: 'Y2K',
    group: 'Trend',
    mvp: true,
    description: 'Low-rise denim, baby tees, tinted frames, metallics',
    palette: ['#F2B8C6', '#4C6E96', '#B7B9C2', '#F4F3EE'],
    paletteNames: ['baby pink', 'denim', 'metallic', 'white'],
    avoidColors: ['forest green', 'olive'],
    keyItemTypes: ['Crop tops', 'Jeans', 'Cargos', 'Sneakers', 'Glasses', 'Bags'],
    silhouetteNotes: 'Fitted micro-top paired with wide/low denim, shoulder bag, tinted glasses',
    accessoryRules: { metalTone: 'mixed', allowMixed: true, signature: ['glasses', 'bags', 'earrings'] },
    formalityRange: [1, 3],
    seasonBias: 'summer',
    keywords: 'y2k streetwear outfit baggy denim shoulder bag',
    fallbackInspiration: {
      title: '2003 Pop Off-Duty',
      caption: 'Fitted graphic baby tee, baggy washed denim, metallic shoulder bag and rimless tinted sunglasses.',
      missingTip: 'Tinted frames and a compact shoulder bag lock in the Y2K read.'
    }
  },
  {
    id: 'streetwear',
    name: 'Streetwear',
    group: 'Trend',
    mvp: true,
    description: 'Boxy hoodies, wide cargos, statement sneakers',
    palette: ['#121215', '#8A8D96', '#5B6640', '#F4F3EE'],
    paletteNames: ['black', 'grey', 'olive', 'white'],
    avoidColors: ['baby pink'],
    keyItemTypes: ['Hoodies', 'T-shirts', 'Cargos', 'Sneakers', 'Hats', 'Bags'],
    silhouetteNotes: 'Heavyweight boxy proportions, layered outerwear, clean sneakers',
    accessoryRules: { metalTone: 'mixed', allowMixed: true, signature: ['hats', 'bags', 'necklaces'] },
    formalityRange: [1, 3],
    seasonBias: 'all-year',
    keywords: 'minimal streetwear outfit boxy hoodie cargo pants sneakers',
    fallbackInspiration: {
      title: 'Boxy Proportions & Utility',
      caption: 'Heavyweight charcoal hoodie, olive wide cargos, retro sneakers and a structured cap.',
      missingTip: 'Wide-leg cargos or a boxy hoodie drive the silhouette.'
    }
  },
  {
    id: 'minimalist',
    name: 'Minimalist',
    group: 'Classic',
    mvp: true,
    description: 'Architectural monochrome, clean lines, zero clutter',
    palette: ['#121215', '#F4F3EE', '#8A8D96', '#D6C6AD'],
    paletteNames: ['black', 'white', 'grey', 'beige'],
    avoidColors: ['deep red', 'baby pink'],
    keyItemTypes: ['T-shirts', 'Trousers', 'Blazers', 'Sneakers', 'Loafers'],
    silhouetteNotes: 'Clean crisp lines, tonal stacking, minimal jewelry',
    accessoryRules: { metalTone: 'silver', allowMixed: false, signature: ['watches', 'glasses'] },
    formalityRange: [2, 5],
    seasonBias: 'all-year',
    keywords: 'minimalist monochrome capsule outfit clean trousers',
    fallbackInspiration: {
      title: 'Tonal Architecture',
      caption: 'Heavyweight white tee, relaxed charcoal wool trousers, crisp minimal leather sneakers.',
      missingTip: 'Keep colors within 2 neutrals and skip loud graphics.'
    }
  },
  {
    id: 'casual',
    name: 'Casual',
    group: 'Everyday',
    mvp: true,
    description: 'Reliable daily rotation that always feels put together',
    palette: ['#4C6E96', '#F4F3EE', '#121215', '#5B6640'],
    paletteNames: ['denim', 'white', 'black', 'olive'],
    avoidColors: [],
    keyItemTypes: ['T-shirts', 'Jeans', 'Sneakers', 'Denim jackets', 'Hoodies'],
    silhouetteNotes: 'Balanced everyday comfort, easy layers',
    accessoryRules: { metalTone: 'silver', allowMixed: true, signature: ['watches', 'bags'] },
    formalityRange: [1, 3],
    seasonBias: 'all-year',
    keywords: 'effortless casual daily outfit jeans white tee',
    fallbackInspiration: {
      title: 'Everyday Uniform',
      caption: 'Crisp white tee, straight-leg denim, light overshirt and everyday sneakers.',
      missingTip: 'Any clean tee + straight jeans + sneakers completes this.'
    }
  },
  {
    id: 'summer_vibes',
    name: 'Summer vibes',
    group: 'Everyday',
    mvp: true,
    description: 'Breathable linen, airy silhouettes, sunlit neutrals',
    palette: ['#EDE6D6', '#F4F3EE', '#9EC5E8', '#B98D5D'],
    paletteNames: ['cream', 'white', 'baby blue', 'camel'],
    avoidColors: ['black', 'charcoal'],
    keyItemTypes: ['Button-downs', 'Polos', 'Shorts', 'Dresses', 'Sandals', 'Glasses'],
    silhouetteNotes: 'Breezy linen & cotton, open collars, sunglasses',
    accessoryRules: { metalTone: 'gold', allowMixed: false, signature: ['glasses', 'bags', 'bracelets'] },
    formalityRange: [1, 4],
    seasonBias: 'summer',
    keywords: 'summer linen outfit airy shirt sandals sunglasses',
    fallbackInspiration: {
      title: 'Sunlit Linen Ease',
      caption: 'Relaxed cream button-down, tailored shorts or breezy trousers, leather sandals and tortoiseshell sunglasses.',
      missingTip: 'Light breathable colors and sandals keep summer looks fresh.'
    }
  },
  {
    id: 'smart_casual',
    name: 'Smart casual',
    group: 'Classic',
    mvp: true,
    description: 'Polished enough for meetings, relaxed enough for dinner',
    palette: ['#1B2845', '#D6C6AD', '#F4F3EE', '#5A3B28'],
    paletteNames: ['navy', 'beige', 'white', 'brown'],
    avoidColors: [],
    keyItemTypes: ['Button-downs', 'Blazers', 'Trousers', 'Loafers', 'Kurtas'],
    silhouetteNotes: 'Structured outer layer over clean knit or shirt, neat footwear',
    accessoryRules: { metalTone: 'gold', allowMixed: false, signature: ['watches', 'belts'] },
    formalityRange: [3, 5],
    seasonBias: 'all-year',
    keywords: 'smart casual menswear womenswear blazer trousers',
    fallbackInspiration: {
      title: 'Polished & Unforced',
      caption: 'Unstructured navy blazer over crisp tee, beige chinos, brown loafers.',
      missingTip: 'Add a blazer or button-down to bridge casual and formal.'
    }
  },
  {
    id: 'dark_academia',
    name: 'Dark academia',
    group: 'Trend',
    mvp: false,
    description: 'Layered knits, pleated trousers, library earth tones',
    palette: ['#5A3B28', '#34363D', '#EDE6D6', '#234B38'],
    paletteNames: ['brown', 'charcoal', 'cream', 'forest green'],
    avoidColors: ['baby pink', 'metallic'],
    keyItemTypes: ['Sweaters', 'Blazers', 'Trousers', 'Loafers', 'Coats', 'Glasses'],
    silhouetteNotes: 'Layered knit over collared shirt, pleated wool bottoms, leather watch',
    accessoryRules: { metalTone: 'gold', allowMixed: false, signature: ['watches', 'glasses', 'bags'] },
    formalityRange: [3, 5],
    seasonBias: 'winter',
    keywords: 'dark academia outfit brown blazer pleated trousers',
    fallbackInspiration: {
      title: 'Autumn Lecture Hall',
      caption: 'Cream shirt layered beneath charcoal sweater or brown blazer, tailored trousers and loafers.',
      missingTip: 'Warm browns, pleats, and structured outerwear anchor this look.'
    }
  }
];

export const TASTE_QUIZ_OPTIONS = {
  fits: ['fitted', 'relaxed', 'oversized', 'tailored'],
  expressions: ['fluid / no preference', 'menswear-leaning', 'womenswear-leaning', 'androgynous'],
  colorMoods: ['all black & monochrome', 'earth & cream neutrals', 'denim & crisp white', 'bold & pastel accents']
};

// Studio-lit flat-lay garment & accessory renderer (layered shadows, seams, hardware & fabric drape)
export function makeItemSvg(subType, hex = '#121215', secondaryHex = '#C5CAD3') {
  const s = (subType || '').toLowerCase();
  const isDark = ['#121215', '#1B2845', '#34363D', '#591625', '#5A3B28', '#234B38', '#7A1C24'].includes(hex);
  const seam = isDark ? 'rgba(255,255,255,0.16)' : 'rgba(0,0,0,0.14)';
  const outline = isDark ? 'rgba(255,255,255,0.22)' : 'rgba(0,0,0,0.2)';
  const hi = isDark ? 'rgba(255,255,255,0.09)' : 'rgba(255,255,255,0.55)';
  const sh = 'rgba(0,0,0,0.24)';

  const defs = `
    <defs>
      <linearGradient id="gBody" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0%" stop-color="${hex}" />
        <stop offset="60%" stop-color="${hex}" />
        <stop offset="100%" stop-color="#000" stop-opacity="0.28" />
      </linearGradient>
      <linearGradient id="gSheen" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stop-color="${hi}" />
        <stop offset="45%" stop-color="transparent" />
        <stop offset="100%" stop-color="${sh}" />
      </linearGradient>
      <linearGradient id="gMetal" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0%" stop-color="#FFFFFF" stop-opacity="0.85" />
        <stop offset="35%" stop-color="${hex}" />
        <stop offset="100%" stop-color="#000000" stop-opacity="0.45" />
      </linearGradient>
      <filter id="drop" x="-15%" y="-15%" width="130%" height="140%">
        <feDropShadow dx="0" dy="5" stdDeviation="4" flood-color="#000" flood-opacity="0.16" />
      </filter>
    </defs>
  `;

  let shape = '';

  if (s.includes('t-shirt') || s.includes('tee') || s.includes('undershirt')) {
    shape = `
      <g filter="url(#drop)">
        <path d="M48 22 C54 27 74 27 80 22 L96 27 L114 48 L100 60 L90 50 L90 107 C90 108 89 109 87 109 L41 109 C39 109 38 108 38 107 L38 50 L28 60 L14 48 L32 27 Z" fill="url(#gBody)" stroke="${outline}" stroke-width="1.3" stroke-linejoin="round"/>
        <path d="M48 22 C54 27 74 27 80 22 L96 27 L114 48 L100 60 L90 50 L90 107 L38 107 L38 50 L28 60 L14 48 L32 27 Z" fill="url(#gSheen)" opacity="0.55"/>
        <path d="M47 22 Q64 34 81 22" fill="none" stroke="${seam}" stroke-width="3.2" stroke-linecap="round"/>
        <path d="M49 23 Q64 32 79 23" fill="none" stroke="${outline}" stroke-width="1"/>
        <line x1="38" y1="103" x2="90" y2="103" stroke="${seam}" stroke-width="0.9" stroke-dasharray="2 2"/>
        <line x1="21" y1="53" x2="32" y2="42" stroke="${seam}" stroke-width="0.9" stroke-dasharray="2 2"/>
        <line x1="107" y1="53" x2="96" y2="42" stroke="${seam}" stroke-width="0.9" stroke-dasharray="2 2"/>
      </g>`;
  } else if (s.includes('button') || s.includes('polo') || s.includes('blouse') || s.includes('kurta') || s.includes('shalwar')) {
    shape = `
      <g filter="url(#drop)">
        <path d="M48 21 L64 26 L80 21 L96 27 L113 58 L98 64 L88 46 L88 108 L40 108 L40 46 L30 64 L15 58 L32 27 Z" fill="url(#gBody)" stroke="${outline}" stroke-width="1.3" stroke-linejoin="round"/>
        <path d="M48 21 L64 26 L80 21 L96 27 L113 58 L98 64 L88 46 L88 108 L40 108 L40 46 L30 64 L15 58 L32 27 Z" fill="url(#gSheen)" opacity="0.45"/>
        <path d="M48 21 L59 35 L64 27 L69 35 L80 21" fill="${hex}" stroke="${outline}" stroke-width="1.2" stroke-linejoin="round"/>
        <rect x="62.2" y="28" width="3.6" height="78" fill="${hi}" opacity="0.35"/>
        <circle cx="64" cy="40" r="1.2" fill="${seam}"/><circle cx="64" cy="54" r="1.2" fill="${seam}"/><circle cx="64" cy="68" r="1.2" fill="${seam}"/><circle cx="64" cy="82" r="1.2" fill="${seam}"/>
        <path d="M46 49 L56 49 L56 60 Q51 63 46 60 Z" fill="none" stroke="${seam}" stroke-width="1"/>
      </g>`;
  } else if (s.includes('hoodie') || s.includes('sweater') || s.includes('thermal')) {
    shape = `
      <g filter="url(#drop)">
        <path d="M46 18 Q64 9 82 18 L99 28 L113 70 L99 75 L88 48 L88 105 L40 105 L40 48 L29 75 L15 70 L29 28 Z" fill="url(#gBody)" stroke="${outline}" stroke-width="1.3" stroke-linejoin="round"/>
        <path d="M46 18 Q64 9 82 18 L99 28 L113 70 L99 75 L88 48 L88 105 L40 105 L40 48 L29 75 L15 70 L29 28 Z" fill="url(#gSheen)" opacity="0.5"/>
        <path d="M48 22 Q64 34 80 22" fill="none" stroke="${seam}" stroke-width="2.4"/>
        <path d="M47 72 L81 72 L84 95 L44 95 Z" fill="none" stroke="${seam}" stroke-width="1.1"/>
        <rect x="40" y="99" width="48" height="6" fill="${sh}" opacity="0.35"/>
      </g>`;
  } else if (s.includes('crop') || s.includes('tank') || s.includes('camisole')) {
    shape = `
      <g filter="url(#drop)">
        <path d="M43 24 L51 24 L54 40 Q64 46 74 40 L77 24 L85 24 L90 78 L38 78 Z" fill="url(#gBody)" stroke="${outline}" stroke-width="1.3" stroke-linejoin="round"/>
        <path d="M43 24 L51 24 L54 40 Q64 46 74 40 L77 24 L85 24 L90 78 L38 78 Z" fill="url(#gSheen)" opacity="0.5"/>
        <line x1="39" y1="73" x2="89" y2="73" stroke="${seam}" stroke-width="1" stroke-dasharray="2 2"/>
      </g>`;
  } else if (s.includes('jacket') || s.includes('blazer') || s.includes('coat') || s.includes('cardigan') || s.includes('sherwani')) {
    shape = `
      <g filter="url(#drop)">
        <path d="M45 20 L64 34 L83 20 L98 27 L112 72 L98 76 L88 47 L88 109 L65 109 L65 44 L63 44 L63 109 L40 109 L40 47 L30 76 L16 72 L30 27 Z" fill="url(#gBody)" stroke="${outline}" stroke-width="1.3" stroke-linejoin="round"/>
        <path d="M45 20 L64 34 L83 20 L98 27 L112 72 L98 76 L88 47 L88 109 L40 109 L40 47 L30 76 L16 72 L30 27 Z" fill="url(#gSheen)" opacity="0.45"/>
        <path d="M45 20 L57 46 L63 36 M83 20 L71 46 L65 36" fill="none" stroke="${seam}" stroke-width="1.5"/>
        <line x1="45" y1="78" x2="57" y2="78" stroke="${seam}" stroke-width="1.3"/>
        <line x1="71" y1="78" x2="83" y2="78" stroke="${seam}" stroke-width="1.3"/>
        <circle cx="68" cy="60" r="1.6" fill="${seam}"/><circle cx="68" cy="74" r="1.6" fill="${seam}"/>
      </g>`;
  } else if (s.includes('jean') || s.includes('trouser') || s.includes('cargo') || s.includes('jogger') || s.includes('legging')) {
    const isCargo = s.includes('cargo');
    shape = `
      <g filter="url(#drop)">
        <path d="M40 19 L88 19 L95 111 L71 111 L64 56 L57 111 L33 111 Z" fill="url(#gBody)" stroke="${outline}" stroke-width="1.3" stroke-linejoin="round"/>
        <path d="M40 19 L88 19 L95 111 L71 111 L64 56 L57 111 L33 111 Z" fill="url(#gSheen)" opacity="0.45"/>
        <line x1="40" y1="26" x2="88" y2="26" stroke="${seam}" stroke-width="1.2"/>
        <path d="M64 26 L64 46 Q64 50 61 52" fill="none" stroke="${seam}" stroke-width="1.1"/>
        <path d="M40 31 Q47 37 49 26 M88 31 Q81 37 79 26" fill="none" stroke="${seam}" stroke-width="1"/>
        ${isCargo ? `<rect x="35" y="60" width="12" height="16" rx="1" fill="none" stroke="${seam}" stroke-width="1.1"/><rect x="81" y="60" width="12" height="16" rx="1" fill="none" stroke="${seam}" stroke-width="1.1"/>` : ''}
      </g>`;
  } else if (s.includes('short')) {
    shape = `
      <g filter="url(#drop)">
        <path d="M38 24 L90 24 L96 76 L69 76 L64 54 L59 76 L32 76 Z" fill="url(#gBody)" stroke="${outline}" stroke-width="1.3" stroke-linejoin="round"/>
        <line x1="38" y1="31" x2="90" y2="31" stroke="${seam}" stroke-width="1.2"/>
        <line x1="64" y1="31" x2="64" y2="49" stroke="${seam}" stroke-width="1.1"/>
      </g>`;
  } else if (s.includes('skirt')) {
    shape = `
      <g filter="url(#drop)">
        <path d="M44 24 L84 24 L99 94 L29 94 Z" fill="url(#gBody)" stroke="${outline}" stroke-width="1.3" stroke-linejoin="round"/>
        <line x1="44" y1="31" x2="84" y2="31" stroke="${seam}" stroke-width="1.2"/>
      </g>`;
  } else if (s.includes('dress') || s.includes('jumpsuit') || s.includes('co-ord') || s.includes('suit')) {
    shape = `
      <g filter="url(#drop)">
        <path d="M44 18 L54 18 L64 31 L74 18 L84 18 L89 48 L101 109 L27 109 L39 48 Z" fill="url(#gBody)" stroke="${outline}" stroke-width="1.3" stroke-linejoin="round"/>
        <line x1="40" y1="48" x2="88" y2="48" stroke="${seam}" stroke-width="1"/>
      </g>`;
  } else if (s.includes('boot')) {
    shape = `
      <g filter="url(#drop)">
        <path d="M40 24 L69 24 L69 68 L98 80 Q105 83 104 94 L36 94 Z" fill="url(#gBody)" stroke="${outline}" stroke-width="1.3" stroke-linejoin="round"/>
        <path d="M35 93 L105 93 L105 103 L35 103 Z" fill="#18181B" stroke="${outline}" stroke-width="1.1"/>
        <path d="M38 103 L43 103 M48 103 L53 103 M58 103 L63 103 M74 103 L79 103 M84 103 L89 103 M94 103 L99 103" stroke="#09090B" stroke-width="3"/>
        <line x1="65" y1="34" x2="72" y2="34" stroke="${seam}" stroke-width="1.4"/><line x1="65" y1="44" x2="72" y2="44" stroke="${seam}" stroke-width="1.4"/><line x1="65" y1="54" x2="72" y2="54" stroke="${seam}" stroke-width="1.4"/>
      </g>`;
  } else if (s.includes('sneaker') || s.includes('loafer') || s.includes('sandal') || s.includes('heel')) {
    const isLoafer = s.includes('loafer');
    shape = `
      <g filter="url(#drop)">
        <path d="M24 68 L48 45 L68 57 L99 68 Q108 72 106 84 L23 84 Z" fill="url(#gBody)" stroke="${outline}" stroke-width="1.3" stroke-linejoin="round"/>
        <path d="M22 83 L107 83 L106 93 L22 93 Z" fill="${isLoafer ? '#271E18' : '#EDEBE6'}" stroke="${outline}" stroke-width="1"/>
        ${isLoafer
          ? `<path d="M58 59 Q72 64 82 62" fill="none" stroke="${seam}" stroke-width="2.2"/>`
          : `<line x1="56" y1="52" x2="64" y2="56" stroke="${seam}" stroke-width="1.5"/><line x1="62" y1="56" x2="70" y2="60" stroke="${seam}" stroke-width="1.5"/><line x1="68" y1="60" x2="76" y2="64" stroke="${seam}" stroke-width="1.5"/>`}
      </g>`;
  } else if (s.includes('glass') || s.includes('sunglass') || s.includes('frame')) {
    shape = `
      <g filter="url(#drop)">
        <rect x="16" y="47" width="41" height="26" rx="7" fill="${hex}" fill-opacity="0.72" stroke="${secondaryHex}" stroke-width="2.2"/>
        <rect x="71" y="47" width="41" height="26" rx="7" fill="${hex}" fill-opacity="0.72" stroke="${secondaryHex}" stroke-width="2.2"/>
        <path d="M57 55 Q64 50 71 55" fill="none" stroke="${secondaryHex}" stroke-width="2.4"/>
        <line x1="22" y1="54" x2="34" y2="66" stroke="#fff" stroke-opacity="0.35" stroke-width="2"/>
        <line x1="77" y1="54" x2="89" y2="66" stroke="#fff" stroke-opacity="0.35" stroke-width="2"/>
      </g>`;
  } else if (s.includes('ring')) {
    shape = `
      <g filter="url(#drop)">
        <circle cx="64" cy="66" r="26" fill="none" stroke="url(#gMetal)" stroke-width="12"/>
        <rect x="53" y="31" width="22" height="14" rx="4" fill="url(#gMetal)" stroke="${outline}" stroke-width="1"/>
      </g>`;
  } else if (s.includes('necklace') || s.includes('chain') || s.includes('choker') || s.includes('pearl')) {
    shape = `
      <g filter="url(#drop)">
        <path d="M30 32 Q64 98 98 32" fill="none" stroke="url(#gMetal)" stroke-width="4.5" stroke-linecap="round"/>
        <path d="M36 35 Q64 88 92 35" fill="none" stroke="url(#gMetal)" stroke-width="2.5" stroke-linecap="round" opacity="0.8"/>
        <circle cx="64" cy="69" r="6" fill="url(#gMetal)" stroke="${outline}" stroke-width="1"/>
      </g>`;
  } else if (s.includes('watch')) {
    shape = `
      <g filter="url(#drop)">
        <rect x="52" y="16" width="24" height="96" rx="4" fill="#3B291E" stroke="${outline}" stroke-width="1.2"/>
        <circle cx="64" cy="64" r="21" fill="url(#gMetal)" stroke="${outline}" stroke-width="1.2"/>
        <circle cx="64" cy="64" r="16" fill="#FAF8F2"/>
        <path d="M64 52 L64 64 L73 68" fill="none" stroke="#18181B" stroke-width="1.8" stroke-linecap="round"/>
      </g>`;
  } else if (s.includes('belt')) {
    shape = `
      <g filter="url(#drop)">
        <rect x="16" y="53" width="96" height="21" rx="3" fill="url(#gBody)" stroke="${outline}" stroke-width="1.2"/>
        <rect x="50" y="47" width="26" height="33" rx="3" fill="none" stroke="url(#gMetal)" stroke-width="3.6"/>
        <circle cx="88" cy="63.5" r="1.6" fill="${seam}"/><circle cx="96" cy="63.5" r="1.6" fill="${seam}"/><circle cx="104" cy="63.5" r="1.6" fill="${seam}"/>
      </g>`;
  } else if (s.includes('bag') || s.includes('tote') || s.includes('backpack') || s.includes('crossbody')) {
    shape = `
      <g filter="url(#drop)">
        <path d="M46 42 C46 21, 82 21, 82 42" fill="none" stroke="${outline}" stroke-width="3.5"/>
        <rect x="29" y="42" width="70" height="63" rx="6" fill="url(#gBody)" stroke="${outline}" stroke-width="1.3"/>
        <line x1="29" y1="62" x2="99" y2="62" stroke="${seam}" stroke-width="1.1"/>
      </g>`;
  } else if (s.includes('beanie') || s.includes('cap') || s.includes('hat') || s.includes('bucket')) {
    shape = `
      <g filter="url(#drop)">
        <path d="M27 74 C27 34, 101 34, 101 74 Z" fill="url(#gBody)" stroke="${outline}" stroke-width="1.3"/>
        <rect x="23" y="72" width="82" height="14" rx="5" fill="url(#gBody)" stroke="${outline}" stroke-width="1.2"/>
      </g>`;
  } else {
    shape = `<circle cx="64" cy="64" r="28" fill="url(#gMetal)" stroke="${outline}" stroke-width="1.5"/>`;
  }

  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 128 128">${defs}${shape}</svg>`;
  return `data:image/svg+xml;utf8,${encodeURIComponent(svg)}`;
}

// Pre-built starter closet (22 items) so users can test immediately or clear & build from scratch
export function createStarterCloset() {
  const mk = (id, name, kind, category, subType, colorName, hex, pattern, material, season, formality, styleTags, extra = {}, wearCount = 0) => {
    const img = makeItemSvg(subType, hex, colorName === 'black' ? '#C5CAD3' : '#121215');
    return {
      id,
      userId: 'user_1',
      name,
      kind,
      category,
      subType,
      imageUrl: img,
      cutoutUrl: img,
      primaryColorName: colorName,
      primaryColorHex: hex,
      secondaryColorName: '',
      pattern,
      material,
      season,
      formality,
      styleTags,
      laundryFlag: false,
      favoriteFlag: false,
      archivedFlag: false,
      wearCount,
      lastWorn: null,
      brand: '',
      notes: '',
      ...extra
    };
  };

  return [
    // TOPS
    mk('it_1', 'Heavyweight Boxy Black Tee', 'clothing', 'tops', 'T-shirts', 'black', '#121215', 'solid', 'cotton', 'all-year', 2, ['goth', 'emo', 'streetwear', 'minimalist', 'casual'], { sleeveLength: 'short', neckline: 'crew', fit: 'oversized' }, 4),
    mk('it_2', 'Crisp White Crew Tee', 'clothing', 'tops', 'T-shirts', 'white', '#F4F3EE', 'solid', 'cotton', 'all-year', 2, ['minimalist', 'casual', 'streetwear', 'y2k', 'smart_casual'], { sleeveLength: 'short', neckline: 'crew', fit: 'relaxed' }, 6),
    mk('it_3', 'Cream Knit Polo', 'clothing', 'tops', 'Polos', 'cream', '#EDE6D6', 'solid', 'knit', 'all-year', 3, ['old_money', 'smart_casual', 'summer_vibes', 'minimalist'], { sleeveLength: 'short', neckline: 'collar', fit: 'fitted' }, 2),
    mk('it_4', 'Sky Oxford Button-Down', 'clothing', 'tops', 'Button-downs', 'baby blue', '#9EC5E8', 'solid', 'cotton', 'all-year', 4, ['old_money', 'smart_casual', 'summer_vibes', 'casual'], { sleeveLength: 'long', neckline: 'collar', fit: 'relaxed' }, 1),
    mk('it_5', 'Charcoal Graphic Hoodie', 'clothing', 'tops', 'Hoodies', 'charcoal', '#34363D', 'graphic', 'fleece', 'winter', 1, ['streetwear', 'emo', 'goth', 'casual'], { sleeveLength: 'long', neckline: 'crew', fit: 'oversized' }, 5),
    mk('it_6', 'Baby Pink Ribbed Crop Top', 'clothing', 'tops', 'Crop tops', 'baby pink', '#F2B8C6', 'solid', 'ribbed cotton', 'summer', 2, ['y2k', 'summer_vibes'], { sleeveLength: 'short', neckline: 'square', fit: 'cropped' }, 1),
    mk('it_7', 'Deep Red Knit Sweater', 'clothing', 'tops', 'Sweaters', 'deep red', '#7A1C24', 'solid', 'wool', 'winter', 3, ['goth', 'emo', 'dark_academia'], { sleeveLength: 'long', neckline: 'crew', fit: 'relaxed' }, 0),

    // BASE LAYER
    mk('it_8', 'Striped Long-Sleeve Thermal', 'clothing', 'base_layers', 'Thermals', 'charcoal', '#34363D', 'striped', 'cotton', 'winter', 1, ['emo', 'goth', 'streetwear'], { sleeveLength: 'long', visibleLayer: 'visible' }, 2),

    // BOTTOMS
    mk('it_9', 'Baggy Black Cargo Jeans', 'clothing', 'bottoms', 'Cargos', 'black', '#121215', 'solid', 'denim', 'all-year', 2, ['goth', 'streetwear', 'emo', 'y2k'], { rise: 'mid', fit: 'baggy', length: 'full' }, 7),
    mk('it_10', 'Pleated Navy Tailored Trousers', 'clothing', 'bottoms', 'Trousers', 'navy', '#1B2845', 'solid', 'wool blend', 'all-year', 4, ['old_money', 'smart_casual', 'minimalist', 'dark_academia'], { rise: 'high', fit: 'straight', length: 'full' }, 3),
    mk('it_11', 'Washed Baggy Blue Denim', 'clothing', 'bottoms', 'Jeans', 'denim', '#4C6E96', 'solid', 'denim', 'all-year', 2, ['y2k', 'casual', 'streetwear'], { rise: 'low', fit: 'baggy', length: 'full' }, 5),
    mk('it_12', 'Beige Pleated Chino Shorts', 'clothing', 'bottoms', 'Shorts', 'beige', '#D6C6AD', 'solid', 'linen blend', 'summer', 2, ['summer_vibes', 'old_money', 'casual'], { rise: 'mid', fit: 'straight', length: 'knee' }, 1),

    // OUTERWEAR
    mk('it_13', 'Matte Black Leather Jacket', 'clothing', 'outerwear', 'Jackets', 'black', '#121215', 'solid', 'leather', 'all-year', 3, ['goth', 'emo', 'streetwear', 'minimalist'], { weight: 'heavy', closure: 'zip' }, 4),
    mk('it_14', 'Unstructured Camel Blazer', 'clothing', 'outerwear', 'Blazers', 'camel', '#B98D5D', 'solid', 'linen wool', 'all-year', 4, ['old_money', 'smart_casual', 'dark_academia'], { weight: 'light', closure: 'button' }, 1),

    // FOOTWEAR
    mk('it_15', 'Chunky Black Combat Boots', 'clothing', 'footwear', 'Boots', 'black', '#121215', 'solid', 'leather', 'all-year', 3, ['goth', 'emo', 'dark_academia'], { height: 'mid', formality: 'smart' }, 6),
    mk('it_16', 'Espresso Leather Loafers', 'clothing', 'footwear', 'Loafers', 'brown', '#5A3B28', 'solid', 'leather', 'all-year', 4, ['old_money', 'smart_casual', 'dark_academia', 'minimalist'], { height: 'low', formality: 'formal' }, 3),
    mk('it_17', 'Clean White Leather Sneakers', 'clothing', 'footwear', 'Sneakers', 'white', '#F4F3EE', 'solid', 'leather', 'all-year', 2, ['minimalist', 'casual', 'streetwear', 'y2k', 'summer_vibes'], { height: 'low', formality: 'casual' }, 8),

    // ETHNIC
    mk('it_18', 'Ivory Cotton Kurta', 'clothing', 'ethnic', 'Kurtas', 'cream', '#EDE6D6', 'solid', 'cotton', 'all-year', 4, ['smart_casual', 'old_money', 'summer_vibes'], { season: 'all-year' }, 2),

    // ACCESSORIES
    mk('it_19', 'Chunky Silver Signet Rings', 'accessory', 'rings', 'Chunky ring', 'silver', '#C5CAD3', 'solid', 'silver', 'all-year', 2, ['goth', 'emo', 'streetwear', 'y2k'], { metal: 'silver', ringStyle: 'chunky' }, 5),
    mk('it_20', 'Layered Silver Curb Chain', 'accessory', 'necklaces', 'Silver chain', 'silver', '#C5CAD3', 'solid', 'silver', 'all-year', 2, ['goth', 'emo', 'streetwear', 'y2k'], { metal: 'silver', chainLength: 'mid', pendant: false }, 4),
    mk('it_21', 'Thin Gold Leather Watch', 'accessory', 'watches', 'Leather dress watch', 'gold', '#D4AF37', 'solid', 'leather & gold', 'all-year', 4, ['old_money', 'smart_casual', 'dark_academia', 'minimalist'], { metal: 'gold', strap: 'brown leather', formality: 4 }, 3),
    mk('it_22', 'Y2K Tinted Rimless Sunglasses', 'accessory', 'glasses', 'Sunglasses', 'metallic', '#B7B9C2', 'solid', 'metal', 'summer', 2, ['y2k', 'summer_vibes', 'streetwear'], { frameShape: 'oval', frameColor: 'silver', lensTint: 'rose' }, 2),
    mk('it_23', 'Black Studded Leather Belt', 'accessory', 'belts', 'Studded belt', 'black', '#121215', 'solid', 'leather', 'all-year', 2, ['goth', 'emo', 'streetwear'], { buckle: 'silver', width: 'wide' }, 3),
    mk('it_24', 'Espresso Leather Dress Belt', 'accessory', 'belts', 'Leather belt', 'brown', '#5A3B28', 'solid', 'leather', 'all-year', 4, ['old_money', 'smart_casual', 'dark_academia'], { buckle: 'gold', width: 'thin' }, 2)
  ];
}
