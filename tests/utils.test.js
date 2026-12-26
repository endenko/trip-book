import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  TRIP_EMOJIS, STATUS_LABELS, STATUS_COLORS, genId, dateStr, addDays,
  daysBetween, tripStatus, normalizeTrip, normalizeChecklistItem, normalizeState,
  validateState, tripCount, checklistProgress, budgetProgress, budgetPercent,
  overspent, stats, searchTrips, filterTrips, sortTrips, addTrip, updateTrip,
  deleteTrip, toggleChecklist, addChecklistItem, deleteChecklistItem,
  formatDate, formatMoney,
} from '../js/utils.js';
import { SEED_TRIPS } from '../js/data.js';

test('genId unique', () => { assert.notEqual(genId('x'), genId('x')); });

test('dateStr format', () => {
  assert.equal(dateStr(new Date(2026, 11, 26)), '2026-12-26');
});

test('daysBetween counts days inclusively', () => {
  assert.equal(daysBetween('2026-12-01', '2026-12-01'), 1);
  assert.equal(daysBetween('2026-12-01', '2026-12-05'), 5);
  assert.equal(daysBetween('', ''), 0);
});

test('tripStatus derives from dates', () => {
  const today = new Date().toISOString().slice(0, 10);
  assert.equal(tripStatus({ startDate: '2020-01-01', endDate: '2020-01-05' }, today), 'completed');
  assert.equal(tripStatus({ startDate: '2099-01-01', endDate: '2099-01-05' }, today), 'upcoming');
  assert.equal(tripStatus({ startDate: '2020-01-01', endDate: '' }, today), 'ongoing');
});

test('normalizeChecklistItem requires text', () => {
  assert.equal(normalizeChecklistItem({}), null);
  const i = normalizeChecklistItem({ text: 'Buy tickets', done: true });
  assert.equal(i.text, 'Buy tickets');
  assert.equal(i.done, true);
});

test('normalizeTrip requires name', () => {
  assert.equal(normalizeTrip({}), null);
  assert.equal(normalizeTrip({ name: '  ' }), null);
  const t = normalizeTrip({ name: 'Trip', destination: 'Paris', budget: 100, spent: 50, checklist: [{ text: 'A' }] });
  assert.equal(t.name, 'Trip');
  assert.equal(t.budget, 100);
  assert.equal(t.emoji, '✈️');
});

test('normalizeState produces default', () => {
  const s = normalizeState(null);
  assert.deepEqual(s.trips, []);
  assert.equal(s.version, 1);
});

test('validateState sanitizes', () => {
  const s = validateState({ trips: [{ name: 'A', budget: -5, spent: 10, checklist: [{ text: 'x' }] }] });
  assert.equal(s.trips[0].budget, 0);
});

test('counts and stats', () => {
  const s = { version: 1, trips: [
    { name: 'A', startDate: '2020-01-01', endDate: '2020-01-05', budget: 100, spent: 90, checklist: [] },
    { name: 'B', startDate: '2099-01-01', endDate: '2099-01-05', budget: 200, spent: 50, checklist: [{ done: false }, { done: true }] },
  ]};
  assert.equal(tripCount(s), 2);
  const st = stats(s);
  assert.equal(st.total, 2);
  assert.equal(st.upcoming, 1);
  assert.equal(st.totalBudget, 300);
  assert.equal(st.totalSpent, 140);
  assert.equal(st.totalChecklist, 2);
});

test('checklistProgress', () => {
  assert.equal(checklistProgress({ checklist: [] }), 1);
  assert.equal(checklistProgress({ checklist: [{ done: true }, { done: false }] }), 0.5);
});

test('budgetProgress and percent', () => {
  assert.equal(budgetProgress({ budget: 100, spent: 50 }), 0.5);
  assert.equal(budgetPercent({ budget: 100, spent: 75 }), 75);
  assert.equal(budgetProgress({ budget: 0, spent: 10 }), 0);
});

test('overspent', () => {
  assert.equal(overspent({ budget: 100, spent: 150 }), true);
  assert.equal(overspent({ budget: 100, spent: 50 }), false);
});

test('searchTrips filters', () => {
  const s = { trips: [
    { name: 'Paris trip', destination: 'Paris', notes: '' },
    { name: 'Tokyo trip', destination: 'Tokyo', notes: '' },
  ]};
  assert.equal(searchTrips(s, 'paris').length, 1);
  assert.equal(searchTrips(s, '').length, 2);
});

test('filterTrips filters by status + query', () => {
  const today = dateStr();
  const s = { trips: [
    { name: 'Upcoming', startDate: '2099-01-01', endDate: '2099-01-05', notes: '' },
    { name: 'Ongoing', startDate: '2020-01-01', endDate: '', notes: '' },
  ]};
  assert.equal(filterTrips(s, { status: 'upcoming' }).length, 1);
  assert.equal(filterTrips(s, { status: 'completed' }).length, 0);
});

