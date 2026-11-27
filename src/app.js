import { TeaVault } from './crypto.js';
import {
  SPRUCE_CREST_SVG,
  HEADER_GARLAND_SVG,
  CORNER_FLOURISH_SVG,
  DOOR_FILIGREE_SVG,
  getDoorMotifSvg,
  initAmbientSnow,
} from './ornaments.js';
import { BrewTimer } from './timer.js';
import {
  IMPRESSION_OPTIONS,
  loadJournal,
  saveJournalEntry,
  getJournalEntry,
  loadOpenedDays,
  markDayOpened,
  exportJournalJson,
  importJournalJson,
} from './journal.js';

const REMEMBER_PW_KEY = 'teekalenteri_remembered_pw_v1';
const ORDER_PREF_KEY = 'teekalenteri_order_v1';

// Mirrors the physical 6x4 golden tea tin box layout!
const BOX_ORDER = [
  7, 5, 12, 16, 19, 21,
  10, 6, 4, 14, 18, 22,
  13, 3, 2, 1, 24, 23,
  9, 8, 11, 17, 15, 20,
];
const SEQUENTIAL_ORDER = Array.from({ length: 24 }, (_, i) => i + 1);

const vault = new TeaVault();

const state = {
  mode: 'calendar', // 'calendar' | 'preview'
  simDate: 'all', // preview only: 'all' | 'pre' | '1'..'24'
  previewGallery: true,
  teasData: null,
  teasByDay: new Map(),
  activeDay: null,
  boxOrder: localStorage.getItem(ORDER_PREF_KEY) === 'box',
  journalFilter: 'all',
  saveTimer: null,
};

// DOM references
const els = {
  snowCanvas: document.getElementById('snow-canvas'),
  lockView: document.getElementById('lock-view'),
  lockCrest: document.getElementById('lock-crest'),
  headerGarland: document.getElementById('header-garland'),
  unlockForm: document.getElementById('unlock-form'),
  pwInput: document.getElementById('password-input'),
  togglePwBtn: document.getElementById('toggle-pw-btn'),
  rememberCb: document.getElementById('remember-checkbox'),
  unlockBtn: document.getElementById('unlock-btn'),
  unlockBtnLabel: document.getElementById('unlock-btn-label'),
  lockError: document.getElementById('lock-error'),

  calendarView: document.getElementById('calendar-view'),
  previewBar: document.getElementById('preview-bar'),
  previewGalleryCb: document.getElementById('preview-gallery-cb'),
  simDateSelect: document.getElementById('sim-date-select'),
  calendarHeading: document.getElementById('calendar-heading'),
  calendarStatusLine: document.getElementById('calendar-status-line'),
  orderToggleBtn: document.getElementById('order-toggle-btn'),
  orderToggleLabel: document.getElementById('order-toggle-label'),
  openJournalBtn: document.getElementById('open-journal-btn'),
  journalCountBadge: document.getElementById('journal-count-badge'),
  lockNowBtn: document.getElementById('lock-now-btn'),
  todayBanner: document.getElementById('today-banner'),
  doorsGrid: document.getElementById('doors-grid'),

  dayModal: document.getElementById('day-modal'),
  modalCloseBtn: document.getElementById('modal-close-btn'),
  artLoader: document.getElementById('art-loader'),
  modalArtImg: document.getElementById('modal-art-img'),
  zoomArtBtn: document.getElementById('zoom-art-btn'),
  modalLiquorSwatch: document.getElementById('modal-liquor-swatch'),
  modalLiquorName: document.getElementById('modal-liquor-name'),
  modalCaffeinePill: document.getElementById('modal-caffeine-pill'),
  prevDayBtn: document.getElementById('prev-day-btn'),
  nextDayBtn: document.getElementById('next-day-btn'),
  modalDayIndicator: document.getElementById('modal-day-indicator'),
  modalDayEyebrow: document.getElementById('modal-day-eyebrow'),
  modalTeaName: document.getElementById('modal-tea-name'),
  modalTeaOrigin: document.getElementById('modal-tea-origin'),
  modalLabelQuote: document.getElementById('modal-label-quote'),
  modalNotesTags: document.getElementById('modal-notes-tags'),
  modalTerroir: document.getElementById('modal-terroir'),
  modalIngredients: document.getElementById('modal-ingredients'),

  starRating: document.getElementById('star-rating'),
  clearRatingBtn: document.getElementById('clear-rating-btn'),
  impressionChips: document.getElementById('impression-chips'),
  diaryNotesInput: document.getElementById('diary-notes-input'),
  diarySaveStatus: document.getElementById('diary-save-status'),

  lightbox: document.getElementById('lightbox'),
  lightboxImg: document.getElementById('lightbox-img'),
  lightboxClose: document.getElementById('lightbox-close'),

  journalModal: document.getElementById('journal-modal'),
  journalCloseBtn: document.getElementById('journal-close-btn'),
  journalStats: document.getElementById('journal-stats'),
  journalList: document.getElementById('journal-list'),
  exportJournalBtn: document.getElementById('export-journal-btn'),
  importJournalInput: document.getElementById('import-journal-input'),
  printJournalBtn: document.getElementById('print-journal-btn'),

  toast: document.getElementById('toast'),
};

