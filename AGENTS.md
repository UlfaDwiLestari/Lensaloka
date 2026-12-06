# AGENTS.md — LensaLoka Project Guardrails

## Arsitektur & Tech Stack
- **Backend (`backend/`)**: Node.js, Express, MySQL (`mysql2/promise`) terhubung ke database `db_fotografer_spot_foto` (SRID 4326) pada `http://localhost:5000`.
- **Frontend (`frontend/`)**: React 18, Vite 5, Tailwind CSS v3, React-Leaflet pada `http://localhost:5173`.

## Peta Struktur File
- **Backend**:
  - `server.js` (entry point Express & CORS)
  - `config/db.js` (koneksi pool MySQL)
  - `middleware/authMiddleware.js` (verifikasi JWT)
  - `controllers/authController.js`, `spatialController.js`, `interactionController.js`
  - `routes/authRoutes.js`, `spatialRoutes.js`, `interactionRoutes.js`
- **Frontend**:
  - `src/services/api.js` (klien HTTP terpusat ke backend)
  - `src/context/AuthContext.jsx` (state autentikasi & role user/fotografer)
  - `src/pages/MapExplore.jsx`, `PhotographersDirectory.jsx`, `BookingHistory.jsx`, `PhotographerStudio.jsx`
  - `src/components/Navbar.jsx`, `MapIcons.js`, `SpotDetailDrawer.jsx`, `PhotographerDetailModal.jsx`, `BookingModal.jsx`, `AuthModal.jsx`, `Toast.jsx`[cite: 14, 15]

## Aturan Ketat (Jangan Dilanggar)
1. **Jangan ubah `.env` dan `package.json`** (terutama versi `postcss: ^8.4.49` dan `tailwindcss: ^3.4.10`).
2. **Konsistensi Koordinat Spasial**: Database memakai SRID 4326. Pastikan konversi koordinat antara query MySQL (`ST_X` / `ST_Y` atau `POINT`) dan format array `[lat, lng]` milik React-Leaflet selalu konsisten dan tidak terbalik.
3. **Kontrak API**: Setiap perubahan field pada controller backend wajib langsung disinkronkan dengan `frontend/src/services/api.js` serta komponen/halaman pemanggilnya.
4. **Efisiensi Edit**: Baca hanya file yang relevan dengan task. Jangan memodifikasi ulang arsitektur folder yang sudah rapi.