// TripBook — seed trips (relative dates)
function relDate(offsetDays) {
  const d = new Date();
  d.setDate(d.getDate() + offsetDays);
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

export const SEED_TRIPS = [
  {
    id: 't-1', name: 'Kỳ nghỉ dưỡng Nha Trang', destination: 'Nha Trang, Khánh Hòa', emoji: '🏖️',
    startDate: relDate(5), endDate: relDate(10), budget: 5000000, spent: 1500000,
    notes: 'Beach trip with friends. Book resort early.',
    checklist: [
      { id: 'i-1', text: 'Đặt vé máy bay', done: true },
      { id: 'i-2', text: 'Đặt khách sạn', done: true },
      { id: 'i-3', text: 'Mua bảo hiểm', done: false },
    ],
    createdAt: '2026-12-10T08:00:00.000Z', updatedAt: '2026-12-22T10:00:00.000Z',
  },
  {
    id: 't-2', name: 'Đà Lạt cuối tuần', destination: 'Đà Lạt, Lâm Đồng', emoji: '🏔️',
    startDate: relDate(-2), endDate: relDate(1), budget: 2000000, spent: 1800000,
    notes: 'Mild weather trip',
    checklist: [
      { id: 'i-4', text: 'Đặt vé', done: true },
      { id: 'i-5', text: 'Khởi động', done: false },
    ],
    createdAt: '2026-12-15T08:00:00.000Z', updatedAt: '2026-12-26T08:00:00.000Z',
  },
  {
    id: 't-3', name: 'HN 05 năm', destination: 'Hà Nội', emoji: '🗼',
    startDate: relDate(-40), endDate: relDate(-35), budget: 3000000, spent: 3200000,
    notes: 'Birthday trip. Slightly over budget.',
    checklist: [
      { id: 'i-6', text: 'Đặt phòng', done: true },
      { id: 'i-7', text: 'Tour tham quan', done: true },
      { id: 'i-8', text: 'Giải trí', done: true },
    ],
    createdAt: '2026-10-20T08:00:00.000Z', updatedAt: '2026-11-02T10:00:00.000Z',
  },
  {
    id: 't-4', name: 'Lễ hội ẩm thực', destination: 'Hội An, Quảng Nam', emoji: '🍜',
    startDate: relDate(25), endDate: relDate(28), budget: 2800000, spent: 0,
    notes: 'Food festival',
    checklist: [
      { id: 'i-9', text: 'Mua vé', done: false },
      { id: 'i-10', text: 'Đặt phòng', done: false },
    ],
    createdAt: '2026-12-18T08:00:00.000Z', updatedAt: '2026-12-18T08:00:00.000Z',
  },
  {
    id: 't-5', name: 'Cruise biển Hawaii', destination: 'Honolulu, HI', emoji: '🌊',
    startDate: relDate(90), endDate: relDate(97), budget: 15000000, spent: 0,
    notes: 'Dream trip for 2027',
    checklist: [
      { id: 'i-11', text: 'Tiết kiệm đủ', done: false },
      { id: 'i-12', text: 'Đặt cruise', done: false },
    ],
    createdAt: '2026-12-20T08:00:00.000Z', updatedAt: '2026-12-20T08:00:00.000Z',
  },
];
