# LensaLoka

LensaLoka adalah aplikasi web untuk mencari spot foto dan fotografer di Pangkalpinang dan sekitarnya. Spot foto dan fotografer disimpan dengan koordinat spasial, sehingga aplikasi bisa menampilkan lokasi di peta dan mencocokkan fotografer yang radius layanannya mencakup spot tersebut.

Aplikasi ini terdiri dari frontend React dan backend Express dengan database MySQL. Frontend menangani peta, direktori, detail spot, dan proses booking. Backend menyediakan API untuk data spot, fotografer, ulasan, dan permintaan booking.

## Fitur Utama

- Peta interaktif untuk melihat spot foto, titik basis fotografer, dan radius jangkauan layanan.
- Pencarian dan filter spot berdasarkan kategori, izin lokasi, waktu cahaya, serta tipe layanan fotografer.
- Panel daftar spot yang dapat dilipat agar peta tetap lega ketika detail spot sedang dibuka.
- Detail spot berisi tiket masuk, akses kendaraan, fasilitas, catatan izin, ulasan, dan fotografer yang menjangkau lokasi.
- Direktori fotografer dengan badge tipe layanan, radius jangkauan, tarif, keahlian, dan portofolio.
- Booking melalui WhatsApp yang tercatat di riwayat booking, termasuk perubahan status dan ulasan setelah sesi.
- Panel fotografer untuk mengatur profil, tipe layanan, titik basis, radius, ketersediaan, keahlian, dan portofolio.
- Autentikasi JWT dengan peran user, photographer, dan admin.

## Teknologi

Frontend:
- React 18
- Vite 5
- Tailwind CSS 3
- React Leaflet 4 dan Leaflet 1.9
- Axios
- lucide-react

Backend:
- Node.js dan Express 4
- MySQL 8 dengan tipe spasial (`POINT`, SRID 4326)
- mysql2/promise
- JSON Web Token dan bcryptjs
- dotenv dan cors

## Struktur Folder

```text
lensaloka/
├── backend/
│   ├── config/              # Koneksi database
│   ├── controllers/         # Logika API
│   ├── middleware/          # Autentikasi JWT dan role
│   ├── migrations/          # Migrasi skema Sprint 1 & perbaikan data Sprint 3
│   ├── routes/              # Definisi endpoint
│   ├── seed-lensaloka.js    # Data contoh tambahan (opsional)
│   ├── server.js            # Entry point backend
│   └── .env.example
├── database/
│   └── db_fotografer_spot_foto.sql
├── frontend/
│   ├── src/
│   │   ├── components/      # Navbar, drawer, modal, toast, ikon peta
│   │   ├── context/         # AuthContext
│   │   ├── pages/           # Peta, direktori, riwayat, panel fotografer
│   │   ├── services/        # Klien API Axios
│   │   ├── utils/           # Formatter dan helper
│   │   ├── App.jsx
│   │   └── main.jsx
│   ├── .env.example
│   └── package.json
├── .gitignore
└── README.md
```

## Menjalankan Proyek

### 1. Prasyarat

- Node.js 18 atau lebih baru
- MySQL 8 (bisa memakai Laragon, XAMPP, atau instalasi MySQL sendiri)
- npm

### 2. Import Database

Buka phpMyAdmin, lalu import file `database/db_fotografer_spot_foto.sql`. File tersebut sudah membuat database `db_fotografer_spot_foto` beserta tabel, view, dan data contoh.

Alternatif lewat terminal:

```bash
mysql -u root -p
```

Setelah masuk ke MySQL:

```sql
SOURCE C:/laragon/www/lensaloka/database/db_fotografer_spot_foto.sql;
```

Sesuaikan path dengan lokasi proyek.

### 3. Jalankan Migrasi

File SQL utama sudah memuat skema dan data terbaru, jadi langkah ini hanya diperlukan jika memakai dump lama atau ingin memastikan perbaikan data Sprint 3 diterapkan ulang. Semua script migrasi bersifat idempotent dan aman dijalankan berkali-kali.

Dari folder `backend`:

```bash
node migrations/2026-12-06-sprint1-schema.js
node migrations/2026-12-07-sprint3-data-fix.js
```

- `2026-12-06-sprint1-schema.js` melengkapi kolom, view, dan konstrain spasial Sprint 1.
- `2026-12-07-sprint3-data-fix.js` menormalkan nomor WhatsApp (`08...` menjadi `628...`) pada `users.phone` dan `photographers.business_whatsapp`, lalu memperbaiki URL gambar portofolio yang rusak atau tidak standar.

### 4. Konfigurasi Environment

Backend:

```bash
cd backend
copy .env.example .env
```

Isi `.env` backend sesuai database lokal:

```env
PORT=5000
DB_HOST=localhost
DB_USER=root
DB_PASSWORD=
DB_NAME=db_fotografer_spot_foto
DB_PORT=3306
JWT_SECRET=lensaloka_secret_key_ganti_saat_produksi_2026
```

Frontend:

```bash
cd frontend
copy .env.example .env
```

Isi `.env` frontend:

```env
VITE_API_URL=http://localhost:5000/api
```

Di Linux atau macOS, gunakan `cp .env.example .env`.

### 5. Install Dependency

Jalankan dari root proyek:

```bash
cd backend
npm install
```

```bash
cd frontend
npm install
```

### 6. Jalankan Backend

Buka terminal dari root proyek:

```bash
cd backend
npm run dev
```

Backend berjalan di `http://localhost:5000`. Cek `http://localhost:5000/api/health` untuk memastikan koneksi database berhasil.

### 7. Jalankan Frontend

Buka terminal baru dari root proyek:

```bash
cd frontend
npm run dev
```

Buka `http://localhost:5173`.

## Akun Demo

Semua akun contoh memakai password `demo123`.

| Peran | Email | Keterangan |
| --- | --- | --- |
| Klien | rizky@example.com | Bisa membuat booking dan mengirim ulasan |
| Fotografer | lensa.merdeka@lensaloka.seed | Lensa Merdeka Studio, tipe Studio & Mobile |
| Fotografer | sudirman.frame@lensaloka.seed | Sudirman Frame Lab, tipe Studio Fisik |
| Fotografer | raka.lens@lensaloka.seed | Raka Lens Outdoor, tipe Freelance Mobile |
| Fotografer | dimas.lens@example.com | Lensa Bangka Freelance, tipe Freelance Mobile |
| Admin | admin@spotfoto.id | Akun admin untuk pengujian login |

Akun admin belum memiliki panel khusus. Akun fotografer bisa membuka menu Panel Fotografer setelah login.

## Catatan

- File `.env` tidak ikut di-commit. Gunakan `.env.example` sebagai acuan.
- Data contoh sudah tersedia di file SQL. Script `backend/seed-lensaloka.js` hanya diperlukan jika ingin menambah data contoh Sprint 1 secara terpisah.
- Nomor WhatsApp klien dan fotografer disimpan dalam format `628...` agar tautan `wa.me` langsung valid. Backend menormalkan input registrasi dan pembaruan profil secara otomatis.
- Sesi booking dapat berlangsung di spot foto atau di studio fotografer. Untuk sesi studio, `spot_id` disimpan `NULL` dan alamat studio dipakai pada pesan WhatsApp.
- Koordinat disimpan dengan SRID 4326 dalam format `POINT(latitude longitude)`. Di Leaflet, posisi marker ditulis sebagai `[latitude, longitude]`.
- Jika ada perubahan field pada controller backend, sinkronkan juga `frontend/src/services/api.js` dan komponen yang memakainya.