let toastTimeout = null;
function showToast(message) {
  els.toast.textContent = message;
  els.toast.classList.remove('hidden');
  clearTimeout(toastTimeout);
  toastTimeout = setTimeout(() => {
    els.toast.classList.add('hidden');
  }, 3400);
}

// Brewing timer instance
const brewTimer = new BrewTimer(
  {
    ring: document.getElementById('timer-ring-progress'),
    display: document.getElementById('timer-display'),
    statusText: document.getElementById('timer-status-text'),
    startBtn: document.getElementById('timer-start-btn'),
    resetBtn: document.getElementById('timer-reset-btn'),
    plusBtn: document.getElementById('timer-plus-btn'),
    soundBtn: document.getElementById('timer-sound-btn'),
    presetsWrap: document.getElementById('timer-presets'),
    specsLine: document.getElementById('timer-specs-line'),
    dosageLine: document.getElementById('timer-dosage-line'),
    waterTip: document.getElementById('timer-water-tip'),
    resteepTip: document.getElementById('timer-resteep-tip'),
  },
  () => {
    const tea = state.teasByDay.get(state.activeDay);
    showToast(`☕ ${tea ? tea.name : 'Tee'} on hautunut valmiiksi!`);
  }
);

/**
 * Computes current Helsinki calendar date (Europe/Helsinki timezone).
 */
function getHelsinkiToday() {
  const fmt = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Europe/Helsinki',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  });
  const [year, month, day] = fmt.format(new Date()).split('-').map(Number);
  return { year, month, day };
}

/**
 * Returns { maxUnlockedDay: 0..24, todayDoor: number|null, daysUntilDec1: number|null, isAfterChristmas: boolean }
 */
function getUnlockWindow() {
  if (state.mode === 'preview') {
    if (state.simDate === 'all') {
      return { maxUnlockedDay: 24, todayDoor: null, daysUntilDec1: null, isAfterChristmas: false };
    }
    if (state.simDate === 'pre') {
      return { maxUnlockedDay: 0, todayDoor: null, daysUntilDec1: 4, isAfterChristmas: false };
    }
    const sim = Number(state.simDate);
    return { maxUnlockedDay: sim, todayDoor: sim, daysUntilDec1: null, isAfterChristmas: false };
  }

  const calYear = state.teasData?.calendarYear || 2026;
  const now = getHelsinkiToday();

  if (now.year > calYear) {
    return { maxUnlockedDay: 24, todayDoor: null, daysUntilDec1: null, isAfterChristmas: true };
  }
  if (now.year < calYear || now.month < 12) {
    const targetUtc = Date.UTC(calYear, 11, 1);
    const todayUtc = Date.UTC(now.year, now.month - 1, now.day);
    const diffDays = Math.max(1, Math.round((targetUtc - todayUtc) / 86400000));
    return { maxUnlockedDay: 0, todayDoor: null, daysUntilDec1: diffDays, isAfterChristmas: false };
  }
  if (now.day >= 25) {
    return { maxUnlockedDay: 24, todayDoor: null, daysUntilDec1: null, isAfterChristmas: true };
  }
  return {
    maxUnlockedDay: now.day,
    todayDoor: now.day,
    daysUntilDec1: null,
    isAfterChristmas: false,
  };
}

