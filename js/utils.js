// TripBook — pure helpers
export const STORAGE_KEY = 'trip-book:state:v1';

export const TRIP_EMOJIS = ['✈️', '🏖️', '🏔️', '🗼', '🍜', '🏝️', '🚗', '🎒', '🎭', '🌊'];

export function genId(prefix = 't') {
  return `${prefix}-${Math.random().toString(36).slice(2, 9)}${Date.now().toString(36)}`;
}

export function dateStr(d = new Date()) {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

export function addDays(d, n) {
  const out = new Date(d);
  out.setDate(out.getDate() + n);
  return out;
}

export function daysBetween(start, end) {
  if (!start || !end) return 0;
  const d = new Date(end) - new Date(start);
  return Math.max(0, Math.round(d / 86400000) + 1);
}

export function tripStatus(trip, today = dateStr()) {
  if (!trip?.startDate) return 'upcoming';
  if (trip.endDate && trip.endDate < today) return 'completed';
  if (trip.startDate > today) return 'upcoming';
  return 'ongoing';
}

export const STATUS_LABELS = {
  upcoming: 'Sắp tới',
  ongoing: 'Đang đi',
  completed: 'Đã đi',
};

export const STATUS_COLORS = {
  upcoming: '#2563eb',
  ongoing: '#16a34a',
  completed: '#6f5a45',
};

export function normalizeTrip(raw) {
  if (!raw || typeof raw !== 'object') return null;
  const name = String(raw.name || '').trim().slice(0, 100);
  if (!name) return null;
  return {
    id: raw.id || genId('t'),
    name,
    destination: String(raw.destination || '').trim().slice(0, 80),
    emoji: String(raw.emoji || '✈️').trim().slice(0, 4) || '✈️',
    startDate: /^\d{4}-\d{2}-\d{2}$/.test(raw.startDate || '') ? raw.startDate : '',
    endDate: /^\d{4}-\d{2}-\d{2}$/.test(raw.endDate || '') ? raw.endDate : '',
    budget: Math.max(0, Math.round(Number(raw.budget) || 0)),
    spent: Math.max(0, Math.round(Number(raw.spent) || 0)),
    notes: String(raw.notes || '').trim().slice(0, 300),
    checklist: Array.isArray(raw.checklist) ? raw.checklist.map(normalizeChecklistItem).filter(Boolean).slice(0, 30) : [],
    createdAt: raw.createdAt || new Date().toISOString(),
    updatedAt: raw.updatedAt || new Date().toISOString(),
  };
}

export function normalizeChecklistItem(raw) {
  if (!raw || typeof raw !== 'object') return null;
  const text = String(raw.text || '').trim().slice(0, 120);
  if (!text) return null;
  return { id: raw.id || genId('i'), text, done: !!raw.done };
}

export function normalizeState(raw) {
  const trips = Array.isArray(raw?.trips) ? raw.trips.map(normalizeTrip).filter(Boolean) : [];
  return { version: 1, trips };
}

export function validateState(raw) {
  return normalizeState(raw);
}

export function tripCount(state) {
  return Array.isArray(state?.trips) ? state.trips.length : 0;
}

export function checklistProgress(trip) {
  if (!trip?.checklist?.length) return 1;
  const done = trip.checklist.filter(i => i.done).length;
  return done / trip.checklist.length;
}

export function budgetProgress(trip) {
  if (!trip?.budget) return 0;
  return Math.min(1, trip.spent / trip.budget);
}

export function budgetPercent(trip) {
  if (!trip?.budget) return 0;
  return Math.round((trip.spent / trip.budget) * 100);
}

export function overspent(trip) {
  return trip?.budget && trip.spent > trip.budget;
}

export function stats(state) {
  const trips = state?.trips || [];
  return {
    total: trips.length,
    upcoming: trips.filter(t => tripStatus(t) === 'upcoming').length,
    ongoing: trips.filter(t => tripStatus(t) === 'ongoing').length,
    completed: trips.filter(t => tripStatus(t) === 'completed').length,
    totalBudget: trips.reduce((s, t) => s + t.budget, 0),
    totalSpent: trips.reduce((s, t) => s + t.spent, 0),
    totalChecklist: trips.reduce((s, t) => s + t.checklist.length, 0),
    remainingBudget: trips.reduce((s, t) => s + Math.max(0, t.budget - t.spent), 0),
  };
}

export function searchTrips(state, query) {
  const q = String(query || '').trim().toLowerCase();
  if (!q) return state?.trips || [];
  return (state?.trips || []).filter(t =>
    t.name.toLowerCase().includes(q) ||
    t.destination.toLowerCase().includes(q) ||
    t.notes.toLowerCase().includes(q)
  );
}

export function filterTrips(state, { status = '', query = '' } = {}) {
  let trips = searchTrips(state, query);
  if (status) trips = trips.filter(t => tripStatus(t) === status);
  return trips;
}

export function sortTrips(trips, sort = 'startDate') {
  const out = [...(trips || [])];
  switch (sort) {
    case 'startDateDesc':
      out.sort((a, b) => (b.startDate || '').localeCompare(a.startDate || ''));
      break;
    case 'budget':
      out.sort((a, b) => b.budget - a.budget);
      break;
    case 'name':
      out.sort((a, b) => a.name.localeCompare(b.name, 'vi'));
      break;
    case 'spent':
      out.sort((a, b) => b.spent - a.spent);
      break;
    case 'startDate':
    default:
      out.sort((a, b) => (a.startDate || '').localeCompare(b.startDate || ''));
  }
  return out;
}

export function addTrip(state, trip) {
  const t = normalizeTrip({ ...trip, createdAt: new Date().toISOString(), updatedAt: new Date().toISOString() });
  if (!t) return state ?? { version: 1, trips: [] };
  return { version: 1, trips: [...(state.trips || []), t] };
}

export function updateTrip(state, id, patch) {
  const trips = (state?.trips || []).map(t => {
    if (t.id !== id) return t;
    const merged = normalizeTrip({ ...t, ...patch, updatedAt: new Date().toISOString() });
    return merged;
  }).filter(Boolean);
  return { version: 1, trips };
}

export function deleteTrip(state, id) {
  const trips = (state?.trips || []).filter(t => t.id !== id);
  return { version: 1, trips };
}

export function toggleChecklist(state, tripId, itemId) {
  const trips = (state?.trips || []).map(t => {
    if (t.id !== tripId) return t;
    const checklist = t.checklist.map(i => i.id === itemId ? { ...i, done: !i.done } : i);
    return { ...t, checklist, updatedAt: new Date().toISOString() };
  });
  return { version: 1, trips };
}

export function addChecklistItem(state, tripId, text) {
  const item = normalizeChecklistItem({ text });
  if (!item) return state;
  const trips = (state?.trips || []).map(t => t.id === tripId ? { ...t, checklist: [...t.checklist, item], updatedAt: new Date().toISOString() } : t);
  return { version: 1, trips };
}

export function deleteChecklistItem(state, tripId, itemId) {
  const trips = (state?.trips || []).map(t => t.id === tripId ? { ...t, checklist: t.checklist.filter(i => i.id !== itemId), updatedAt: new Date().toISOString() } : t);
  return { version: 1, trips };
}

export function formatDate(iso) {
  if (!iso) return '—';
  const d = new Date(iso);
  if (isNaN(d)) return '—';
  return d.toLocaleDateString('vi-VN', { day: '2-digit', month: '2-digit', year: 'numeric' });
}

export function formatMoney(n) {
  return `${Math.round(Number(n) || 0).toLocaleString('vi-VN')} ₫`;
}

// ---------- v2: countdown + export ----------
export function daysUntil(startDate, today = dateStr()) {
  if (!startDate) return null;
  const d = new Date(startDate) - new Date(today);
  return Math.round(d / 86400000);
}

export function costPerDay(trip) {
  const days = daysBetween(trip?.startDate, trip?.endDate);
  if (!days || !trip?.spent) return 0;
  return Math.round(trip.spent / days);
}

export function exportTripMarkdown(trip) {
  if (!trip) return '';
  const lines = [`# ${trip.emoji || '✈️'} ${trip.name}`, ''];
  lines.push(`- 📍 ${trip.destination || '—'}`);
  lines.push(`- 🗓️ ${trip.startDate || '—'} → ${trip.endDate || '—'} (${daysBetween(trip.startDate, trip.endDate)} ngày)`);
  lines.push(`- 💰 Ngân sách: ${formatMoney(trip.budget)} · Đã chi: ${formatMoney(trip.spent)} (${budgetPercent(trip)}%)`);
  if (trip.notes) lines.push(`- 📝 ${trip.notes}`);
  if (trip.checklist?.length) {
    lines.push('', '## Checklist');
    for (const i of trip.checklist) lines.push(`- [${i.done ? 'x' : ' '}] ${i.text}`);
  }
  return lines.join('\n');
}

export function exportAllTripsMarkdown(state) {
  const trips = [...(state?.trips || [])].sort((a, b) => (a.startDate || '9999').localeCompare(b.startDate || '9999'));
  if (!trips.length) return '';
  const lines = ['# ✈️ TripBook — Kế hoạch du lịch', '', `> ${trips.length} chuyến · ${new Date().toLocaleString('vi-VN')}`, '', '---', ''];
  for (const t of trips) {
    lines.push(exportTripMarkdown(t));
    lines.push('', '---', '');
  }
  return lines.join('\n');
}

export function addSpend(state, tripId, delta) {
  const trips = (state?.trips || []).map(t => {
    if (t.id !== tripId) return t;
    return { ...t, spent: Math.max(0, (t.spent || 0) + delta), updatedAt: new Date().toISOString() };
  });
  return { version: 1, trips };
}
