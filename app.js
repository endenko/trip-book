// TripBook — app logic
import {
  STORAGE_KEY, TRIP_EMOJIS, STATUS_LABELS, STATUS_COLORS, normalizeState,
  tripCount, tripStatus, checklistProgress, budgetPercent, overspent,
  stats, filterTrips, sortTrips, addTrip, updateTrip, deleteTrip,
  toggleChecklist, addChecklistItem, deleteChecklistItem,
  formatDate, formatMoney, daysBetween, daysUntil, costPerDay,
  exportTripMarkdown, exportAllTripsMarkdown, addSpend, genId, dateStr,
} from './js/utils.js';
import { SEED_TRIPS } from './js/data.js';

const $ = id => document.getElementById(id);

let state = load();
let editingId = null;
let selectedEmoji = '✈️';
let toastTimer = null;
let pendingChecklist = [];

function load() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return seed();
    const parsed = JSON.parse(raw);
    const normalized = normalizeState(parsed);
    if (!normalized.trips.length) return seed();
    return normalized;
  } catch {
    return seed();
  }
}

function seed() {
  const s = normalizeState({ trips: SEED_TRIPS.map(t => ({ ...t, id: t.id || genId('t') })) });
  save(s);
  return s;
}

function save(s = state) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(s));
}

function toast(msg) {
  const el = $('toast');
  el.textContent = msg;
  el.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => el.classList.remove('show'), 2200);
}