function isDoorUnlocked(day) {
  return day <= getUnlockWindow().maxUnlockedDay;
}

function updateOrderToggleUI() {
  els.orderToggleLabel.textContent = state.boxOrder ? 'Järjestys 1–24' : 'Purkkijärjestys';
}

function updateJournalCountBadge() {
  const journal = loadJournal();
  const count = Object.keys(journal).length;
  els.journalCountBadge.textContent = `${count}/24`;
}

function renderTodayBanner() {
  const win = getUnlockWindow();
  const opened = loadOpenedDays();

  if (state.mode === 'preview' && state.simDate === 'all') {
    const pendingCount = [...state.teasByDay.values()].filter((t) => !t.illustrationReady).length;
    els.todayBanner.classList.remove('hidden');
    els.todayBanner.innerHTML = `
      <div class="banner-content">
        <span class="banner-eyebrow">Esikatselu · Kaikki luukut käytössä</span>
        <p class="banner-text">
          Voit avata minkä tahansa luukun 1–24 tai testata yläpalkista päivämäärälukitusta.
          ${pendingCount > 0 ? `<em>(14/24 vintage-kuvitusta valmiina; ${pendingCount} luukussa vielä väliaikainen kasvitieteellinen näytekortti.)</em>` : ''}
        </p>
      </div>
    `;
    return;
  }

  if (win.daysUntilDec1) {
    els.todayBanner.classList.remove('hidden');
    els.todayBanner.innerHTML = `
      <div class="banner-content">
        <span class="banner-eyebrow">Lähtölaskenta joulukuuhun</span>
        <p class="banner-text">
          Ensimmäinen teeluukku avautuu <strong>${win.daysUntilDec1} ${win.daysUntilDec1 === 1 ? 'päivän' : 'päivän'} päästä</strong> 1. joulukuuta.
          Sitä odotellessa voit ihailla kultaisia purkkeja ja lämmittää vedenkeittimen valmiiksi!
        </p>
      </div>
    `;
    return;
  }

  if (win.todayDoor) {
    const isOpened = opened.has(win.todayDoor);
    const tea = state.teasByDay.get(win.todayDoor);
    els.todayBanner.classList.remove('hidden');
    els.todayBanner.innerHTML = `
      <div class="banner-content">
        <span class="banner-eyebrow">Joulukuun ${win.todayDoor}. päivä</span>
        <p class="banner-text">
          ${
            isOpened && tea
              ? `Päivän tee: <strong>${tea.name}</strong> (${tea.originCountry}).`
              : `Luukku <strong>${win.todayDoor}</strong> on nyt avattavissa! Etsi kultainen purkki #${win.todayDoor} ja avaa päivän yllätys.`
          }
        </p>
      </div>
      <button type="button" id="banner-open-today-btn" class="wax-seal-btn compact">
        ${isOpened ? `Avaa luukku ${win.todayDoor}` : `Avaa päivän luukku ${win.todayDoor}`}
      </button>
    `;
    const btn = document.getElementById('banner-open-today-btn');
    if (btn) btn.addEventListener('click', () => openDayModal(win.todayDoor));
    return;
  }

  if (win.isAfterChristmas) {
    els.todayBanner.classList.remove('hidden');
    els.todayBanner.innerHTML = `
      <div class="banner-content">
        <span class="banner-eyebrow">Hyvää joulua & talven teehetkiä</span>
        <p class="banner-text">Kaikki 24 teetarinaa, kuvitusta ja omat makumuistosi säilyvät täällä avoimena teekirjana.</p>
      </div>
    `;
    return;
  }

  els.todayBanner.classList.add('hidden');
}

function renderDoorsGrid() {
  const win = getUnlockWindow();
  const opened = loadOpenedDays();
  const journal = loadJournal();
  const order = state.boxOrder ? BOX_ORDER : SEQUENTIAL_ORDER;

  const unlockedCount = win.maxUnlockedDay;
  els.calendarStatusLine.textContent =
    state.mode === 'preview' && state.simDate === 'all'
      ? '24 talvista teehetkeä · Esikatselutila'
      : unlockedCount === 0
      ? 'Avautuu 1.–24. joulukuuta · yksi peltipurkki joka aamu'
      : `${unlockedCount} / 24 luukkua avattavissa · ${opened.size} avattu`;

  els.doorsGrid.innerHTML = '';

  const showPreviewArt = state.mode === 'preview' && state.previewGallery;

  order.forEach((day) => {
    const tea = state.teasByDay.get(day);
    const unlocked = isDoorUnlocked(day);
    const isToday = win.todayDoor === day;
    const isOpened = opened.has(day) && unlocked;
    const showArtOnTile = unlocked && (isOpened || showPreviewArt);
    const entry = journal[String(day)];

    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'door-tile';
    btn.dataset.day = String(day);
    if (!unlocked) btn.classList.add('locked');
    if (unlocked) btn.classList.add('unlocked');
    if (isToday) btn.classList.add('is-today');
    if (isOpened) btn.classList.add('is-opened');
    if (showArtOnTile) btn.classList.add('has-art');

    if (showArtOnTile && tea) {
      const starsHtml =
        entry && entry.rating > 0
          ? `<span class="tile-art-stars" aria-label="${entry.rating} tähteä">${'★'.repeat(entry.rating)}</span>`
          : '';
      const todayBadge = isToday ? `<span class="tile-today-ribbon">Tänään</span>` : '';

      btn.innerHTML = `
        <div class="tile-art-wrap">
          <img class="tile-art-img" alt="" loading="lazy" />
        </div>
        <span class="tile-day-seal">${day}</span>
        ${todayBadge}
        <div class="tile-art-footer">
          <span class="tile-art-name">${tea.name}</span>
          ${starsHtml}
        </div>
      `;

      const imgEl = btn.querySelector('.tile-art-img');
      vault
        .getDayImageUrl(day)
        .then((url) => {
          if (imgEl.isConnected) {
            imgEl.src = url;
            imgEl.classList.add('loaded');
          }
        })
        .catch(() => {
          btn.classList.remove('has-art');
        });
    } else {
      let statusHtml = '';
      if (!unlocked) {
        statusHtml = `<span class="door-meta">Avautuu ${day}.12.</span>`;
      } else if (isToday) {
        statusHtml = `<span class="door-today-pill">Tänään</span>`;
      } else {
        statusHtml = `<span class="door-meta ready">Avaa luukku</span>`;
      }

      const lockIconHtml = !unlocked
        ? `<span class="door-lock-seal" aria-hidden="true">❖</span>`
        : '';

      btn.innerHTML = `
        ${DOOR_FILIGREE_SVG}
        ${lockIconHtml}
        ${getDoorMotifSvg(day)}
        <span class="door-num">${day}</span>
        ${statusHtml}
      `;
    }

    btn.setAttribute(
      'aria-label',
      unlocked
        ? `Luukku ${day}${showArtOnTile && tea ? `, ${tea.name}` : ', avattavissa'}`
        : `Luukku ${day}, lukittu ${day}. joulukuuta asti`
    );

    btn.addEventListener('click', () => {
      if (!unlocked) {
        btn.classList.remove('shake');
        void btn.offsetWidth;
        btn.classList.add('shake');
        showToast(`Malttia! Peltipurkki #${day} odottaa vielä ${day}. joulukuuta.`);
        return;
      }
      openDayModal(day);
    });

    els.doorsGrid.appendChild(btn);
  });
}

