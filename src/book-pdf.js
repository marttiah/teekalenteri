/**
 * Christmas Keepsake Tea Book ("Joulun Teekirja") PDF Studio & Print Renderer.
 * Renders a full-bleed A4 vintage Nordic botanical book (~30 pages, 1 tea per page)
 * containing all 24 decrypted illustrations, tea monographs, Jaana's review results,
 * taste profile analysis, and personalized Théhuone Helsinki tea recommendations.
 */

import {
  SPRUCE_CREST_SVG,
  HEADER_GARLAND_SVG,
  CORNER_FLOURISH_SVG,
  getDoorMotifSvg,
} from './ornaments.js';
import { THEHUONE_SHOP_INFO } from './thehuone-catalog.js';
import {
  buildTasteProfileAndRecommendations,
  buildDemoJournal,
  toFinnishAllative,
  toFinnishGenitive,
} from './recommendations.js';

const DEFAULT_DEDICATION =
  'Kaksikymmentäneljä lämmintä talviaamua, tuoksuvaa teekuppia ja yhteistä muistoa talven kylmiin päiviin — koottuna omaksi teekirjaksesi.';

function escapeHtml(str) {
  return String(str || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function escapeMultiline(str) {
  return escapeHtml(str).replace(/\n/g, '<br>');
}

function renderStars(rating, max = 5) {
  const n = Math.max(0, Math.min(max, Number(rating) || 0));
  return `${'★'.repeat(n)}<span class="book-star-empty">${'☆'.repeat(max - n)}</span>`;
}

function renderCornerSet(variant = '') {
  const cls = variant ? `book-corner ${variant}` : 'book-corner';
  return `
    <div class="${cls} tl" aria-hidden="true">${CORNER_FLOURISH_SVG}</div>
    <div class="${cls} tr" aria-hidden="true">${CORNER_FLOURISH_SVG}</div>
    <div class="${cls} bl" aria-hidden="true">${CORNER_FLOURISH_SVG}</div>
    <div class="${cls} br" aria-hidden="true">${CORNER_FLOURISH_SVG}</div>
  `;
}

function renderRunningHeader(year, rightLabel) {
  return `
    <div class="book-running-head">
      <span>TEEKALENTERI · JOULUKUU ${escapeHtml(year)}</span>
      <span class="book-head-diamond">✦</span>
      <span>${escapeHtml(rightLabel)}</span>
    </div>
  `;
}

function renderRunningFooter(pageNum, totalPages) {
  return `
    <div class="book-running-foot">
      <span>Théhuoneen 24 teen talvinen makumatka</span>
      <span class="book-page-num">${pageNum} / ${totalPages}</span>
    </div>
  `;
}

/**
 * Page 1: Full-bleed Deep Pine & Antique Gold Cover
 */
function renderCoverPage({ year, title, recipientName, dedication, stats, teaCount, isDemo }) {
  const allative = toFinnishAllative(recipientName);
  const demoRibbon = isDemo
    ? `<div class="book-demo-pill">Esimerkkiarvioilla luotu esikatselu</div>`
    : '';

  return `
    <section class="book-page book-cover">
      <div class="book-cover-frame">
        ${renderCornerSet('cover-corner')}
        <div class="book-cover-inner">
          ${demoRibbon}
          <div class="book-cover-crest">${SPRUCE_CREST_SVG}</div>

          <p class="book-cover-eyebrow">Théhuone, Helsinki · Joulukuu ${escapeHtml(year)}</p>
          <h1 class="book-cover-title">${escapeHtml(title || 'Teekalenteri')}</h1>
          <p class="book-cover-subtitle">24 talvista teehetkeä, makumuistoja &amp; henkilökohtaisia teesuosituksia</p>

          <div class="book-gold-divider"><span>✦</span></div>

          <div class="book-dedication-plaque">
            <span class="book-plaque-eyebrow">Joulun muistokirja</span>
            <h2 class="book-plaque-recipient">${escapeHtml(allative)}</h2>
            <p class="book-plaque-text">${escapeMultiline(dedication || DEFAULT_DEDICATION)}</p>
          </div>

          <div class="book-cover-stats">
            <div class="book-cover-stat">
              <strong>${teaCount}</strong>
              <span>teetarinaa &amp; kuvitusta</span>
            </div>
            <span class="book-stat-sep">✦</span>
            <div class="book-cover-stat">
              <strong>${stats.ratedCount}</strong>
              <span>arvioitua teetä</span>
            </div>
            <span class="book-stat-sep">✦</span>
            <div class="book-cover-stat">
              <strong>${stats.avgRating} ★</strong>
              <span>keskiarvo</span>
            </div>
          </div>

          <p class="book-cover-foot">Sinetöity jouluna ${escapeHtml(year)} · Théhuoneen 24 teen seuralainen</p>
        </div>
      </div>
    </section>
  `;
}

/**
 * Page 2: 24-Door Collector's Mosaic & December Overview
 */
function renderGalleryOverviewPage({ year, teas, journal, imageUrls, profile, pageNum, totalPages }) {
  const genitive = toFinnishGenitive(profile.recipientName);
  const tilesHtml = teas
    .map((tea) => {
      const url = imageUrls.get(tea.day) || '';
      const entry = journal[String(tea.day)];
      const stars = entry?.rating ? '★'.repeat(entry.rating) : '';
      return `
        <div class="book-mosaic-tile">
          <div class="book-mosaic-art">
            ${url ? `<img src="${url}" alt="Luukku ${tea.day}: ${escapeHtml(tea.name)}" />` : ''}
            <span class="book-mosaic-day">${tea.day}</span>
          </div>
          <div class="book-mosaic-cap">
            <span class="book-mosaic-name">${escapeHtml(tea.name)}</span>
            <span class="book-mosaic-stars">${stars || '·'}</span>
          </div>
        </div>
      `;
    })
    .join('');

  return `
    <section class="book-page book-parchment-page">
      <div class="book-page-frame">
        ${renderRunningHeader(year, '24 LUUKUN KUVAGALLERIA')}

        <div class="book-band-header">
          <div class="book-band-garland">${HEADER_GARLAND_SVG}</div>
          <p class="book-eyebrow-light">${escapeHtml(genitive)} joulukuun teematka</p>
          <h2 class="book-band-title">Kaksikymmentäneljä talvista luukkua</h2>
        </div>

        <div class="book-kpi-strip">
          <div class="book-kpi">
            <strong>${profile.stats.ratedCount} / ${teas.length}</strong>
            <span>Arvioitua teetä</span>
          </div>
          <div class="book-kpi">
            <strong>${profile.stats.avgRating} ★</strong>
            <span>Tähtien keskiarvo</span>
          </div>
          <div class="book-kpi">
            <strong>${profile.stats.fiveStarCount}</strong>
            <span>5 ★ huippusuosikkia</span>
          </div>
          <div class="book-kpi">
            <strong>${escapeHtml(profile.stats.topCategory)}</strong>
            <span>Suosikkiteelaatu</span>
          </div>
        </div>

        <div class="book-mosaic-grid">
          ${tilesHtml}
        </div>

        ${renderRunningFooter(pageNum, totalPages)}
      </div>
    </section>
  `;
}

/**
 * Page 3: Jaana's Taste Profile, Flavor Map & Top 5 Favorites
 */
function renderTasteProfilePage({ year, profile, imageUrls, pageNum, totalPages, isDemo }) {
  const genitive = toFinnishGenitive(profile.recipientName);

  const dimBarsHtml = profile.dimensionBars
    .map(
      (d) => `
      <div class="book-bar-row">
        <div class="book-bar-labels">
          <span>${escapeHtml(d.label)}</span>
          <strong>${d.pct} %</strong>
        </div>
        <div class="book-bar-track">
          <div class="book-bar-fill" style="width:${d.pct}%;background:${d.color};"></div>
        </div>
      </div>
    `
    )
    .join('');

  const categoryRowsHtml = profile.baseTypeRanking.length
    ? profile.baseTypeRanking
        .slice(0, 6)
        .map(
          (cat) => `
          <div class="book-cat-row">
            <span class="book-cat-name">${escapeHtml(cat.label)}</span>
            <span class="book-cat-count">${cat.count} ${cat.count === 1 ? 'tee' : 'teetä'}</span>
            <span class="book-cat-score">${cat.avg.toFixed(1)} ★</span>
          </div>
        `
        )
        .join('')
    : `<p class="book-muted-italic">Teelaatujen keskiarvot täyttyvät heti ensimmäisten tähtiarvioiden myötä.</p>`;

  const topTagsHtml = profile.topTags.length
    ? `<div class="book-top-tags">${profile.topTags
        .map((t) => `<span class="book-tag-pill">${escapeHtml(t.tag)} <em>×${t.count}</em></span>`)
        .join('')}</div>`
    : '';

  const favCardsHtml = profile.topFavorites.length
    ? profile.topFavorites
        .map(({ tea, entry }, idx) => {
          const imgUrl = imageUrls.get(tea.day) || '';
          const noteSnippet = entry.notes?.trim()
            ? `<p class="book-fav-note">”${escapeHtml(entry.notes.trim().slice(0, 140))}${entry.notes.trim().length > 140 ? '…' : ''}”</p>`
            : '';
          const tagsMini = (entry.tags || [])
            .slice(0, 3)
            .map((t) => `<span>${escapeHtml(t)}</span>`)
            .join('');
          return `
            <article class="book-fav-card">
              <div class="book-fav-rank">#${idx + 1}</div>
              ${imgUrl ? `<img class="book-fav-thumb" src="${imgUrl}" alt="" />` : ''}
              <div class="book-fav-body">
                <div class="book-fav-head">
                  <div>
                    <h4>${escapeHtml(tea.name)}</h4>
                    <p class="book-fav-meta">Luukku ${tea.day} · ${escapeHtml(tea.category)} · ${escapeHtml(tea.originCountry)}</p>
                  </div>
                  <span class="book-fav-stars">${renderStars(entry.rating)}</span>
                </div>
                ${tagsMini ? `<div class="book-fav-tags">${tagsMini}</div>` : ''}
                ${noteSnippet}
              </div>
            </article>
          `;
        })
        .join('')
    : `<p class="book-empty-box">Joulukuun huippuhetket (4–5 ★ suosikit) listautuvat tähän automaattisesti, kun arvioit kalenterin teet.</p>`;

  return `
    <section class="book-page book-parchment-page">
      <div class="book-page-frame">
        ${renderRunningHeader(year, `${genitive.toUpperCase()} MAKUPROFIILI`)}

        <div class="book-persona-banner">
          <p class="book-eyebrow-crimson">${escapeHtml(genitive)} teepersoona${isDemo ? ' · Esimerkkiprofiili' : ''}</p>
          <h2 class="book-persona-title">${escapeHtml(profile.personaTitle)}</h2>
          <p class="book-persona-narrative">${escapeHtml(profile.narrative)}</p>
          ${topTagsHtml}
        </div>

        <div class="book-profile-two-col">
          <div class="book-panel">
            <h3 class="book-panel-heading">Makukartta · Mieltymykset</h3>
            <div class="book-bars-list">
              ${dimBarsHtml}
            </div>
          </div>

          <div class="book-panel">
            <h3 class="book-panel-heading">Teelaatujen keskiarvot</h3>
            <div class="book-cat-list">
              ${categoryRowsHtml}
            </div>
          </div>
        </div>

        <div class="book-favorites-section">
          <h3 class="book-panel-heading">Joulukuun huippuhetket · ${escapeHtml(genitive)} suosikit</h3>
          <div class="book-fav-list">
            ${favCardsHtml}
          </div>
        </div>

        ${renderRunningFooter(pageNum, totalPages)}
      </div>
    </section>
  `;
}

/**
 * Pages 4..27: Individual Full-Page Tea Monograph (One Tea per A4 Page!)
 */
function renderTeaMonographPage({ year, tea, entry, imageUrl, recipientName, pageNum, totalPages }) {
  const genitive = toFinnishGenitive(recipientName);
  const notesHtml = (tea.tastingNotes || [])
    .map((n) => `<span class="book-note-pill">${escapeHtml(n)}</span>`)
    .join('');

  const hasRating = entry && entry.rating > 0;
  const hasTags = entry && Array.isArray(entry.tags) && entry.tags.length > 0;
  const hasNotes = entry && Boolean((entry.notes || '').trim());

  const reviewTagsHtml = hasTags
    ? `<div class="book-review-tags">${entry.tags.map((t) => `<span>${escapeHtml(t)}</span>`).join('')}</div>`
    : '';

  const reviewNotesHtml = hasNotes
    ? `<p class="book-review-note">”${escapeMultiline(entry.notes.trim())}”</p>`
    : `
      <div class="book-handwrite-lines" aria-hidden="true">
        <span class="book-handwrite-hint">Omat makumuistot:</span>
        <div class="book-rule-line"></div>
        <div class="book-rule-line"></div>
      </div>
    `;

  const resteepHtml = tea.resteep
    ? `<p class="book-brew-resteep">♻️ ${escapeHtml(tea.resteep)}</p>`
    : '';

  return `
    <section class="book-page book-parchment-page book-tea-page">
      <div class="book-page-frame">
        ${renderRunningHeader(year, `LUUKKU ${tea.day} / 24`)}

        <div class="book-tea-hero">
          <div class="book-tea-art-col">
            <div class="book-tea-art-frame">
              ${imageUrl ? `<img src="${imageUrl}" alt="Luukku ${tea.day}: ${escapeHtml(tea.name)}" />` : ''}
              <span class="book-art-day-seal">${tea.day}</span>
            </div>
            <div class="book-art-meta-bar">
              <span class="book-liquor-info">
                <span class="book-liquor-dot" style="background:${escapeHtml(tea.liquorColor || '#c9a45c')}"></span>
                <span>${escapeHtml(tea.liquorName || '')}</span>
              </span>
              <span class="book-caffeine-tag">Kofeiini: ${escapeHtml(tea.caffeine || '–')}</span>
            </div>
          </div>

          <div class="book-tea-info-col">
            <div class="book-tea-heading-block">
              <div class="book-tea-eyebrow-row">
                <span class="book-tea-motif">${getDoorMotifSvg(tea.day)}</span>
                <p class="book-eyebrow-crimson">Joulukuun ${tea.day}. päivä · ${escapeHtml(tea.category)}</p>
              </div>
              <h2 class="book-tea-title">${escapeHtml(tea.name)}</h2>
              <p class="book-tea-origin">${escapeHtml(tea.originCountry)}${tea.originRegion ? ` — ${escapeHtml(tea.originRegion)}` : ''}</p>
            </div>

            ${tea.labelSummary ? `<blockquote class="book-tea-quote">”${escapeHtml(tea.labelSummary)}”</blockquote>` : ''}

            ${notesHtml ? `<div class="book-note-pills">${notesHtml}</div>` : ''}

            <div class="book-brew-card">
              <div class="book-brew-top">
                <span class="book-mini-label">Haudutusohje</span>
                <strong class="book-brew-main">${escapeHtml(tea.brewTempLabel || '')} · ${escapeHtml(tea.brewTimeLabel || '')}</strong>
              </div>
              ${tea.dosage ? `<p class="book-brew-line"><strong>Annostelu:</strong> ${escapeHtml(tea.dosage)}</p>` : ''}
              ${tea.waterTip ? `<p class="book-brew-line">${escapeHtml(tea.waterTip)}</p>` : ''}
              ${resteepHtml}
            </div>
          </div>
        </div>

        <div class="book-tea-editorial">
          <div class="book-editorial-block">
            <h3 class="book-mini-label">Alkuperä &amp; kasvuympäristö</h3>
            <p class="book-editorial-copy">${escapeHtml(tea.terroir || '')}</p>
          </div>
          <div class="book-editorial-block">
            <h3 class="book-mini-label">Ainekset</h3>
            <p class="book-editorial-copy muted">${escapeHtml((tea.ingredients || []).join(' · '))}</p>
          </div>
        </div>

        <div class="book-review-box">
          <div class="book-review-head">
            <div>
              <span class="book-mini-label">${escapeHtml(genitive)} makupäiväkirja</span>
              <h3 class="book-review-heading">Arvostelu &amp; makumuistot</h3>
            </div>
            <div class="book-review-rating">
              ${
                hasRating
                  ? `<span class="book-big-stars">${renderStars(entry.rating)}</span><span class="book-rating-num">${entry.rating} / 5</span>`
                  : `<span class="book-unrated-badge">☆☆☆☆☆ · Ei arviota</span>`
              }
            </div>
          </div>
          ${reviewTagsHtml}
          ${reviewNotesHtml}
        </div>

        ${renderRunningFooter(pageNum, totalPages)}
      </div>
    </section>
  `;
}

/**
 * Renders a single Théhuone tea recommendation card.
 */
function renderRecommendationCard(rec, index) {
  const badgeClass =
    rec.badgeType === 'discovery'
      ? 'book-rec-badge discovery'
      : rec.badgeType === 'evening'
      ? 'book-rec-badge evening'
      : 'book-rec-badge match';

  const notesPills = (rec.notes || [])
    .map((n) => `<span class="book-rec-note">${escapeHtml(n)}</span>`)
    .join('');

  const cleanOrigin = String(rec.origin || '')
    .replace(/\s*·\s*Kofeiiniton/gi, '')
    .trim();
  const caffeineLabel =
    rec.caffeine === 'Kofeiiniton' ? 'Kofeiiniton' : `Kofeiini: ${rec.caffeine}`;

  return `
    <article class="book-rec-card">
      <div class="book-rec-head">
        <div class="book-rec-title-wrap">
          <span class="book-rec-index">${index + 1}</span>
          <span class="book-liquor-dot large" style="background:${escapeHtml(rec.liquorColor)}"></span>
          <div>
            <h3 class="book-rec-name">${escapeHtml(rec.name)}</h3>
            <p class="book-rec-sub">${escapeHtml(rec.category)} · ${escapeHtml(cleanOrigin)} · ${escapeHtml(caffeineLabel)}</p>
          </div>
        </div>
        <div class="book-rec-badges">
          <span class="${badgeClass}">${escapeHtml(rec.badgeLabel)} · ${rec.matchPct} %</span>
          <span class="book-rec-brew">☕ ${escapeHtml(rec.brew)}</span>
        </div>
      </div>

      <p class="book-rec-desc">${escapeHtml(rec.description)}</p>

      <div class="book-rec-notes">${notesPills}</div>

      <div class="book-rec-reason">
        <strong>Miksi juuri sinulle:</strong> ${escapeHtml(rec.reason)}
      </div>
    </article>
  `;
}

/**
 * Pages 28–29: Personalized Théhuone Recommendations (2 Pages, 4 cards each + Shopping List)
 */
function renderRecommendationsPages({ year, profile, startPageNum, totalPages, isDemo }) {
  const genitive = toFinnishGenitive(profile.recipientName);
  const allative = toFinnishAllative(profile.recipientName);
  const firstFour = profile.recommendations.slice(0, 4);
  const nextFour = profile.recommendations.slice(4, 8);

  const page1 = `
    <section class="book-page book-parchment-page">
      <div class="book-page-frame">
        ${renderRunningHeader(year, 'TEESUOSITUKSET · THÉHUONE')}

        <div class="book-rec-hero-band">
          <div class="book-rec-hero-text">
            <p class="book-eyebrow-light">Räätälöity ${escapeHtml(genitive)} arvioiden perusteella${isDemo ? ' (esimerkki)' : ''}</p>
            <h2 class="book-band-title">Teesuosituksia ${escapeHtml(allative)}</h2>
            <p class="book-rec-intro">
              Poimimme <strong>Théhuoneen</strong> (Helsinki &amp; Tapiola) laajasta irtoteevalikoimasta kahdeksan uutta tuttavuutta, jotka jatkavat joulukuun parhaita makuelämyksiä — kalenterin jo maistettujen teiden ulkopuolelta.
            </p>
          </div>
        </div>

        <div class="book-rec-stack">
          ${firstFour.map((r, i) => renderRecommendationCard(r, i)).join('')}
        </div>

        ${renderRunningFooter(startPageNum, totalPages)}
      </div>
    </section>
  `;

  const rebuyItemsHtml = profile.rebuyList.length
    ? profile.rebuyList
        .slice(0, 8)
        .map(
          ({ tea, entry }) => `
          <span class="book-rebuy-chip">
            <strong>#${tea.day} ${escapeHtml(tea.name)}</strong>
            <em>${entry.rating ? `${entry.rating} ★` : 'Ostan lisää!'}</em>
          </span>
        `
        )
        .join('')
    : `<span class="book-muted-italic">Merkitse joulukuussa suosikeille 5 ★ tai ”Ostan lisää!”, niin ostoslista täyttyy automaattisesti.</span>`;

  const page2 = `
    <section class="book-page book-parchment-page">
      <div class="book-page-frame">
        ${renderRunningHeader(year, 'TEESUOSITUKSET · OSA 2')}

        <div class="book-rec-stack compact-top">
          ${nextFour.map((r, i) => renderRecommendationCard(r, i + 4)).join('')}
        </div>

        <div class="book-rebuy-box">
          <div class="book-rebuy-head">
            <div>
              <span class="book-mini-label">Kalenterin kirkkaimmat helmet</span>
              <h3>Kalenterista ostoslistalle</h3>
            </div>
            <span class="book-shop-pill">${escapeHtml(THEHUONE_SHOP_INFO.name)} · ${escapeHtml(THEHUONE_SHOP_INFO.website)}</span>
          </div>
          <div class="book-rebuy-chips">
            ${rebuyItemsHtml}
          </div>
          <p class="book-shop-footnote">
            Myymälät ja teehuoneet: ${escapeHtml(THEHUONE_SHOP_INFO.locations.join('  ·  '))}
          </p>
        </div>

        ${renderRunningFooter(startPageNum + 1, totalPages)}
      </div>
    </section>
  `;

  return page1 + page2;
}

/**
 * Final Page: Matching Deep Pine & Gold Back Cover
 */
function renderBackCoverPage({ year, recipientName }) {
  const allative = toFinnishAllative(recipientName);
  return `
    <section class="book-page book-cover book-back-cover">
      <div class="book-cover-frame">
        ${renderCornerSet('cover-corner')}
        <div class="book-back-inner">
          <div class="book-back-garland">${HEADER_GARLAND_SVG}</div>

          <p class="book-cover-eyebrow">Hyvää joulua &amp; lempeitä teehetkiä</p>
          <h2 class="book-back-title">Lämpöä uuteen vuoteen, ${escapeHtml(recipientName)}</h2>
          <p class="book-back-text">
            Olkoon tuleva vuosi täynnä rauhallisia aamuja, höyryäviä teepannuja ja uusia tuoksuvia löytöjä maailman teetarhoilta.
          </p>

          <div class="book-gold-divider"><span>✦</span></div>

          <div class="book-back-shop-card">
            <span class="book-back-shop-label">Uusien teelöytöjen koti</span>
            <strong>${escapeHtml(THEHUONE_SHOP_INFO.name)}</strong>
            <p>${escapeHtml(THEHUONE_SHOP_INFO.locations[0])}</p>
            <p>${escapeHtml(THEHUONE_SHOP_INFO.locations[1])}</p>
            <p class="book-back-url">${escapeHtml(THEHUONE_SHOP_INFO.website)}</p>
          </div>

          <p class="book-cover-foot">
            Koottu rakkaudella ${escapeHtml(allative)} · Teekalenteri ${escapeHtml(year)}
          </p>
        </div>
      </div>
    </section>
  `;
}

/**
 * Builds the complete HTML string for all A4 pages of the Christmas Tea Book.
 */
export function buildBookPagesHtml({
  teasData,
  includedTeas,
  allTeas,
  journal,
  imageUrls,
  options,
}) {
  const year = teasData?.calendarYear || 2026;
  const title = teasData?.title || 'Teekalenteri';
  const recipientName = (options.recipientName || 'Jaana').trim() || 'Jaana';
  const dedication = options.dedication || DEFAULT_DEDICATION;
  const includeGallery = options.includeGallery !== false;
  const includeRecommendations = options.includeRecommendations !== false;
  const isDemo = Boolean(options.useDemo);

  const profile = buildTasteProfileAndRecommendations(allTeas, journal, recipientName);

  // Calculate exact total page count so running footers show X / N accurately
  let totalPages = 1; // Cover
  if (includeGallery) totalPages += 1;
  if (includeRecommendations) totalPages += 1; // Taste Profile page
  totalPages += includedTeas.length; // 1 page per tea
  if (includeRecommendations) totalPages += 2; // 2 Recommendation pages
  totalPages += 1; // Back cover

  const pages = [];
  let pageCursor = 1;

  // 1. Cover
  pages.push(
    renderCoverPage({
      year,
      title,
      recipientName,
      dedication,
      stats: profile.stats,
      teaCount: includedTeas.length,
      isDemo,
    })
  );
  pageCursor += 1;

  // 2. Gallery Overview
  if (includeGallery) {
    pages.push(
      renderGalleryOverviewPage({
        year,
        teas: allTeas,
        journal,
        imageUrls,
        profile,
        pageNum: pageCursor,
        totalPages,
      })
    );
    pageCursor += 1;
  }

  // 3. Taste Profile & Top Favorites
  if (includeRecommendations) {
    pages.push(
      renderTasteProfilePage({
        year,
        profile,
        imageUrls,
        pageNum: pageCursor,
        totalPages,
        isDemo,
      })
    );
    pageCursor += 1;
  }

  // 4..N. One Full Page per Tea
  for (const tea of includedTeas) {
    pages.push(
      renderTeaMonographPage({
        year,
        tea,
        entry: journal[String(tea.day)] || null,
        imageUrl: imageUrls.get(tea.day) || '',
        recipientName,
        pageNum: pageCursor,
        totalPages,
      })
    );
    pageCursor += 1;
  }

  // Recommendations (2 pages)
  if (includeRecommendations) {
    pages.push(
      renderRecommendationsPages({
        year,
        profile,
        startPageNum: pageCursor,
        totalPages,
        isDemo,
      })
    );
    pageCursor += 2;
  }

  // Back Cover
  pages.push(renderBackCoverPage({ year, recipientName }));

  return {
    html: pages.join('\n'),
    totalPages,
    profile,
  };
}

/**
 * Waits for every <img> inside a container to finish loading & decoding.
 */
async function waitForImages(container) {
  const imgs = [...container.querySelectorAll('img')];
  await Promise.all(
    imgs.map((img) => {
      if (img.complete && img.naturalWidth > 0) {
        return img.decode ? img.decode().catch(() => {}) : Promise.resolve();
      }
      return new Promise((resolve) => {
        const done = () => resolve();
        img.addEventListener('load', done, { once: true });
        img.addEventListener('error', done, { once: true });
        setTimeout(done, 4000);
      });
    })
  );
}

/**
 * Controller for the interactive "Joulun Teekirja (PDF)" Studio Modal.
 */
export class TeaBookStudio {
  constructor({
    vault,
    getTeasData,
    getJournal,
    isDoorUnlocked,
    onImportJournal,
    showToast,
  }) {
    this.vault = vault;
    this.getTeasData = getTeasData;
    this.getJournal = getJournal;
    this.isDoorUnlocked = isDoorUnlocked;
    this.onImportJournal = onImportJournal;
    this.showToast = showToast;

    this.els = {
      modal: document.getElementById('book-modal'),
      closeBtn: document.getElementById('book-close-btn'),
      recipientInput: document.getElementById('book-recipient-input'),
      dedicationInput: document.getElementById('book-dedication-input'),
      scopeSelect: document.getElementById('book-scope-select'),
      galleryCb: document.getElementById('book-include-gallery-cb'),
      recsCb: document.getElementById('book-include-recs-cb'),
      demoWrap: document.getElementById('book-demo-wrap'),
      demoCb: document.getElementById('book-demo-cb'),
      importInput: document.getElementById('book-import-journal-input'),
      printBtn: document.getElementById('book-print-pdf-btn'),
      pageCountBadge: document.getElementById('book-page-count'),
      unlockNotice: document.getElementById('book-unlock-notice'),
      progressBarWrap: document.getElementById('book-loader'),
      progressText: document.getElementById('book-loader-text'),
      progressFill: document.getElementById('book-loader-fill'),
      previewViewport: document.getElementById('book-preview-viewport'),
      previewStage: document.getElementById('book-preview-stage'),
      printRoot: document.getElementById('book-print-root'),
    };

    this.imageUrls = new Map();
    this.isOpen = false;
    this.isPrinting = false;
    this.lastRenderedHtml = '';
    this.resizeObserver = null;

    this.wireEvents();
  }

  wireEvents() {
    if (!this.els.modal) return;

    this.els.closeBtn.addEventListener('click', () => this.close());
    this.els.modal.addEventListener('click', (e) => {
      if (e.target === this.els.modal) this.close();
    });

    const rerender = () => {
      if (this.isOpen) this.renderBook();
    };

    this.els.recipientInput.addEventListener('input', rerender);
    this.els.dedicationInput.addEventListener('input', rerender);
    this.els.scopeSelect.addEventListener('change', rerender);
    this.els.galleryCb.addEventListener('change', rerender);
    this.els.recsCb.addEventListener('change', rerender);
    this.els.demoCb.addEventListener('change', rerender);

    this.els.importInput.addEventListener('change', async (e) => {
      const file = e.target.files?.[0];
      if (!file) return;
      try {
        const text = await file.text();
        await this.onImportJournal(text);
        this.els.demoCb.checked = false;
        this.renderBook();
        this.showToast('Jaanan makupäiväkirja tuotu! Teekirja ja suositukset päivitettiin.');
      } catch (err) {
        this.showToast(`Tuonti epäonnistui: ${err.message}`);
      } finally {
        e.target.value = '';
      }
    });

    this.els.printBtn.addEventListener('click', () => this.triggerPrintPdf());

    window.addEventListener('afterprint', () => {
      document.body.classList.remove('printing-tea-book');
      this.isPrinting = false;
    });

    if (typeof ResizeObserver !== 'undefined') {
      this.resizeObserver = new ResizeObserver(() => this.updatePreviewScale());
      this.resizeObserver.observe(this.els.previewViewport);
    } else {
      window.addEventListener('resize', () => this.updatePreviewScale(), { passive: true });
    }
  }

  async open() {
    const teasData = this.getTeasData();
    if (!teasData) return;

    this.isOpen = true;
    this.els.modal.classList.remove('hidden');
    document.body.style.overflow = 'hidden';
    this.els.modal.scrollTop = 0;

    if (!this.els.dedicationInput.value.trim()) {
      this.els.dedicationInput.value = DEFAULT_DEDICATION;
    }

    // Decrypt all unlocked day illustrations with smooth progress feedback
    const unlockedTeas = teasData.teas
      .filter((t) => this.isDoorUnlocked(t.day))
      .sort((a, b) => a.day - b.day);

    this.els.progressBarWrap.classList.remove('hidden');
    this.els.previewStage.classList.add('hidden');
    this.els.printBtn.disabled = true;

    let done = 0;
    const total = Math.max(1, unlockedTeas.length);
    for (const tea of unlockedTeas) {
      if (!this.imageUrls.has(tea.day)) {
        try {
          const url = await this.vault.getDayImageUrl(tea.day);
          this.imageUrls.set(tea.day, url);
        } catch {
          // Continue even if a single image fails
        }
      }
      done += 1;
      const pct = Math.round((done / total) * 100);
      this.els.progressFill.style.width = `${pct}%`;
      this.els.progressText.textContent = `Puretaan vintage-kuvituksia (${done} / ${unlockedTeas.length})…`;
    }

    this.els.progressBarWrap.classList.add('hidden');
    this.els.previewStage.classList.remove('hidden');
    this.els.printBtn.disabled = false;

    this.renderBook();
  }

  close() {
    this.isOpen = false;
    this.els.modal.classList.add('hidden');
    document.body.style.overflow = '';
  }

  renderBook() {
    const teasData = this.getTeasData();
    if (!teasData) return;

    const unlockedTeas = teasData.teas
      .filter((t) => this.isDoorUnlocked(t.day))
      .sort((a, b) => a.day - b.day);

    const realJournal = this.getJournal();
    const realRatedCount = Object.values(realJournal).filter((e) => e && e.rating > 0).length;

    // Show demo toggle only when there are no real ratings yet
    if (realRatedCount === 0) {
      this.els.demoWrap.classList.remove('hidden');
    } else {
      this.els.demoWrap.classList.add('hidden');
      this.els.demoCb.checked = false;
    }

    const useDemo = realRatedCount === 0 && this.els.demoCb.checked;
    const activeJournal = useDemo ? buildDemoJournal(unlockedTeas) : realJournal;

    // Notice if fewer than 24 doors are currently unlocked
    if (unlockedTeas.length < 24) {
      this.els.unlockNotice.classList.remove('hidden');
      this.els.unlockNotice.textContent =
        unlockedTeas.length === 0
          ? 'Luukut avautuvat 1.–24.12. (esikatselusalasanalla näet heti kaikki 24 luukkua ja kuvitusta).'
          : `Kirjaan sisältyy nyt ${unlockedTeas.length} / 24 avattua luukkua. Jouluaattona kaikki 24 luukkua ja kuvitusta ovat mukana.`;
    } else {
      this.els.unlockNotice.classList.add('hidden');
    }

    let includedTeas = unlockedTeas;
    if (this.els.scopeSelect.value === 'rated') {
      includedTeas = unlockedTeas.filter((t) => {
        const e = activeJournal[String(t.day)];
        return e && (e.rating > 0 || (e.tags && e.tags.length > 0) || (e.notes || '').trim());
      });
    }

    const { html, totalPages } = buildBookPagesHtml({
      teasData,
      includedTeas,
      allTeas: unlockedTeas,
      journal: activeJournal,
      imageUrls: this.imageUrls,
      options: {
        recipientName: this.els.recipientInput.value || 'Jaana',
        dedication: this.els.dedicationInput.value || DEFAULT_DEDICATION,
        includeGallery: this.els.galleryCb.checked,
        includeRecommendations: this.els.recsCb.checked,
        useDemo,
      },
    });

    this.lastRenderedHtml = html;
    this.els.previewStage.innerHTML = html;
    this.els.printRoot.innerHTML = html;
    this.els.pageCountBadge.textContent = `${totalPages} sivua · A4`;
    this.updatePreviewScale();
  }

  /**
   * Scales A4 pages (794px CSS width at 96dpi) cleanly to fit the preview viewport.
   */
  updatePreviewScale() {
    if (!this.isOpen) return;
    const vpWidth = this.els.previewViewport.clientWidth - 36;
    if (vpWidth <= 0) return;
    const a4Px = 794; // 210mm @ 96dpi
    const scale = Math.min(1, Math.max(0.32, vpWidth / a4Px));
    this.els.previewStage.style.setProperty('--book-preview-scale', String(scale));

    // Wrap each page's visual height when scaled so scrollbar matches exact height
    const pages = this.els.previewStage.querySelectorAll('.book-page');
    const scaledHeight = Math.round(1123 * scale); // 297mm @ 96dpi = 1122.5px
    const scaledWidth = Math.round(a4Px * scale);
    pages.forEach((p) => {
      p.style.marginBottom = `${Math.round(24 - (1123 - scaledHeight))}px`;
    });
    this.els.previewStage.style.width = `${scaledWidth}px`;
  }

  async triggerPrintPdf() {
    if (this.isPrinting) return;
    this.isPrinting = true;
    const originalLabel = this.els.printBtn.textContent;
    this.els.printBtn.disabled = true;
    this.els.printBtn.textContent = 'Valmistellaan PDF-kirjaa…';

    try {
      this.els.printRoot.innerHTML = this.lastRenderedHtml;
      if (document.fonts && document.fonts.ready) {
        await document.fonts.ready;
      }
      await waitForImages(this.els.printRoot);

      // Update document title briefly so the browser's default PDF filename is nice!
      const prevTitle = document.title;
      const recipient = (this.els.recipientInput.value || 'Jaana').trim() || 'Jaana';
      const year = this.getTeasData()?.calendarYear || 2026;
      document.title = `Teekalenteri-${year}-${recipient}-Teekirja`;

      document.body.classList.add('printing-tea-book');

      // Allow layout paint before opening print dialog
      await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
      window.print();

      // Restore title shortly after print dialog closes
      setTimeout(() => {
        document.title = prevTitle;
      }, 600);
    } finally {
      this.els.printBtn.disabled = false;
      this.els.printBtn.textContent = originalLabel;
      this.isPrinting = false;
    }
  }
}