function escapeHtml(s) {
  return String(s ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
}

function setView(name) {
  document.querySelectorAll('.tab').forEach(t => t.classList.toggle('active', t.dataset.view === name));
  document.querySelectorAll('.view').forEach(v => v.classList.toggle('active', v.id === `view-${name}`));
  if (name === 'dashboard') renderDashboard();
  if (name === 'trips') renderTrips();
}

// ---------- dashboard ----------
function renderDashboard() {
  const st = stats(state);
  $('topbarStats').innerHTML = `<span class="stat-pill">✈️ <strong>${st.total}</strong> chuyến</span><span class="stat-pill">💰 <strong>${formatMoney(st.totalSpent)}</strong> đã chi</span><span class="stat-pill">⏳ <strong>${st.upcoming + st.ongoing}</strong> sắp tới</span>`;

  $('statsGrid').innerHTML = `
    <div class="stat-card"><div class="label">Tổng chuyến</div><div class="value">${st.total}</div></div>
    <div class="stat-card"><div class="label">Sắp tới</div><div class="value">${st.upcoming}</div></div>
    <div class="stat-card"><div class="label">Đang đi</div><div class="value">${st.ongoing}</div></div>
    <div class="stat-card"><div class="label">Đã đi</div><div class="value">${st.completed}</div></div>
  `;

  const pct = st.totalBudget ? Math.min(100, Math.round((st.totalSpent / st.totalBudget) * 100)) : 0;
  $('budgetPanel').innerHTML = `
    <div class="budget-row"><span>Đang chi</span><span>${formatMoney(st.totalSpent)} / ${formatMoney(st.totalBudget)} (${pct}%)</span></div>
    <div class="budget-track"><div class="budget-fill ${pct > 100 ? 'over' : ''}" style="width:${pct}%"></div></div>
    <div class="budget-sub">Còn lại ${formatMoney(st.remainingBudget)} · ${st.totalChecklist} checklist items</div>
  `;

  const upcoming = (state.trips || []).filter(t => tripStatus(t) === 'upcoming' && t.startDate).sort((a, b) => a.startDate.localeCompare(b.startDate)).slice(0, 4);
  $('upcomingPanel').innerHTML = upcoming.length
    ? upcoming.map(t => `
      <div class="upcoming-item" data-id="${t.id}">
        <div class="up-emoji">${escapeHtml(t.emoji)}</div>
        <div><div class="up-name">${escapeHtml(t.name)}</div><div class="up-detail">${escapeHtml(t.destination)} · ${formatDate(t.startDate)} → ${formatDate(t.endDate)}</div><div class="up-countdown">⏳ Còn ${daysUntil(t.startDate)} ngày</div></div>
      </div>`).join('')
    : '<div class="empty">Không có chuyến đi sắp tới</div>';
  $('upcomingPanel').querySelectorAll('.upcoming-item').forEach(el => {
    el.addEventListener('click', () => openEdit(el.dataset.id));
  });
}

// ---------- trips grid ----------
function renderTrips() {
  renderDashboard();
  const query = $('searchInput').value;
  const status = $('statusFilter').value;
  const sort = $('sortBy').value;

  let trips = filterTrips(state, { status, query });
  trips = sortTrips(trips, sort);

  $('tripsGrid').innerHTML = trips.length
    ? trips.map(t => renderTripCard(t)).join('')
    : '<div class="empty">Không có chuyến đi nào phù hợp ✈️</div>';

  $('tripsGrid').querySelectorAll('.trip-card').forEach(el => {
    el.addEventListener('click', e => {
      const act = e.target.closest('[data-action]');
      if (act && act.dataset.action === 'spend') {
        e.stopPropagation();
        state = addSpend(state, el.dataset.id, Number(act.dataset.amount) || 0);
        save();
        renderTrips();
        toast('Đã cập nhật chi tiêu 💰');
        return;
      }
      openEdit(el.dataset.id);
    });
  });
}

function renderTripCard(t) {
  const status = tripStatus(t);
  const label = STATUS_LABELS[status];
  const pct = budgetPercent(t);
  const ck = Math.round(checklistProgress(t) * 100);
  const days = daysBetween(t.startDate, t.endDate);
  return `
    <div class="trip-card" data-id="${t.id}">
      <div class="trip-head">
        <div class="trip-emoji">${escapeHtml(t.emoji)}</div>
        <div>
          <div class="trip-name">${escapeHtml(t.name)}</div>
          <div class="trip-dest">📍 ${escapeHtml(t.destination) || '—'}</div>
        </div>
        <span class="trip-status ${status}">${escapeHtml(label)}</span>
      </div>
      <div class="trip-dates">🗓️ ${formatDate(t.startDate)} → ${formatDate(t.endDate)} · ${days} ngày${
        status === 'upcoming' && daysUntil(t.startDate) !== null ? `<span class="trip-day-badge">⏳ ${daysUntil(t.startDate)} ngày</span>` : ''
      }</div>
      <div class="trip-meter">
        <label><span>💰 Chi tiêu ${overspent(t) ? '(quá mức)' : ''}</span><span>${formatMoney(t.spent)} / ${formatMoney(t.budget)} (${pct}%)</span></label>
        <div class="meter"><div class="meter-fill ${overspent(t) ? 'over' : 'accent'}" style="width:${Math.min(100, pct)}%"></div></div>
      </div>
      <div class="trip-meter">
        <label><span>✅ Checklist</span><span>${ck}% · 💵 ${formatMoney(costPerDay(t))}/ngày</span></label>
        <div class="meter"><div class="meter-fill green" style="width:${ck}%"></div></div>
      </div>
      <div class="trip-actions">
        <button class="qa-btn-50" data-action="spend" data-amount="50000">+50K</button>
        <button class="qa-btn-100" data-action="spend" data-amount="100000">+100K</button>
        <button class="qa-btn-500" data-action="spend" data-amount="500000">+500K</button>
      </div>
    </div>`;
}

// ---------- form ----------
function openEdit(id) {
  const t = state.trips.find(trip => trip.id === id);
  if (!t) return;
  editingId = id;
  selectedEmoji = t.emoji;
  setView('add');
  $('formTitle').textContent = '✏️ Sửa chuyến đi';
  $('fName').value = t.name;
  $('fDestination').value = t.destination;
  $('fStartDate').value = t.startDate || '';
  $('fEndDate').value = t.endDate || '';
  $('fBudget').value = t.budget;
  $('fSpent').value = t.spent;
  $('fNotes').value = t.notes || '';
  pendingChecklist = t.checklist.map(i => ({ ...i }));
  renderEmojiGrid();
  renderChecklistList();
  $('btnCancelEdit').style.display = '';
  $('btnDelete').style.display = '';
}

function clearForm() {
  editingId = null;
  selectedEmoji = '✈️';
  $('formTitle').textContent = '➕ Thêm chuyến đi';
  $('fName').value = '';
  $('fDestination').value = '';
  $('fStartDate').value = dateStr();
  $('fEndDate').value = '';
  $('fBudget').value = 3000000;
  $('fSpent').value = 0;
  $('fNotes').value = '';
  pendingChecklist = [];
  renderEmojiGrid();
  renderChecklistList();
  $('btnCancelEdit').style.display = 'none';
  $('btnDelete').style.display = 'none';
}

function renderEmojiGrid() {
  $('emojiGrid').innerHTML = TRIP_EMOJIS.map(e => `
    <button type="button" class="emoji-btn ${e === selectedEmoji ? 'active' : ''}" data-emoji="${e}">${e}</button>
  `).join('');
  $('emojiGrid').querySelectorAll('.emoji-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      selectedEmoji = btn.dataset.emoji;
      renderEmojiGrid();
    });
  });
}