async function openDayModal(day) {
  const tea = state.teasByDay.get(day);
  if (!tea) return;

  state.activeDay = day;
  markDayOpened(day);
  renderDoorsGrid();
  renderTodayBanner();

  els.dayModal.classList.remove('hidden');
  document.body.style.overflow = 'hidden';

  // Populate text immediately
  els.modalDayEyebrow.textContent = `Joulukuun ${tea.day}. päivä · ${tea.category}`;
  els.modalTeaName.textContent = tea.name;
  els.modalTeaOrigin.textContent = `${tea.originCountry} — ${tea.originRegion}`;
  els.modalLabelQuote.textContent = `”${tea.labelSummary}”`;
  els.modalTerroir.textContent = tea.terroir;
  els.modalIngredients.textContent = tea.ingredients.join(' · ');

  els.modalLiquorSwatch.style.background = tea.liquorColor;
  els.modalLiquorName.textContent = tea.liquorName;
  els.modalCaffeinePill.textContent = `Kofeiini: ${tea.caffeine}`;

  // Flavor notes tags
  els.modalNotesTags.innerHTML = '';
  tea.tastingNotes.forEach((note) => {
    const span = document.createElement('span');
    span.className = 'note-tag';
    span.textContent = note;
    els.modalNotesTags.appendChild(span);
  });

  // Navigation buttons
  els.modalDayIndicator.textContent = `Luukku ${day} / 24`;
  const prevUnlocked = day > 1 && isDoorUnlocked(day - 1);
  const nextUnlocked = day < 24 && isDoorUnlocked(day + 1);
  els.prevDayBtn.disabled = !prevUnlocked;
  els.nextDayBtn.disabled = !nextUnlocked;

  // Configure brewing timer
  brewTimer.configure(tea);

  // Configure tasting diary
  renderDiaryControls(day);

  // Decrypt & render illustration lazily
  els.modalArtImg.classList.add('hidden');
  els.zoomArtBtn.classList.add('hidden');
  els.artLoader.classList.remove('hidden');

  const requestedDay = day;
  try {
    const imgUrl = await vault.getDayImageUrl(day);
    if (state.activeDay !== requestedDay) return;
    els.modalArtImg.src = imgUrl;
    els.modalArtImg.alt = `Luukku ${tea.day}: ${tea.name} — vintage-joulukorttikuvitus`;
    els.modalArtImg.classList.remove('hidden');
    els.zoomArtBtn.classList.remove('hidden');
    els.artLoader.classList.add('hidden');
  } catch (err) {
    if (state.activeDay !== requestedDay) return;
    els.artLoader.innerHTML = `<span>Kuvituksen purku epäonnistui: ${err.message}</span>`;
  }
}

