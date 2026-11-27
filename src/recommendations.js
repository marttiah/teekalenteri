/**
 * Taste-profile analysis and personalized Théhuone tea recommendation engine.
 * Reads Jaana's star ratings, quick impression chips, and free-text notes from the
 * 24-day calendar to build a rich Finnish taste profile and match 8 tailored teas
 * from Théhuone's real catalog (excluding teas already in the calendar).
 */

import { THEHUONE_CATALOG } from './thehuone-catalog.js';

export const DIMENSION_META = {
  floral: { label: 'Kukkainen & aromaattinen', short: 'Kukkainen', elative: 'kukkaisista', color: '#a63344' },
  spiced: { label: 'Mausteinen & lämmittävä', short: 'Mausteinen', elative: 'mausteisista', color: '#9a4f25' },
  sweet: { label: 'Makea, vaniljainen & kermainen', short: 'Makea', elative: 'makeista', color: '#c9a45c' },
  fruity: { label: 'Hedelmäinen & mehevä', short: 'Hedelmäinen', elative: 'hedelmäisistä', color: '#b56e2d' },
  berry: { label: 'Marjainen & kirpeä', short: 'Marjainen', elative: 'marjaisista', color: '#8b2635' },
  citrus: { label: 'Sitruksinen & bergamotti', short: 'Sitruksinen', elative: 'sitruksisista', color: '#c48d28' },
  fresh: { label: 'Raikas & vihreä', short: 'Raikas', elative: 'raikkaista', color: '#3b6e52' },
  smooth: { label: 'Pehmeä & samettinen', short: 'Pehmeä', elative: 'pehmeistä', color: '#78644f' },
  roasted: { label: 'Paahteinen, maltainen & syvä', short: 'Paahteinen', elative: 'paahteisista', color: '#5c3c24' },
  evening: { label: 'Iltaan sopiva & rauhoittava', short: 'Iltatee', elative: 'rauhoittavista', color: '#3b4f6b' },
  morning: { label: 'Aamun piristys & ryhdikäs', short: 'Aamutee', elative: 'ryhdikkäistä', color: '#1d372b' },
};

const KEYWORD_RULES = {
  floral: [
    'kukkai', 'ruusu', 'jasmiin', 'orkide', 'laventel', 'kehäkuk', 'kamomill',
    'ruiskaunok', 'malva', 'saflor', 'krysanteem', 'kanerva', 'lehmus', 'appelsiininkuk',
    'pioni', 'lootus', 'blossom', 'flower', 'floral', 'rose', 'jasmine', 'teräleht',
  ],
  spiced: [
    'maustei', 'chai', 'kanel', 'kardemumm', 'inkiväär', 'neilikk', 'anis', 'tähtianis',
    'pippur', 'kurkum', 'masala', 'lämmittäv', 'joulu', 'glögi', 'korianter', 'kumina',
    'lakrits', 'cassia', 'spice', 'mauste',
  ],
  sweet: [
    'makea', 'vanilj', 'karamell', 'hunaj', 'suklaa', 'kaakao', 'mantel', 'kermai',
    'toffee', 'nougat', 'jälkiruo', 'marsipaan', 'kookos', 'sweet', 'vanilla', 'caramel',
    'milk', 'maito', 'siirap',
  ],
  fruity: [
    'hedelmä', 'persikk', 'aprikoos', 'päärynä', 'omena', 'mango', 'litsi', 'viikuna',
    'passion', 'rypäle', 'meloni', 'luumu', 'kiwi', 'ananas', 'papaija', 'kvitten',
    'granaattiomen', 'persimon', 'pitaija', 'tähtihedelm', 'muskatell', 'peach', 'apple',
  ],
  berry: [
    'marja', 'vadelm', 'mansikk', 'karpalo', 'mustikk', 'herukk', 'karhunvatuk',
    'seljanmarj', 'goji', 'raparper', 'kirsikk', 'orapihlaj', 'puolukk', 'berry', 'currant',
  ],
  citrus: [
    'sitrus', 'bergamot', 'appelsiin', 'lime', 'sitruun', 'greippi', 'verbena',
    'mandariin', 'earl grey', 'grey', 'citrus', 'orange', 'lemon',
  ],
  fresh: [
    'raikas', 'minttu', 'piparmint', 'vihreä', 'sencha', 'ruohoi', 'keväi', 'pirteä',
    'kuulas', 'puhdas', 'kevyt', 'kirpeä', 'fresh', 'green', 'mint', 'umami', 'matcha',
  ],
  smooth: [
    'pehmeä', 'sametti', 'pyöreä', 'lempeä', 'silkk', 'tasapain', 'hienostun',
    'miedo', 'elegant', 'harmon', 'smooth', 'velvet', 'creamy',
  ],
  roasted: [
    'paahtei', 'pähkinä', 'maltai', 'maanlähei', 'mineraal', 'savui', 'puinen',
    'täyteläi', 'tumma', 'vahva', 'ryhdik', 'pu-erh', 'puerh', 'pu\'erh', 'oolong',
    'genmaicha', 'riisi', 'seesam', 'assam', 'yunnan', 'roasted', 'earthy', 'malty',
  ],
  evening: [
    'ilta', 'kofeiiniton', 'rauhoittav', 'rentouttav', 'uni', 'rooibos', 'yrtti',
    'kamomill', 'laventel', 'hauduke', 'lempeä', 'vähäkofeiin', 'decaf',
  ],
  morning: [
    'aamu', 'pirist', 'ryhdik', 'vahva', 'breakfast', 'assam', 'darjeeling', 'ceylon',
    'korkea', 'energi', 'virkeä',
  ],
};

