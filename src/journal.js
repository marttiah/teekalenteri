/**
 * Tasting journal, star ratings, impression tags, and opened-door state persisted in localStorage.
 */

const JOURNAL_KEY = 'teekalenteri_journal_v1';
const OPENED_KEY = 'teekalenteri_opened_v1';

export const IMPRESSION_OPTIONS = [
  'Suosikki!',
  'Lämmittävä',
  'Kukkainen',
  'Mausteinen',
  'Pehmeä',
  'Raikas',
  'Makea',
  'Iltaan sopiva',
  'Aamun piristys',
  'Ostan lisää!',
];

export function loadJournal() {
  try {
    const raw = localStorage.getItem(JOURNAL_KEY);
    return raw ? JSON.parse(raw) : {};
  } catch {
    return {};
  }
}

export function saveJournalEntry(day, patch) {
  const all = loadJournal();
  const key = String(day);
  const prev = all[key] || { rating: 0, tags: [], notes: '', updatedAt: null };
  all[key] = {
    ...prev,
    ...patch,
    updatedAt: new Date().toISOString(),
  };
  // Remove empty entries cleanly
  const e = all[key];
  if (!e.rating && (!e.tags || e.tags.length === 0) && !(e.notes || '').trim()) {
    delete all[key];
  }
  localStorage.setItem(JOURNAL_KEY, JSON.stringify(all));
  return all;
}

export function getJournalEntry(day) {
  const all = loadJournal();
  return all[String(day)] || { rating: 0, tags: [], notes: '', updatedAt: null };
}

export function loadOpenedDays() {
  try {
    const raw = localStorage.getItem(OPENED_KEY);
    return new Set(raw ? JSON.parse(raw) : []);
  } catch {
    return new Set();
  }
}

export function markDayOpened(day) {
  const opened = loadOpenedDays();
  opened.add(Number(day));
  localStorage.setItem(OPENED_KEY, JSON.stringify([...opened].sort((a, b) => a - b)));
  return opened;
}

export function exportJournalJson() {
  const payload = {
    app: 'teekalenteri',
    exportedAt: new Date().toISOString(),
    openedDays: [...loadOpenedDays()],
    entries: loadJournal(),
  };
  const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `teekalenteri-makupaivakirja-${new Date().toISOString().slice(0, 10)}.json`;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export function importJournalJson(text) {
  const parsed = JSON.parse(text);
  if (!parsed || typeof parsed !== 'object' || !parsed.entries) {
    throw new Error('Tiedosto ei ole kelvollinen Teekalenterin varmuuskopio.');
  }
  const merged = { ...loadJournal(), ...parsed.entries };
  localStorage.setItem(JOURNAL_KEY, JSON.stringify(merged));
  if (Array.isArray(parsed.openedDays)) {
    const opened = loadOpenedDays();
    parsed.openedDays.forEach((d) => opened.add(Number(d)));
    localStorage.setItem(OPENED_KEY, JSON.stringify([...opened].sort((a, b) => a - b)));
  }
  return merged;
}