function closeDayModal() {
  brewTimer.stop();
  els.dayModal.classList.add('hidden');
  document.body.style.overflow = '';
  state.activeDay = null;
}

function renderDiaryControls(day) {
  const entry = getJournalEntry(day);
  els.diarySaveStatus.textContent = '';

  // Stars
  els.starRating.innerHTML = '';
  for (let i = 1; i <= 5; i++) {
    const starBtn = document.createElement('button');
    starBtn.type = 'button';
    starBtn.className = 'star-btn' + (i <= entry.rating ? ' filled' : '');
    starBtn.textContent = i <= entry.rating ? '★' : '☆';
    starBtn.setAttribute('aria-label', `${i} tähteä`);
    starBtn.addEventListener('click', () => {
      saveJournalEntry(day, { rating: i });
      renderDiaryControls(day);
      renderDoorsGrid();
      updateJournalCountBadge();
      flashSaved();
    });
    els.starRating.appendChild(starBtn);
  }
  els.clearRatingBtn.classList.toggle('hidden', !entry.rating);

  // Quick impression chips
  els.impressionChips.innerHTML = '';
  const selected = new Set(entry.tags || []);
  IMPRESSION_OPTIONS.forEach((opt) => {
    const chip = document.createElement('button');
    chip.type = 'button';
    chip.className = 'impression-chip' + (selected.has(opt) ? ' active' : '');
    chip.textContent = opt;
    chip.addEventListener('click', () => {
      const current = new Set(getJournalEntry(day).tags || []);
      if (current.has(opt)) current.delete(opt);
      else current.add(opt);
      saveJournalEntry(day, { tags: [...current] });
      renderDiaryControls(day);
      updateJournalCountBadge();
      flashSaved();
    });
    els.impressionChips.appendChild(chip);
  });

  els.diaryNotesInput.value = entry.notes || '';
}