test('sortTrips', () => {
  const trips = [
    { name: 'B', startDate: '2026-01-05', budget: 100 },
    { name: 'A', startDate: '2026-01-03', budget: 300 },
    { name: 'C', startDate: '2026-01-04', budget: 200 },
  ];
  assert.equal(sortTrips(trips, 'startDate')[0].name, 'A');
  assert.equal(sortTrips(trips, 'budget')[0].name, 'A');
  assert.equal(sortTrips(trips, 'name')[0].name, 'A');
});

test('addTrip appends', () => {
  const s = addTrip({ version: 1, trips: [] }, { name: 'X', budget: 100 });
  assert.equal(s.trips.length, 1);
});

test('updateTrip patches', () => {
  const s = { version: 1, trips: [{ id: 'a', name: 'A', destination: '', emoji: '✈️', startDate: '', endDate: '', budget: 0, spent: 0, notes: '', checklist: [], createdAt: '2026-01-01T00:00:00Z', updatedAt: '2026-01-01T00:00:00Z' }] };
  const after = updateTrip(s, 'a', { name: 'B', spent: 42 });
  assert.equal(after.trips[0].name, 'B');
  assert.equal(after.trips[0].spent, 42);
});

test('deleteTrip removes', () => {
  const s = { version: 1, trips: [{ id: 'a', name: 'A' }, { id: 'b', name: 'B' }] };
  assert.equal(deleteTrip(s, 'a').trips.length, 1);
});

test('toggleChecklist flips', () => {
  const s = { version: 1, trips: [{ id: 'a', name: 'T', checklist: [{ id: 'i-1', text: 'X', done: false }] }] };
  const after = toggleChecklist(s, 'a', 'i-1');
  assert.equal(after.trips[0].checklist[0].done, true);
});

test('addChecklistItem and deleteChecklistItem', () => {
  const s = { version: 1, trips: [{ id: 'a', name: 'T', checklist: [{ id: 'i-1', text: 'X', done: false }] }] };
  const a2 = addChecklistItem(s, 'a', 'new item');
  assert.equal(a2.trips[0].checklist.length, 2);
  const a3 = deleteChecklistItem(a2, 'a', a2.trips[0].checklist[1].id);
  assert.equal(a3.trips[0].checklist.length, 1);
});

test('formatMoney', () => {
  assert.match(formatMoney(1500000), /1\.500\.000/);
  assert.match(formatMoney(0), /0/);
});

test('formatDate handles invalid', () => {
  assert.equal(formatDate(''), '—');
  assert.equal(formatDate('garbage'), '—');
});

test('seed data structure', () => {
  assert.ok(SEED_TRIPS.length >= 4);
  assert.ok(SEED_TRIPS.every(t => t.name));
});

import { daysUntil, costPerDay, exportTripMarkdown, exportAllTripsMarkdown, addSpend } from '../js/utils.js';

test('daysUntil returns signed diff', () => {
  const t = dateStr();
  assert.equal(daysUntil(dateStr(addDays(t, 5)), t), 5);
  assert.equal(daysUntil(dateStr(addDays(t, -2)), t), -2);
  assert.equal(daysUntil('', t), null);
});

test('costPerDay averages spent over days', () => {
  const trip = { startDate: '2026-12-01', endDate: '2026-12-05', spent: 100000 };
  assert.equal(costPerDay(trip), 20000);
  assert.equal(costPerDay({ startDate: '', endDate: '', spent: 100 }), 0);
});

test('exportTripMarkdown produces doc with trip fields', () => {
  const t = { name: 'Beach', emoji: '🏖️', destination: 'Nha Trang', startDate: '2026-12-31', endDate: '2027-01-05', budget: 5000000, spent: 1500000, notes: 'beach trip', checklist: [{ id: 'i-1', text: 'buy tickets', done: true }] };
  const md = exportTripMarkdown(t);
  assert.ok(md.includes('Beach'));
  assert.ok(md.includes('Nha Trang'));
  assert.ok(md.includes('[x] buy tickets'));
});

test('exportAllTripsMarkdown doc with all trips', () => {
  const s = { trips: [
    { name: 'A', emoji: '✈️', destination: 'X', startDate: '2026-12-01', endDate: '2026-12-05', budget: 100, spent: 50, notes: '', checklist: [] },
    { name: 'B', emoji: '🏔️', destination: 'Y', startDate: '2026-12-10', endDate: '2026-12-15', budget: 200, spent: 100, notes: '', checklist: [] },
  ]};
  const md = exportAllTripsMarkdown(s);
  assert.ok(md.includes('TripBook'));
  assert.ok(md.includes('A'));
  assert.ok(md.includes('B'));
  assert.equal(exportAllTripsMarkdown({ trips: [] }), '');
});

test('addSpend increases spent, clamps to non-negative', () => {
  const s = { version: 1, trips: [{ id: 'a', name: 'T', spent: 100000 }, { id: 'b', name: 'U', spent: 0 }] };
  const out = addSpend(s, 'a', 50000);
  assert.equal(out.trips[0].spent, 150000);
  const out2 = addSpend(out, 'b', -5000);
  assert.equal(out2.trips[1].spent, 0);
});
