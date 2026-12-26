# ✈️ TripBook

**Travel planner** — chuyến đi, ngân sách, itinerary, checklist.

## Tính năng

### 📊 Tổng quan
- 4 stat cards: tổng / sắp tới / đang đi / đã đi
- Budget panel: chi tiêu / ngân sách (progress bar, cảnh báo quá mức)
- Upcoming panel: chuyến sắp tới

### 🗺️ Chuyến đi
- Grid chuyến đi: emoji, tên, điểm đến, ngày, số ngày, budget progress (đỏ = quá mức), checklist progress
- Tìm kiếm + lọc theo trạng thái + sắp xếp
- Click card để sửa

### ✏️ Tạo/Sửa
- 10 emoji chọn sẵn
- Form: tên, điểm đến, ngày khởi/kết, ngân sách, đã chi, ghi chú
- Checklist: thêm / xóa / tick (progress auto-tính)

## Cấu trúc
```
trip-book/
├── index.html        # SPA 3 views (Dashboard / Trips / Form)
├── style.css         # Design system (teal + cyan theme)
├── app.js            # State, render, CRUD
├── js/
│   ├── utils.js      # Pure helpers (normalize, stats, progress)
│   └── data.js       # Seed trips (relative dates)
├── tests/            # 23 tests (node:test)
├── package.json
├── LICENSE
├── .gitignore
└── README.md
```

## Chạy test
```bash
npm test
```

**23 tests pass** ✓

## Dữ liệu localStorage
Key `trip-book:state:v1` — JSON: `{ version, trips[] }`.

## License
MIT — xem file [LICENSE](./LICENSE).