function flashSaved() {
  els.diarySaveStatus.textContent = 'Tallennettu ✓';
  clearTimeout(state.saveTimer);
  state.saveTimer = setTimeout(() => {
    els.diarySaveStatus.textContent = '';
  }, 2000);
}

function openJournalModal() {
  els.journalModal.classList.remove('hidden');
  document.body.style.overflow = 'hidden';
  renderJournalModal();
}

function closeJournalModal() {
  els.journalModal.classList.add('hidden');
  document.body.style.overflow = '';
}

function renderJournalModal() {
  const journal = loadJournal();
  const allEntries = Object.entries(journal);
  const ratedEntries = allEntries.filter(([, e]) => e.rating > 0);
  const avg = ratedEntries.length
    ? (ratedEntries.reduce((sum, [, e]) => sum + e.rating, 0) / ratedEntries.length).toFixed(1)
    : '–';

  els.journalStats.innerHTML = `
    <div class="stat-box"><strong>${allEntries.length} / 24</strong><span>merkintää</span></div>
    <div class="stat-box"><strong>${ratedEntries.length}</strong><span>arvioitua teetä</span></div>
    <div class="stat-box"><strong>${avg} ★</strong><span>keskiarvo</span></div>
  `;

  const unlockedDays = SEQUENTIAL_ORDER.filter((d) => isDoorUnlocked(d));
  let items = unlockedDays.map((day) => ({
    day,
    tea: state.teasByDay.get(day),
    entry: journal[String(day)] || null,
  }));

  if (state.journalFilter === 'rated') {
    items = items.filter((x) => x.entry && (x.entry.rating > 0 || (x.entry.notes || '').trim() || (x.entry.tags || []).length));
  } else if (state.journalFilter === 'top') {
    items = items
      .filter((x) => x.entry && x.entry.rating >= 4)
      .sort((a, b) => (b.entry.rating || 0) - (a.entry.rating || 0) || a.day - b.day);
  }

  if (items.length === 0) {
    els.journalList.innerHTML = `
      <p class="empty-journal">
        ${
          unlockedDays.length === 0
            ? 'Makupäiväkirja täyttyy sitä mukaa kun joulukuun luukut avautuvat.'
            : 'Ei vielä makumerkintöjä tällä suodattimella. Avaa päivän luukku ja anna ensimmäinen tähtiarvio!'
        }
      </p>
    `;
    return;
  }

  els.journalList.innerHTML = '';
  items.forEach(({ day, tea, entry }) => {
    const card = document.createElement('article');
    card.className = 'journal-row';
    const stars = entry?.rating
      ? `<span class="journal-stars">${'★'.repeat(entry.rating)}${'☆'.repeat(5 - entry.rating)}</span>`
      : `<span class="journal-unrated">Ei arviota vielä</span>`;
    const tagsHtml = entry?.tags?.length
      ? `<div class="journal-tags">${entry.tags.map((t) => `<span>${t}</span>`).join('')}</div>`
      : '';
    const notesHtml = entry?.notes?.trim()
      ? `<p class="journal-note-text">${escapeHtml(entry.notes.trim())}</p>`
      : '';

    card.innerHTML = `
      <div class="journal-row-head">
        <div class="journal-row-title">
          <img class="journal-thumb" alt="" loading="lazy" />
          <span class="journal-day-badge">${day}.12.</span>
          <span class="liquor-swatch small" style="background:${tea.liquorColor}"></span>
          <div>
            <h3>${tea.name}</h3>
            <p class="journal-row-sub">${tea.category} · ${tea.originCountry}</p>
          </div>
        </div>
        <div class="journal-row-right">
          ${stars}
          <button type="button" class="link-open-day">Avaa kortti →</button>
        </div>
      </div>
      ${tagsHtml}
      ${notesHtml}
    `;
    const thumbEl = card.querySelector('.journal-thumb');
    vault
      .getDayImageUrl(day)
      .then((url) => {
        if (thumbEl.isConnected) {
          thumbEl.src = url;
          thumbEl.classList.add('loaded');
        }
      })
      .catch(() => thumbEl.remove());
    card.querySelector('.link-open-day').addEventListener('click', () => {
      closeJournalModal();
      openDayModal(day);
    });
    els.journalList.appendChild(card);
  });
}