const IMPRESSION_TO_DIMENSIONS = {
  'Lämmittävä': ['spiced', 'roasted', 'smooth'],
  'Kukkainen': ['floral', 'smooth'],
  'Mausteinen': ['spiced', 'roasted'],
  'Pehmeä': ['smooth', 'sweet'],
  'Raikas': ['fresh', 'citrus'],
  'Makea': ['sweet', 'fruity'],
  'Iltaan sopiva': ['evening', 'smooth'],
  'Aamun piristys': ['morning', 'fresh'],
};

const BASE_TYPE_LABELS = {
  black: 'Musta tee',
  green: 'Vihreä tee',
  white: 'Valkoinen tee',
  oolong: 'Oolong-tee',
  yellow: 'Keltainen tee',
  puerh: 'Pu-erh',
  rooibos: 'Rooibos',
  herbal: 'Yrtti- & hedelmähauduke',
};

/**
 * Normalizes a tea name for fuzzy deduplication between calendar teas and catalog teas.
 */
function normalizeTeaName(name) {
  return String(name || '')
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9\s]/g, ' ')
    .replace(/\b(tea|tee|organic|luomu|the|china|kiina|premium|blend|sekoitus)\b/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function isSameOrTooSimilarName(calendarNames, catalogName) {
  const normCat = normalizeTeaName(catalogName);
  if (!normCat) return false;
  const catWords = new Set(normCat.split(' ').filter((w) => w.length >= 3));

  for (const calName of calendarNames) {
    const normCal = normalizeTeaName(calName);
    if (!normCal) continue;
    if (normCal === normCat) return true;
    if (normCal.length >= 6 && normCat.length >= 6) {
      if (normCal.includes(normCat) || normCat.includes(normCal)) return true;
    }
    const calWords = normCal.split(' ').filter((w) => w.length >= 4);
    if (calWords.length > 0 && catWords.size > 0) {
      const overlap = calWords.filter((w) => catWords.has(w)).length;
      const ratio = overlap / Math.min(calWords.length, catWords.size);
      if (overlap >= 2 && ratio >= 0.75) return true;
    }
  }
  return false;
}

/**
 * Classifies a calendar tea into one of the canonical base types.
 */
export function inferBaseType(tea) {
  const hay = `${tea.category || ''} ${tea.name || ''} ${(tea.ingredients || []).join(' ')}`.toLowerCase();
  if (/pu[\s'-]?erh|fermentoitu/.test(hay)) return 'puerh';
  if (/rooibos|punapensas|honeybush/.test(hay)) return 'rooibos';
  if (/oolong/.test(hay)) return 'oolong';
  if (/keltainen|yellow/.test(hay)) return 'yellow';
  if (/valkoinen|white|pai mu tan|silver needle|hopeaneula/.test(hay)) return 'white';
  if (/yrtti|hauduke|hedelmätee|hedelmähauduke|kamomill|piparminttu|hibiscus/.test(hay) && !/musta tee|vihreä tee|valkoinen tee/.test(hay)) {
    return 'herbal';
  }
  if (/vihreä|green|sencha|matcha|genmaicha|bancha|gyokuro|jasmiini/.test(hay)) return 'green';
  if (/musta|black|assam|darjeeling|ceylon|earl grey|chai|yunnan|keemun/.test(hay)) return 'black';
  return 'black';
}

function inferIsFlavoured(tea) {
  const cat = String(tea.category || '').toLowerCase();
  if (/maustettu|sekoitus|chai|hedelmä|yrtti|joulutee/.test(cat)) return true;
  if (/puhdas|single|luomu|alkuperä/.test(cat)) return false;
  const ingredients = tea.ingredients || [];
  return ingredients.length >= 3;
}

function inferIsCaffeineFree(tea) {
  const caf = String(tea.caffeine || '').toLowerCase();
  return /ei|0|kofeiiniton|none|vapaa/.test(caf);
}

/**
 * Extracts taste dimensions present in a calendar tea + its journal entry.
 */
function extractTeaDimensions(tea, entry) {
  const scores = {};
  const textParts = [
    tea.name || '',
    tea.category || '',
    tea.labelSummary || '',
    (tea.tastingNotes || []).join(' '),
    (tea.ingredients || []).join(' '),
    tea.terroir || '',
  ].join(' ').toLowerCase();

  for (const [dim, keywords] of Object.entries(KEYWORD_RULES)) {
    let hits = 0;
    for (const kw of keywords) {
      if (textParts.includes(kw)) hits += 1;
    }
    if (hits > 0) {
      scores[dim] = Math.min(2.2, 0.7 + hits * 0.45);
    }
  }

  if (inferIsCaffeineFree(tea)) {
    scores.evening = (scores.evening || 0) + 1.1;
  }

  // Incorporate Jaana's own impression chips strongly
  if (entry?.tags?.length) {
    for (const tag of entry.tags) {
      const mapped = IMPRESSION_TO_DIMENSIONS[tag];
      if (mapped) {
        mapped.forEach((dim, idx) => {
          scores[dim] = (scores[dim] || 0) + (idx === 0 ? 1.6 : 0.9);
        });
      }
    }
  }

  // Scan Jaana's personal tasting notes for taste cues
  if (entry?.notes?.trim()) {
    const noteLower = entry.notes.toLowerCase();
    for (const [dim, keywords] of Object.entries(KEYWORD_RULES)) {
      for (const kw of keywords) {
        if (noteLower.includes(kw)) {
          scores[dim] = (scores[dim] || 0) + 0.85;
          break;
        }
      }
    }
  }

  return scores;
}

function getEntryPreferenceWeight(entry) {
  if (!entry) return 0;
  const rating = Number(entry.rating) || 0;
  const tags = new Set(entry.tags || []);
  const hasNotes = Boolean((entry.notes || '').trim());

  let weight = 0;
  if (rating === 5) weight = 3.2;
  else if (rating === 4) weight = 1.9;
  else if (rating === 3) weight = 0.35;
  else if (rating === 2) weight = -0.85;
  else if (rating === 1) weight = -1.6;
  else if (tags.size > 0 || hasNotes) weight = 0.65;

  if (tags.has('Suosikki!')) weight += 1.25;
  if (tags.has('Ostan lisää!')) weight += 1.45;

  return weight;
}

/**
 * Generates a realistic Finnish taste persona title from top 2 taste dimensions.
 */
function buildPersonaTitle(topDims, baseTypeRanking, hasRatings) {
  if (!hasRatings) {
    return 'Talvinen teenystävä ja makujen löytöretkeilijä';
  }
  const [d1, d2] = topDims;
  const map = {
    floral: 'Kukkaisen eleganssin',
    spiced: 'Lämmittävien talvimausteiden',
    sweet: 'Samettisen makeuden',
    fruity: 'Aromaattisten hedelmäsävyjen',
    berry: 'Marjaisten vivahteiden',
    citrus: 'Raikkaan sitruksen',
    fresh: 'Kuulaan vihreän raikkauden',
    smooth: 'Pehmeän harmonian',
    roasted: 'Täyteläisen paahteisuuden',
    evening: 'Rauhallisten iltahetkien',
    morning: 'Ryhdikkäiden aamukupillisten',
  };
  const secondMap = {
    floral: 'kukkaisten tuoksujen ystävä',
    spiced: 'mausteisen lämmön nautiskelija',
    sweet: 'pehmeyden ja lämmön ystävä',
    fruity: 'hedelmäisten makumatkojen ystävä',
    berry: 'marjaisan raikkauden ystävä',
    citrus: 'pirteiden sitrussävyjen tuntija',
    fresh: 'raikkaiden teehetkien ystävä',
    smooth: 'samettisen pehmeyden tuntija',
    roasted: 'syvien teemakujen tuntija',
    evening: 'kiireettömien iltahetkien nautiskelija',
    morning: 'virkistävien talviaamujen ystävä',
  };

  if (d1 && d2 && d1 !== d2) {
    return `${map[d1] || 'Hienostuneiden makujen'} ja ${secondMap[d2] || 'lämpimien teehetkien ystävä'}`;
  }
  if (d1) {
    return `${map[d1] || 'Hienostuneiden makujen'} ystävä`;
  }
  const topCat = baseTypeRanking[0]?.label;
  return topCat ? `${topCat}n ja talvisten teehetkien ystävä` : 'Talvisten teehetkien nautiskelija';
}

/**
 * Builds a warm, personal Finnish narrative paragraph summarizing Jaana's December journey.
 */
function buildNarrativeSummary({ recipientName, hasRatings, ratedCount, avgRating, topFavorites, topDims, baseTypeRanking, topTags }) {
  const genitive = toFinnishGenitive(recipientName);
  if (!hasRatings) {
    return `Kun joulukuun luukut avautuvat ja ${genitive} tähtiarviot sekä makumuistiinpanot täyttyvät, tähän sivulle piirtyy henkilökohtainen makukartta ja täsmälleen omien suosikkien mukaan räätälöidyt teesuositukset Théhuoneen valikoimasta.`;
  }

  const parts = [];
  parts.push(
    `Joulukuun makumatkan aikana ${recipientName} arvioi ${ratedCount} teetä keskiarvolla ${avgRating} ★.`
  );

  if (topFavorites.length >= 2) {
    parts.push(
      `Erityisen syvän vaikutuksen tekivät ${topFavorites[0].tea.name} (${topFavorites[0].entry.rating} ★) ja ${topFavorites[1].tea.name} (${topFavorites[1].entry.rating} ★).`
    );
  } else if (topFavorites.length === 1) {
    parts.push(
      `Joulukuun kirkkaimmaksi tähdeksi nousi ${topFavorites[0].tea.name} (${topFavorites[0].entry.rating} ★).`
    );
  }

  const dimWords = topDims
    .slice(0, 3)
    .map((d) => DIMENSION_META[d]?.short?.toLowerCase())
    .filter(Boolean);
  if (dimWords.length >= 2) {
    const last = dimWords.pop();
    parts.push(
      `Makuprofiilissa korostuivat erityisesti ${dimWords.join(', ')} ja ${last} makumaailma.`
    );
  }

  const favCat = baseTypeRanking[0];
  if (favCat && favCat.avg >= 3.5) {
    parts.push(
      `Teelaaduista eniten ihastutti ${favCat.label.toLowerCase()} (${favCat.avg.toFixed(1)} ★).`
    );
  }

  if (topTags.length >= 2) {
    parts.push(
      `Pikatunnelmissa toistuivat sanat ”${topTags[0].tag}” ja ”${topTags[1].tag}”.`
    );
  }

  return parts.join(' ');
}

export function toFinnishGenitive(name) {
  const cleaned = String(name || 'Jaana').trim();
  if (!cleaned) return 'Jaanan';
  if (/[n]$/i.test(cleaned)) return cleaned;
  if (/[aeiouyäö]$/i.test(cleaned)) return `${cleaned}n`;
  return `${cleaned}in`;
}

export function toFinnishAllative(name) {
  const cleaned = String(name || 'Jaana').trim();
  if (!cleaned) return 'Jaanalle';
  if (/[aeiouyäö]$/i.test(cleaned)) return `${cleaned}lle`;
  return `${cleaned}ille`;
}

/**
 * Generates personalized Finnish rationale for why a specific Théhuone tea was matched.
 */
function buildRecommendationReason(candidate, teaMatches, hasRatings, badgeType, citedCounts = new Map()) {
  if (!hasRatings) {
    return `Théhuoneen rakastettu klassikko (${candidate.category.toLowerCase()}), jonka makumaailmassa korostuvat ${candidate.notes.slice(0, 2).join(' ja ').toLowerCase()}.`;
  }

  // Find the 1–2 highest-rated calendar teas that best match THIS candidate's base type & flavor tags,
  // with a gentle diversity factor so all 8 recommendation cards don't repeat the exact same calendar tea.
  const supporting = teaMatches
    .filter((m) => m.weight > 1.2)
    .map((m) => {
      let overlap = 0;
      const sharedElatives = [];
      for (const tag of candidate.tags) {
        if (m.dims[tag]) {
          overlap += m.dims[tag];
          const el = DIMENSION_META[tag]?.elative;
          if (el) sharedElatives.push(el);
        }
      }
      if (m.baseType === candidate.baseType) overlap += 2.4;
      const timesCited = citedCounts.get(m.tea.day) || 0;
      const diversityPenalty = 1 / (1 + timesCited * 0.65);
      return {
        ...m,
        overlap,
        rankScore: overlap * m.weight * diversityPenalty,
        sharedElatives: [...new Set(sharedElatives)],
      };
    })
    .filter((m) => m.overlap > 0.8)
    .sort((a, b) => b.rankScore - a.rankScore);

  const topSup = supporting.slice(0, 2);
  topSup.forEach((s) => citedCounts.set(s.tea.day, (citedCounts.get(s.tea.day) || 0) + 1));

  if (badgeType === 'discovery') {
    if (topSup.length > 0) {
      return `Sommelierin uusi löytö: koska pidit teestä ${topSup[0].tea.name} (${topSup[0].entry.rating} ★), tämä ${candidate.category.toLowerCase()} avaa tuttuun makumaailmaan uuden hienostuneen kulman.`;
    }
    return `Sommelierin kuratoitu uutuuslöytö täydentämään joulukuun makumatkaa uusilla teetarhojen sävyillä.`;
  }

  if (badgeType === 'evening') {
    if (topSup.length > 0) {
      return `Kofeiiniton iltasuositus: jatkaa ${topSup[0].tea.name} -suosikkisi tunnelmaa rauhallisiin talvi-iltoihin (${candidate.notes.slice(0, 2).join(' & ').toLowerCase()}).`;
    }
    return `Täydellinen kofeiiniton kumppani talvi-iltoihin — ${candidate.notes.slice(0, 2).join(' ja ').toLowerCase()} luovat lempeän lopetuksen päivälle.`;
  }

  if (topSup.length >= 2) {
    const dimText = topSup[0].sharedElatives.slice(0, 2).join(' ja ');
    return `Koska annoit korkeat tähdet teille ${topSup[0].tea.name} (${topSup[0].entry.rating} ★) ja ${topSup[1].tea.name} (${topSup[1].entry.rating} ★)${dimText ? ` ja pidit ${dimText} sävyistä` : ''}.`;
  }
  if (topSup.length === 1) {
    const dimText = topSup[0].sharedElatives.slice(0, 2).join(' ja ');
    return `Sukulaishenkinen jatkumo suosikillesi ${topSup[0].tea.name} (${topSup[0].entry.rating} ★)${dimText ? ` — nautit erityisesti ${dimText} sävyistä` : ''}.`;
  }
  return `Istuu erinomaisesti joulukuun makuprofiiliisi: ${candidate.notes.slice(0, 2).join(', ').toLowerCase()}.`;
}

/**
 * Main analysis entry point.
 * @param {Array} teas - All 24 decrypted tea objects from vault/teas.enc
 * @param {Object} journal - Journal map { "1": { rating, tags, notes, updatedAt }, ... }
 * @param {string} recipientName - Recipient name (default "Jaana")
 */
export function buildTasteProfileAndRecommendations(teas, journal, recipientName = 'Jaana') {
  const safeTeas = Array.isArray(teas) ? teas : [];
  const safeJournal = journal && typeof journal === 'object' ? journal : {};

  const entriesWithTeas = safeTeas.map((tea) => {
    const entry = safeJournal[String(tea.day)] || null;
    const baseType = inferBaseType(tea);
    const flavoured = inferIsFlavoured(tea);
    const dims = extractTeaDimensions(tea, entry);
    const weight = getEntryPreferenceWeight(entry);
    return { tea, entry, baseType, flavoured, dims, weight };
  });

  const ratedItems = entriesWithTeas.filter((x) => x.entry && x.entry.rating > 0);
  const notedItems = entriesWithTeas.filter(
    (x) => x.entry && (x.entry.rating > 0 || (x.entry.tags && x.entry.tags.length > 0) || (x.entry.notes || '').trim())
  );

  const hasRatings = ratedItems.length > 0;
  const avgRatingNum = hasRatings
    ? ratedItems.reduce((sum, x) => sum + x.entry.rating, 0) / ratedItems.length
    : 0;
  const avgRating = hasRatings ? avgRatingNum.toFixed(1) : '–';
  const fiveStarCount = ratedItems.filter((x) => x.entry.rating === 5).length;

  // Impression tag counts
  const tagCounts = new Map();
  notedItems.forEach(({ entry }) => {
    (entry.tags || []).forEach((t) => {
      tagCounts.set(t, (tagCounts.get(t) || 0) + 1);
    });
  });
  const topTags = [...tagCounts.entries()]
    .map(([tag, count]) => ({ tag, count }))
    .sort((a, b) => b.count - a.count);

  // Category/base-type stats
  const baseBuckets = new Map();
  ratedItems.forEach(({ baseType, entry }) => {
    const b = baseBuckets.get(baseType) || { sum: 0, count: 0 };
    b.sum += entry.rating;
    b.count += 1;
    baseBuckets.set(baseType, b);
  });
  const baseTypeRanking = [...baseBuckets.entries()]
    .map(([baseType, { sum, count }]) => ({
      baseType,
      label: BASE_TYPE_LABELS[baseType] || baseType,
      avg: sum / count,
      count,
    }))
    .sort((a, b) => b.avg - a.avg || b.count - a.count);

  // Compute taste dimension vector & base type vector
  const dimScoreMap = {};
  Object.keys(DIMENSION_META).forEach((k) => {
    dimScoreMap[k] = 0;
  });
  const baseTypeAffinity = {};
  let flavouredPref = 0;
  let purePref = 0;

  entriesWithTeas.forEach(({ baseType, flavoured, dims, weight }) => {
    if (weight === 0) return;
    baseTypeAffinity[baseType] = (baseTypeAffinity[baseType] || 0) + weight;
    if (flavoured) flavouredPref += weight;
    else purePref += weight;

    for (const [dim, strength] of Object.entries(dims)) {
      dimScoreMap[dim] = (dimScoreMap[dim] || 0) + weight * strength;
    }
  });

  // Normalize top taste dimensions for chart display (only positive dimensions)
  const positiveDims = Object.entries(dimScoreMap)
    .filter(([, val]) => val > 0)
    .sort((a, b) => b[1] - a[1]);

  const maxDimVal = positiveDims.length ? positiveDims[0][1] : 1;
  const dimensionBars = (positiveDims.length
    ? positiveDims.slice(0, 6)
    : [
        ['spiced', 0.85],
        ['floral', 0.78],
        ['smooth', 0.74],
        ['sweet', 0.68],
        ['fruity', 0.62],
        ['citrus', 0.55],
      ]
  ).map(([key, val]) => ({
    key,
    label: DIMENSION_META[key]?.label || key,
    short: DIMENSION_META[key]?.short || key,
    color: DIMENSION_META[key]?.color || '#c9a45c',
    pct: positiveDims.length ? Math.max(22, Math.min(100, Math.round((val / maxDimVal) * 100))) : Math.round(val * 100),
  }));

  const topDims = positiveDims.map(([k]) => k);

  // Top favorites from the calendar (4–5 stars, prioritizing 5★ + "Ostan lisää!" + "Suosikki!")
  const topFavorites = [...ratedItems]
    .filter((x) => x.entry.rating >= 4)
    .sort((a, b) => {
      const scoreA = a.entry.rating * 10 + (a.entry.tags?.includes('Ostan lisää!') ? 5 : 0) + (a.entry.tags?.includes('Suosikki!') ? 4 : 0);
      const scoreB = b.entry.rating * 10 + (b.entry.tags?.includes('Ostan lisää!') ? 5 : 0) + (b.entry.tags?.includes('Suosikki!') ? 4 : 0);
      return scoreB - scoreA || a.tea.day - b.tea.day;
    })
    .slice(0, 5);

  // Calendar shopping list: 5★ OR tagged "Ostan lisää!"
  const rebuyList = entriesWithTeas
    .filter((x) => x.entry && (x.entry.rating === 5 || x.entry.tags?.includes('Ostan lisää!')))
    .sort((a, b) => (b.entry.rating || 0) - (a.entry.rating || 0) || a.tea.day - b.tea.day);

  // Deduplicate catalog against calendar teas
  const calendarNames = safeTeas.map((t) => t.name);
  const candidates = THEHUONE_CATALOG.filter((item) => !isSameOrTooSimilarName(calendarNames, item.name));

  // Score every candidate
  const totalStylePref = Math.abs(flavouredPref) + Math.abs(purePref) + 0.001;
  const flavouredBias = (flavouredPref - purePref) / totalStylePref; // -1 (pure) to +1 (flavoured)

  const scored = candidates.map((item) => {
    let score = 0;

    if (hasRatings) {
      // 1. Taste dimensions alignment
      for (const tag of item.tags) {
        const dimVal = dimScoreMap[tag] || 0;
        score += (dimVal / maxDimVal) * 2.4;
      }

      // 2. Tea base type affinity
      const maxBase = Math.max(1, ...Object.values(baseTypeAffinity).map((v) => Math.abs(v)));
      const baseVal = baseTypeAffinity[item.baseType] || 0;
      score += (baseVal / maxBase) * 2.6;

      // 3. Flavoured vs. pure alignment
      if (item.flavoured && flavouredBias > 0.15) score += 0.8 * flavouredBias;
      if (!item.flavoured && flavouredBias < -0.15) score += 0.8 * Math.abs(flavouredBias);

      // 4. Evening / caffeine-free bonus if user liked evening teas
      if (item.caffeine === 'Kofeiiniton' && (dimScoreMap.evening || 0) > 0) {
        score += 0.9;
      }
    } else {
      // Curated balanced showcase scores when no ratings exist yet
      const featuredIds = new Set([
        'milk-oolong',
        'marie-antoinette',
        'black-chai-organic',
        'pre-qing-ming-hong-yu',
        'darjeeling-ff-seeyok',
        'jasmine-pearls-zhen-zhu',
        'valkoinen-talvimanteli',
        'vaniljarooibos',
        'earl-grey-blue-flower',
        'kurkuma-relax-organic',
        'genmaicha-shizuoka',
        'creme-caramel',
      ]);
      score = featuredIds.has(item.id) ? 8.5 : 4.0;
    }

    return { item, score };
  });

  scored.sort((a, b) => b.score - a.score);

  // Diversity-aware selection of 8 recommendations:
  // - Up to 5 top direct matches (max 2 per baseType)
  // - 1–2 caffeine-free / evening gems (if not already covered)
  // - 1–2 Sommelier discovery picks from complementary categories (e.g. Oolong, Yellow, White, Pu-erh)
  const selected = [];
  const usedIds = new Set();
  const baseCounts = {};

  function pushPick(entry, badgeType, badgeLabel) {
    usedIds.add(entry.item.id);
    baseCounts[entry.item.baseType] = (baseCounts[entry.item.baseType] || 0) + 1;
    selected.push({ ...entry, badgeType, badgeLabel });
  }

  // Pass 1: 5 core best matches with base-type cap of 2
  for (const cand of scored) {
    if (selected.length >= 5) break;
    if (usedIds.has(cand.item.id)) continue;
    if ((baseCounts[cand.item.baseType] || 0) >= 2) continue;
    pushPick(cand, 'match', hasRatings ? 'Täsmäosuma' : 'Théhuoneen suosikki');
  }

  // Pass 2: Ensure at least 1 caffeine-free evening recommendation
  const hasCaffeineFree = selected.some((s) => s.item.caffeine === 'Kofeiiniton');
  if (!hasCaffeineFree) {
    const eveningPick = scored.find(
      (c) => !usedIds.has(c.item.id) && c.item.caffeine === 'Kofeiiniton'
    );
    if (eveningPick) {
      pushPick(eveningPick, 'evening', 'Iltahetkeen');
    }
  }

  // Pass 3: 1–2 Sommelier Discovery picks from underrepresented specialty tea types
  const discoveryTypes = ['oolong', 'white', 'yellow', 'green', 'puerh', 'black'];
  for (const cand of scored) {
    if (selected.length >= 8) break;
    if (usedIds.has(cand.item.id)) continue;
    const isFreshType = (baseCounts[cand.item.baseType] || 0) === 0;
    if (isFreshType && discoveryTypes.includes(cand.item.baseType)) {
      pushPick(cand, 'discovery', 'Sommelierin löytö');
    }
  }

  // Pass 4: Fill up to 8 if still needed
  for (const cand of scored) {
    if (selected.length >= 8) break;
    if (usedIds.has(cand.item.id)) continue;
    if ((baseCounts[cand.item.baseType] || 0) >= 3) continue;
    pushPick(cand, 'match', hasRatings ? 'Täsmäosuma' : 'Suositus');
  }

  // Convert raw scores to intuitive match percentages (84%–98%)
  const topScore = selected.length ? Math.max(0.01, selected[0].score) : 1;
  const citedCounts = new Map();
  const recommendations = selected.map((pick, idx) => {
    const rel = hasRatings ? Math.max(0.55, Math.min(1, pick.score / topScore)) : 0.94 - idx * 0.015;
    const matchPct = Math.round(82 + rel * 16);
    return {
      ...pick.item,
      badgeType: pick.badgeType,
      badgeLabel: pick.badgeLabel,
      matchPct,
      reason: buildRecommendationReason(pick.item, entriesWithTeas, hasRatings, pick.badgeType, citedCounts),
    };
  });

  const personaTitle = buildPersonaTitle(topDims, baseTypeRanking, hasRatings);
  const narrative = buildNarrativeSummary({
    recipientName,
    hasRatings,
    ratedCount: ratedItems.length,
    avgRating,
    topFavorites,
    topDims,
    baseTypeRanking,
    topTags,
  });

  return {
    recipientName,
    hasRatings,
    stats: {
      totalTeas: safeTeas.length,
      notedCount: notedItems.length,
      ratedCount: ratedItems.length,
      avgRating,
      fiveStarCount,
      topCategory: baseTypeRanking[0]?.label || 'Monipuolinen',
      topTag: topTags[0]?.tag || '—',
    },
    personaTitle,
    narrative,
    dimensionBars,
    baseTypeRanking,
    topTags: topTags.slice(0, 6),
    topFavorites,
    rebuyList,
    recommendations,
  };
}

/**
 * Generates an in-memory demo journal (NEVER saved to localStorage) so the user can
 * preview what the finished Christmas PDF looks like even before December ratings exist.
 */
export function buildDemoJournal(teas) {
  const demo = {};
  const sampleNotes = [
    'Ihanan lämmittävä ja tuoksuva talviaamu! Täydellinen villasukkien ja kynttilänvalon kaveri.',
    'Todella pehmeä ja hienostunut maku, ei lainkaan kitkeryyttä. Toinenkin haudutus onnistui upeasti.',
    'Upea kukkainen tuoksu levisi koko keittiöön heti kun kaadoin kuuman veden päälle.',
    'Ihana yllätys! Sopivan mausteinen ja lempeän makea ilman sokeriakin.',
    'Mukava arkitee, hieman vahvempi luonne — sopii hyvin aamiaispöytään.',
    'Todellinen joulukuun suosikki! Tätä täytyy ehdottomasti käydä hakemassa Théhuoneelta lisää.',
    'Lempeä ja rauhoittava iltakupillinen pitkän päivän päätteeksi.',
    'Raikas ja eloisa makumaailma, pieni tilkka hunajaa nosti aromit kauniisti esiin.',
  ];
  const sampleTagSets = [
    ['Suosikki!', 'Lämmittävä', 'Ostan lisää!'],
    ['Pehmeä', 'Kukkainen'],
    ['Mausteinen', 'Lämmittävä'],
    ['Raikas', 'Aamun piristys'],
    ['Makea', 'Pehmeä', 'Iltaan sopiva'],
    ['Suosikki!', 'Kukkainen', 'Pehmeä', 'Ostan lisää!'],
    ['Iltaan sopiva', 'Lämmittävä'],
    ['Raikas', 'Makea'],
  ];
  const sampleRatings = [5, 4, 5, 4, 3, 5, 4, 5, 4, 3, 5, 4, 4, 5, 4, 5, 3, 4, 5, 4, 4, 5, 4, 5];

  (teas || []).forEach((tea, idx) => {
    const rating = sampleRatings[idx % sampleRatings.length];
    demo[String(tea.day)] = {
      rating,
      tags: sampleTagSets[idx % sampleTagSets.length],
      notes: sampleNotes[idx % sampleNotes.length],
      updatedAt: '2026-12-24T10:00:00.000Z',
    };
  });
  return demo;
}