function renderChecklistList() {
  $('checklistList').innerHTML = pendingChecklist.length
    ? pendingChecklist.map((i, idx) => `
      <li data-index="${idx}">
        <input type="checkbox" ${i.done ? 'checked' : ''} data-action="toggle" data-index="${idx}">
        <span class="chk-text ${i.done ? 'done' : ''}">${escapeHtml(i.text)}</span>
        <button type="button" class="chk-del" data-action="del" data-index="${idx}">✕</button>
      </li>`).join('')
    : '<li class="empty">Chưa có item</li>';
  $('checklistCount').textContent = pendingChecklist.length;
  $('checklistList').querySelectorAll('[data-action="toggle"]').forEach(cb => {
    cb.addEventListener('change', e => {
      pendingChecklist[Number(e.target.dataset.index)].done = e.target.checked;
      renderChecklistList();
    });
  });
  $('checklistList').querySelectorAll('[data-action="del"]').forEach(btn => {
    btn.addEventListener('click', e => {
      pendingChecklist.splice(Number(e.target.dataset.index), 1);
      renderChecklistList();
    });
  });
}

function addChecklistItemFromInput() {
  const text = $('fChecklist').value.trim();
  if (!text || pendingChecklist.length >= 30) return;
  pendingChecklist.push({ id: genId('i'), text, done: false });
  $('fChecklist').value = '';
  renderChecklistList();
}

function downloadMarkdown(filename, content) {
  const blob = new Blob([content], { type: 'text/markdown' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

function exportAll() {
  const md = exportAllTripsMarkdown(state);
  if (!md) { toast('Không có chuyến đi nào để xuất'); return; }
  downloadMarkdown(`trip-book-export-${new Date().toISOString().slice(0, 10)}.md`, md);
  toast('Đã xuất kế hoạch 📤');
}

// ---------- form ----------
function submitForm(e) {
  e.preventDefault();
  const name = $('fName').value.trim();
  if (!name) { toast('Thiếu tên chuyến'); return; }
  const data = {
    name,
    destination: $('fDestination').value.trim(),
    emoji: selectedEmoji,
    startDate: $('fStartDate').value,
    endDate: $('fEndDate').value,
    budget: Number($('fBudget').value) || 0,
    spent: Number($('fSpent').value) || 0,
    notes: $('fNotes').value,
    checklist: pendingChecklist.map(i => ({ id: i.id, text: i.text, done: i.done })),
  };
  if (editingId) {
    state = updateTrip(state, editingId, data);
    toast('Đã cập nhật chuyến đi ✈️');
  } else {
    state = addTrip(state, data);
    toast('Đã thêm chuyến đi mới ✈️');
  }
  save();
  clearForm();
  setView('trips');
}

function deleteTripClick() {
  if (!editingId) return;
  state = deleteTrip(state, editingId);
  save();
  toast('Đã xóa chuyến đi');
  clearForm();
  setView('trips');
}

document.addEventListener('DOMContentLoaded', () => {
  document.querySelectorAll('.tab').forEach(t => {
    t.addEventListener('click', () => {
      const view = t.dataset.view;
      if (view === 'add' && !editingId) clearForm();
      setView(view);
    });
  });
  $('searchInput').addEventListener('input', renderTrips);
  $('statusFilter').addEventListener('change', renderTrips);
  $('sortBy').addEventListener('change', renderTrips);
  $('tripForm').addEventListener('submit', submitForm);
  $('btnCancelEdit').addEventListener('click', () => { clearForm(); setView('trips'); });
  $('btnDelete').addEventListener('click', deleteTripClick);
  $('btnExport').addEventListener('click', exportAll);
  $('btnAddChecklist').addEventListener('click', addChecklistItemFromInput);
  $('fChecklist').addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); addChecklistItemFromInput(); } });
  clearForm();
  renderDashboard();
});