function escapeHtml(str) {
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/\n/g, '<br>');
}

async function handleUnlock(password, remember) {
  els.lockError.textContent = '';
  els.unlockBtn.disabled = true;
  els.unlockBtnLabel.textContent = 'Puretaan salausta…';

  try {
    const { mode, teasData } = await vault.unlock(password);
    state.mode = mode;
    state.teasData = teasData;
    state.teasByDay = new Map(teasData.teas.map((t) => [t.day, t]));

    if (remember) {
      localStorage.setItem(REMEMBER_PW_KEY, password);
    } else {
      localStorage.removeItem(REMEMBER_PW_KEY);
    }

    els.lockView.classList.add('hidden');
    els.calendarView.classList.remove('hidden');

    if (mode === 'preview') {
      els.previewBar.classList.remove('hidden');
      state.simDate = 'all';
      els.simDateSelect.value = 'all';
    } else {
      els.previewBar.classList.add('hidden');
    }

    els.calendarHeading.textContent = teasData.title || 'Teekalenteri';
    updateOrderToggleUI();
    updateJournalCountBadge();
    renderTodayBanner();
    renderDoorsGrid();
  } catch (err) {
    els.lockError.textContent = err.message || 'Salasana ei täsmännyt.';
    localStorage.removeItem(REMEMBER_PW_KEY);
    els.pwInput.focus();
    els.pwInput.select();
  } finally {
    els.unlockBtn.disabled = false;
    els.unlockBtnLabel.textContent = 'Avaa sinetti';
  }
}

function lockCalendar() {
  brewTimer.stop();
  closeDayModal();
  closeJournalModal();
  vault.lock();
  localStorage.removeItem(REMEMBER_PW_KEY);
  state.teasData = null;
  state.teasByDay.clear();
  els.doorsGrid.innerHTML = '';
  els.calendarView.classList.add('hidden');
  els.lockView.classList.remove('hidden');
  els.pwInput.value = '';
  els.lockError.textContent = '';
  els.pwInput.focus();
}

function wireEvents() {
  els.lockCrest.innerHTML = SPRUCE_CREST_SVG;
  if (els.headerGarland) els.headerGarland.innerHTML = HEADER_GARLAND_SVG;
  document.querySelectorAll('.board-corner').forEach((el) => {
    el.innerHTML = CORNER_FLOURISH_SVG;
  });
  initAmbientSnow(els.snowCanvas);

  els.togglePwBtn.addEventListener('click', () => {
    const isPw = els.pwInput.type === 'password';
    els.pwInput.type = isPw ? 'text' : 'password';
    els.togglePwBtn.textContent = isPw ? '🙈' : '👁';
  });

  els.unlockForm.addEventListener('submit', (e) => {
    e.preventDefault();
    handleUnlock(els.pwInput.value, els.rememberCb.checked);
  });

  if (els.previewGalleryCb) {
    els.previewGalleryCb.addEventListener('change', () => {
      state.previewGallery = els.previewGalleryCb.checked;
      renderDoorsGrid();
    });
  }

  els.simDateSelect.addEventListener('change', () => {
    state.simDate = els.simDateSelect.value;
    renderTodayBanner();
    renderDoorsGrid();
  });

  els.orderToggleBtn.addEventListener('click', () => {
    state.boxOrder = !state.boxOrder;
    localStorage.setItem(ORDER_PREF_KEY, state.boxOrder ? 'box' : 'seq');
    updateOrderToggleUI();
    renderDoorsGrid();
    showToast(
      state.boxOrder
        ? 'Luukut järjestetty fyysisen purkkilaatikon mukaan.'
        : 'Luukut järjestetty järjestykseen 1–24.'
    );
  });

  els.lockNowBtn.addEventListener('click', lockCalendar);

  // Day modal
  els.modalCloseBtn.addEventListener('click', closeDayModal);
  els.dayModal.addEventListener('click', (e) => {
    if (e.target === els.dayModal) closeDayModal();
  });

  els.prevDayBtn.addEventListener('click', () => {
    if (state.activeDay > 1 && isDoorUnlocked(state.activeDay - 1)) {
      openDayModal(state.activeDay - 1);
    }
  });
  els.nextDayBtn.addEventListener('click', () => {
    if (state.activeDay < 24 && isDoorUnlocked(state.activeDay + 1)) {
      openDayModal(state.activeDay + 1);
    }
  });

  // Lightbox zoom
  const openLightbox = () => {
    if (!els.modalArtImg.src) return;
    els.lightboxImg.src = els.modalArtImg.src;
    els.lightboxImg.alt = els.modalArtImg.alt;
    els.lightbox.classList.remove('hidden');
  };
  els.zoomArtBtn.addEventListener('click', openLightbox);
  els.modalArtImg.addEventListener('click', openLightbox);
  els.lightboxClose.addEventListener('click', () => els.lightbox.classList.add('hidden'));
  els.lightbox.addEventListener('click', (e) => {
    if (e.target === els.lightbox) els.lightbox.classList.add('hidden');
  });

  // Diary controls
  els.clearRatingBtn.addEventListener('click', () => {
    if (!state.activeDay) return;
    saveJournalEntry(state.activeDay, { rating: 0 });
    renderDiaryControls(state.activeDay);
    renderDoorsGrid();
    updateJournalCountBadge();
    flashSaved();
  });

  els.diaryNotesInput.addEventListener('input', () => {
    if (!state.activeDay) return;
    saveJournalEntry(state.activeDay, { notes: els.diaryNotesInput.value });
    updateJournalCountBadge();
    flashSaved();
  });

  // Journal modal
  els.openJournalBtn.addEventListener('click', openJournalModal);
  els.journalCloseBtn.addEventListener('click', closeJournalModal);
  els.journalModal.addEventListener('click', (e) => {
    if (e.target === els.journalModal) closeJournalModal();
  });

  document.querySelectorAll('.filter-chip').forEach((chip) => {
    chip.addEventListener('click', () => {
      document.querySelectorAll('.filter-chip').forEach((c) => c.classList.remove('active'));
      chip.classList.add('active');
      state.journalFilter = chip.dataset.filter;
      renderJournalModal();
    });
  });

  els.exportJournalBtn.addEventListener('click', () => {
    exportJournalJson();
    showToast('Makupäiväkirjan varmuuskopio ladattu.');
  });

  els.importJournalInput.addEventListener('change', async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const txt = await file.text();
      importJournalJson(txt);
      renderJournalModal();
      renderDoorsGrid();
      updateJournalCountBadge();
      showToast('Makupäiväkirja tuotu onnistuneesti!');
    } catch (err) {
      showToast(`Tuonti epäonnistui: ${err.message}`);
    } finally {
      e.target.value = '';
    }
  });

  els.printJournalBtn.addEventListener('click', () => window.print());

  // Keyboard shortcuts
  window.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') {
      if (!els.lightbox.classList.contains('hidden')) {
        els.lightbox.classList.add('hidden');
      } else if (!els.dayModal.classList.contains('hidden')) {
        closeDayModal();
      } else if (!els.journalModal.classList.contains('hidden')) {
        closeJournalModal();
      }
    }
  });

  // Auto-unlock if user opted into remembering on this device
  const savedPw = localStorage.getItem(REMEMBER_PW_KEY);
  if (savedPw) {
    els.pwInput.value = savedPw;
    handleUnlock(savedPw, true);
  }
}

wireEvents();
