/**
 * LensaLoka Sprint 1 Seed (idempotent / anti-duplikat)
 * Jalankan: node backend/seed-lensaloka.js
 */
const path = require('path');
require('dotenv').config({ path: path.join(__dirname, '.env') });
const mysql = require('mysql2/promise');

const DB = {
  host: process.env.DB_HOST || 'localhost',
  user: process.env.DB_USER || 'root',
  password: process.env.DB_PASSWORD || '',
  database: process.env.DB_NAME || 'db_fotografer_spot_foto',
  port: Number(process.env.DB_PORT) || 3306,
};

// Dummy bcrypt-like hash that the app recognizes as demo (login accepts password "demo123" when hash starts with $2b$10$dummyhash)
const DUMMY_HASH = '$2b$10$dummyhashseedlensaloka000000000000000000000000000000';

function point(lat, lng) {
  // Konsisten dengan sistem: POINT(lat lng), SRID 4326
  return { lat: Number(lat), lng: Number(lng) };
}

async function ensureCategory(conn, { name, target_type, icon_slug }) {
  const [rows] = await conn.query(
    `SELECT category_id FROM service_categories WHERE category_name = ? AND target_type IN (?, 'both') LIMIT 1`,
    [name, target_type]
  );
  if (rows.length > 0) return { id: rows[0].category_id, created: false };
  const [res] = await conn.query(
    `INSERT INTO service_categories (category_name, target_type, icon_slug) VALUES (?, ?, ?)`,
    [name, target_type, icon_slug]
  );
  return { id: res.insertId, created: true };
}

async function getCategoryId(conn, name, targetTypeFallback = 'spot') {
  const [rows] = await conn.query(
    `SELECT category_id FROM service_categories WHERE category_name = ? LIMIT 1`,
    [name]
  );
  if (rows.length > 0) return rows[0].category_id;
  // fallback create
  const r = await ensureCategory(conn, { name, target_type: targetTypeFallback, icon_slug: 'camera' });
  return r.id;
}

async function ensureSpot(conn, spot) {
  const [exists] = await conn.query(
    'SELECT spot_id FROM photo_spots WHERE spot_name = ? LIMIT 1',
    [spot.spot_name]
  );
  if (exists.length > 0) {
    return { id: exists[0].spot_id, created: false, skipped: true };
  }
  const [res] = await conn.query(
    `INSERT INTO photo_spots (
      spot_name, address, category_id, description, ticket_price,
      commercial_permit, permit_notes, best_time, opening_hours, access_info, facilities, cover_image_url, location
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ST_GeomFromText(CONCAT('POINT(', ?, ' ', ?, ')'), 4326))`,
    [
      spot.spot_name,
      spot.address,
      spot.category_id,
      spot.description,
      spot.ticket_price ?? 0,
      spot.commercial_permit,
      spot.permit_notes,
      spot.best_time,
      spot.opening_hours,
      spot.access_info,
      JSON.stringify(spot.facilities || []),
      spot.cover_image_url || null,
      spot.lat,
      spot.lng,
    ]
  );
  return { id: res.insertId, created: true, skipped: false };
}

async function ensureUser(conn, user) {
  const [exists] = await conn.query('SELECT user_id FROM users WHERE email = ? LIMIT 1', [user.email]);
  if (exists.length > 0) return { id: exists[0].user_id, created: false };
  const [res] = await conn.query(
    `INSERT INTO users (full_name, email, phone, password_hash, role) VALUES (?, ?, ?, ?, ?)`,
    [user.full_name, user.email, user.phone, DUMMY_HASH, user.role || 'photographer']
  );
  return { id: res.insertId, created: true };
}

async function ensurePhotographer(conn, p) {
  // idempotent by studio_name (and also ensure user exists)
  const [exists] = await conn.query(
    'SELECT photographer_id, user_id FROM photographers WHERE studio_name = ? LIMIT 1',
    [p.studio_name]
  );
  if (exists.length > 0) {
    // make sure service_type/service_radius_km in sync for this known seed record? don't overwrite.
    return { id: exists[0].photographer_id, user_id: exists[0].user_id, created: false };
  }

  const userRes = await ensureUser(conn, p.user);
  // also guard: if user already has photographer profile, reuse it
  const [byUser] = await conn.query('SELECT photographer_id FROM photographers WHERE user_id = ? LIMIT 1', [userRes.id]);
  if (byUser.length > 0) {
    return { id: byUser[0].photographer_id, user_id: userRes.id, created: false };
  }

  const hasPhysical = p.service_type === 'studio' || p.service_type === 'both' ? 1 : 0;
  const [res] = await conn.query(
    `INSERT INTO photographers (
      user_id, studio_name, business_whatsapp, description, price_start, price_unit,
      base_city, service_radius_km, has_physical_studio, service_type, studio_address, is_available, base_location
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ST_GeomFromText(CONCAT('POINT(', ?, ' ', ?, ')'), 4326))`,
    [
      userRes.id,
      p.studio_name,
      p.business_whatsapp,
      p.description,
      p.price_start,
      p.price_unit || 'per_session',
      p.base_city,
      p.service_radius_km,
      hasPhysical,
      p.service_type,
      p.studio_address || null,
      p.is_available ?? 1,
      p.lat,
      p.lng,
    ]
  );
  return { id: res.insertId, user_id: userRes.id, created: true };
}

async function ensureSkill(conn, photographerId, categoryId) {
  await conn.query(
    `INSERT IGNORE INTO photographer_skills (photographer_id, category_id) VALUES (?, ?)`,
    [photographerId, categoryId]
  );
}

async function ensurePortfolio(conn, pf) {
  const [exists] = await conn.query(
    `SELECT portfolio_id FROM portfolios WHERE photographer_id = ? AND title = ? LIMIT 1`,
    [pf.photographer_id, pf.title]
  );
  if (exists.length > 0) return { id: exists[0].portfolio_id, created: false };
  const [res] = await conn.query(
    `INSERT INTO portfolios (photographer_id, spot_id, category_id, title, photo_url, description)
     VALUES (?, ?, ?, ?, ?, ?)`,
    [pf.photographer_id, pf.spot_id || null, pf.category_id, pf.title, pf.photo_url, pf.description || null]
  );
  return { id: res.insertId, created: true };
}

async function main() {
  const conn = await mysql.createConnection(DB);
  console.log('[seed] Connected to', DB.database);
  const summary = { categories: 0, spotsCreated: 0, spotsSkipped: 0, usersCreated: 0, photographersCreated: 0, skillsLinked: 0, portfoliosCreated: 0 };

  try {
    await conn.beginTransaction();

    // --- Categories (ensure Sejarah & Budaya exists) ---
    const sejarahCat = await ensureCategory(conn, { name: 'Sejarah & Budaya', target_type: 'spot', icon_slug: 'landmark' });
    if (sejarahCat.created) { summary.categories++; console.log('[seed] + category Sejarah & Budaya (#'+sejarahCat.id+')'); }
    const catPantai = await getCategoryId(conn, 'Pantai & Pesisir', 'spot');
    const catRuang = await getCategoryId(conn, 'Ruang Terbuka & Landmark', 'spot');
    const catAlam = await getCategoryId(conn, 'Wisata Alam & Hutan', 'spot');
    const catSejarah = sejarahCat.id;

    // --- Spots ---
    const spots = [
      {
        spot_name: 'Museum Timah Indonesia',
        address: 'Jl. Jenderal Ahmad Yani No. 179, Batin Tikal, Taman Sari, Pangkalpinang',
        category_id: catSejarah,
        description: 'Museum bersejarah yang merekam jejak industri timah Bangka Belitung. Bangunan kolonial dan koleksi artefak menjadi latar foto bernuansa heritage. Waktu terbaik: pagi (07.00-10.00) untuk cahaya lembut di fasad, atau sore (15.00-17.00) untuk nuansa hangat; hindari siang terik.',
        ticket_price: 5000,
        commercial_permit: 'paid_permit',
        permit_notes: 'Izin berbayar untuk sesi foto komersial/prewedding; konfirmasi ke pengelola museum.',
        best_time: 'morning',
        opening_hours: '08.00 - 16.00 WIB',
        access_info: 'car_accessible',
        facilities: ['Parkir', 'Toilet', 'Ruang Pamer', 'Spot Foto Indoor/Outdoor'],
        cover_image_url: 'https://images.unsplash.com/photo-1565060169194-19fabf63012c?w=1200&q=80&auto=format&fit=crop',
        lat: -2.1223, lng: 106.1132,
      },
      {
        spot_name: 'Kelenteng Kwan Tie Miau',
        address: 'Jl. Mayor Muhidin, Batin Tikal, Taman Sari, Pangkalpinang',
        category_id: catSejarah,
        description: 'Kelenteng tertua di Pangkalpinang dengan arsitektur Tionghoa klasik, ornamen merah-emas, dan detail ukiran yang fotogenik. Waktu terbaik: pagi (07.00-09.00) saat suasana tenang, atau sore (15.30-17.30) untuk cahaya hangat pada detail bangunan.',
        ticket_price: 0,
        commercial_permit: 'permission_required',
        permit_notes: 'Wajib izin pengurus kelenteng sebelum sesi foto, terutama untuk pemotretan komersial/prewedding.',
        best_time: 'morning',
        opening_hours: '07.00 - 17.00 WIB',
        access_info: 'car_accessible',
        facilities: ['Area Parkir', 'Tempat Ibadah'],
        cover_image_url: 'https://images.unsplash.com/photo-1528164344705-47542687000d?w=1200&q=80&auto=format&fit=crop',
        lat: -2.1246, lng: 106.1158,
      },
      {
        spot_name: 'Taman Dealova',
        address: 'Jl. Taman Dealova, Kacang Pedang, Gerunggang, Pangkalpinang',
        category_id: catRuang,
        description: 'Taman kota dengan ruang terbuka hijau, jalur pedestrian, dan spot santai untuk foto kasual keluarga maupun komunitas. Waktu terbaik: sore menjelang sunset (16.00-18.00) untuk cahaya keemasan dan suasana ramai yang hidup.',
        ticket_price: 0,
        commercial_permit: 'free',
        permit_notes: 'Gratis untuk sesi foto kasual; jaga kebersihan dan ketertiban area publik.',
        best_time: 'afternoon',
        opening_hours: '24 Jam',
        access_info: 'car_accessible',
        facilities: ['Parkir', 'Jogging Track', 'Bangku Taman', 'Area Bermain'],
        cover_image_url: 'https://images.unsplash.com/photo-1501854140801-50d01698950b?w=1200&q=80&auto=format&fit=crop',
        lat: -2.1268, lng: 106.1036,
      },
      {
        spot_name: 'Hutan Wisata Tua Tunu',
        address: 'Kel. Tua Tunu Indah, Kec. Gerunggang, Pangkalpinang',
        category_id: catAlam,
        description: 'Kawasan hutan kota dengan kanopi hijau dan udara sejuk, cocok untuk foto bertema alam, prewedding outdoor, maupun konten eksplorasi. Waktu terbaik: pagi (07.00-10.00) saat cahaya menembus kanopi; siang tetap teduh.',
        ticket_price: 0,
        commercial_permit: 'free',
        permit_notes: 'Gratis; tetap jaga kelestarian kawasan dan tidak merusak vegetasi.',
        best_time: 'morning',
        opening_hours: '06.00 - 18.00 WIB',
        access_info: 'short_walk_required',
        facilities: ['Area Parkir', 'Jalur Trekking', 'Gazebo'],
        cover_image_url: 'https://images.unsplash.com/photo-1441974231531-c6227db76b6e?w=1200&q=80&auto=format&fit=crop',
        lat: -2.1158, lng: 106.0772,
      },
      {
        spot_name: 'Bukit Kejora',
        address: 'Kel. Beluluk, Kec. Pangkalan Baru, Bangka Tengah',
        category_id: catAlam,
        description: 'Bukit dengan panorama perbukitan dan lanskap hijau luas, favorit untuk foto siluet dan golden hour. Waktu terbaik: sore menuju sunset (16.00-18.00) untuk cahaya keemasan dramatis.',
        ticket_price: 10000,
        commercial_permit: 'paid_permit',
        permit_notes: 'Izin berbayar/biaya retribusi lokasi untuk sesi foto komersial; konfirmasi pengelola setempat.',
        best_time: 'afternoon',
        opening_hours: '06.00 - 18.00 WIB',
        access_info: 'short_walk_required',
        facilities: ['Area Parkir', 'Gazebo', 'Spot Foto Puncak'],
        cover_image_url: 'https://images.unsplash.com/photo-1470071459604-3b5ec3a7fe05?w=1200&q=80&auto=format&fit=crop',
        lat: -2.1642, lng: 106.1425,
      },
      {
        spot_name: 'Pantai Batu Belubang',
        address: 'Desa Batu Belubang, Kec. Pangkalan Baru, Bangka Tengah',
        category_id: catPantai,
        description: 'Pantai berpasir dengan hamparan batu granit khas Bangka dan air jernih, cocok untuk foto landscape maupun portrait. Waktu terbaik: pagi (06.00-09.00) atau golden hour sore (16.00-18.00) untuk warna langit maksimal.',
        ticket_price: 0,
        commercial_permit: 'free',
        permit_notes: 'Gratis; sesi komersial besar sebaiknya koordinasi dengan perangkat desa.',
        best_time: 'morning',
        opening_hours: '24 Jam',
        access_info: 'car_accessible',
        facilities: ['Area Parkir', 'Warung'],
        cover_image_url: 'https://images.unsplash.com/photo-1507525428034-b723cf961d3e?w=1200&q=80&auto=format&fit=crop',
        lat: -2.1785, lng: 106.1852,
      },
      {
        spot_name: 'Pantai Tikus Emas',
        address: 'Desa Rebo, Kec. Sungailiat, Kab. Bangka',
        category_id: catPantai,
        description: 'Pantai berpasir putih dengan ombak tenang dan deretan pohon kelapa, populer untuk foto liburan dan prewedding. Waktu terbaik: sore menjelang sunset (15.30-18.00) saat cahaya keemasan memantul di pasir.',
        ticket_price: 10000,
        commercial_permit: 'paid_permit',
        permit_notes: 'Izin/biaya lokasi berlaku untuk pemotretan komersial/prewedding; bayar di loket masuk.',
        best_time: 'afternoon',
        opening_hours: '06.00 - 18.00 WIB',
        access_info: 'car_accessible',
        facilities: ['Parkir', 'Toilet', 'Warung Makan', 'Gazebo'],
        cover_image_url: 'https://images.unsplash.com/photo-1519046904884-53103b34b206?w=1200&q=80&auto=format&fit=crop',
        lat: -1.9254, lng: 106.1568,
      },
      // Pantai Tanjung Pesona (spot_id 6) sudah ada -> SKIP by name
      {
        spot_name: 'Pantai Tanjung Pesona',
        address: 'Desa Rambak, Kec. Sungailiat, Kab. Bangka',
        category_id: catPantai,
        description: 'Pantai resor dengan formasi batu granit besar khas Bangka dan jembatan kayu menghadap laut. Waktu terbaik: pagi (06.00-09.00) atau golden hour sore (16.00-18.00).',
        ticket_price: 15000,
        commercial_permit: 'paid_permit',
        permit_notes: 'Wajib membeli paket izin prewedding di resepsionis resor jika menggunakan kostum pengantin.',
        best_time: 'morning',
        opening_hours: '07.00 - 21.00 WIB',
        access_info: 'car_accessible',
        facilities: ['Parkir Luas', 'Toilet & Ruang Ganti', 'Restoran', 'Mushola'],
        cover_image_url: null,
        lat: -1.9062, lng: 106.1539,
      },
    ];

    const spotIdByName = {};
    for (const s of spots) {
      const r = await ensureSpot(conn, s);
      spotIdByName[s.spot_name] = r.id;
      if (r.created) { summary.spotsCreated++; console.log('[seed] + spot:', s.spot_name, '(#'+r.id+')'); }
      else { summary.spotsSkipped++; console.log('[seed] = spot skipped (exists):', s.spot_name, '(#'+r.id+')'); }
    }

    // Also fetch ids for existing spots we may reference in portfolios
    const [existingSpots] = await conn.query('SELECT spot_id, spot_name FROM photo_spots');
    for (const row of existingSpots) spotIdByName[row.spot_name] = row.spot_id;

    // --- Photographers ---
    const photographers = [
      {
        studio_name: 'Lensa Merdeka Studio',
        user: { full_name: 'Andra Wijaya', email: 'lensa.merdeka@lensaloka.seed', phone: '6281200001001' },
        business_whatsapp: '6281200001001',
        description: 'Studio foto di pusat Pangkalpinang untuk wisuda, portrait keluarga, dan pas foto formal. Tersedia sesi outdoor dengan radius layanan fleksibel.',
        price_start: 250000, price_unit: 'per_session', base_city: 'Pangkalpinang',
        service_radius_km: 15, service_type: 'both', studio_address: 'Jl. Merdeka, Pangkalpinang',
        lat: -2.1215, lng: 106.1145,
        skills: ['Wisuda & Portrait', 'Prewedding & Wedding'],
      },
      {
        studio_name: 'Sudirman Frame Lab',
        user: { full_name: 'Bima Saputra', email: 'sudirman.frame@lensaloka.seed', phone: '6281200001002' },
        business_whatsapp: '6281200001002',
        description: 'Studio khusus foto produk UMKM, katalog menu, dan kebutuhan komersial brand lokal dengan lighting terkontrol.',
        price_start: 300000, price_unit: 'per_session', base_city: 'Pangkalpinang',
        service_radius_km: 5, service_type: 'studio', studio_address: 'Jl. Jenderal Sudirman, Pangkalpinang',
        lat: -2.0985, lng: 106.1128,
        skills: ['Produk & UMKM'],
      },
      {
        studio_name: 'Koba Raya Visual Studio',
        user: { full_name: 'Citra Lestari', email: 'kobaraya.visual@lensaloka.seed', phone: '6281200001003' },
        business_whatsapp: '6281200001003',
        description: 'Studio dan tim mobile untuk prewedding, foto keluarga, dan dokumentasi acara di wilayah Pangkalpinang–Bangka Tengah.',
        price_start: 450000, price_unit: 'per_package', base_city: 'Pangkalan Baru',
        service_radius_km: 25, service_type: 'both', studio_address: 'Jl. Raya Koba, Pangkalan Baru, Bangka Tengah',
        lat: -2.1552, lng: 106.1356,
        skills: ['Prewedding & Wedding', 'Wisuda & Portrait'],
      },
      {
        studio_name: 'Pedang Cahaya Creative',
        user: { full_name: 'Dewi Anindita', email: 'pedang.cahaya@lensaloka.seed', phone: '6281200001004' },
        business_whatsapp: '6281200001004',
        description: 'Creative studio untuk yearbook sekolah, foto grup, dan sesi portrait dengan konsep fun dan rapi.',
        price_start: 200000, price_unit: 'per_session', base_city: 'Pangkalpinang',
        service_radius_km: 15, service_type: 'both', studio_address: 'Jl. Pedang, Kacang Pedang, Pangkalpinang',
        lat: -2.1285, lng: 106.1012,
        skills: ['Wisuda & Portrait', 'Event & Dokumentasi'],
      },
      {
        studio_name: 'Raka Lens Outdoor',
        user: { full_name: 'Raka Pradana', email: 'raka.lens@lensaloka.seed', phone: '6281200001005' },
        business_whatsapp: '6281200001005',
        description: 'Fotografer freelance mobile spesialis street, sesi kafe, dan golden hour pantai sekitar Pangkalpinang.',
        price_start: 175000, price_unit: 'per_session', base_city: 'Pangkalpinang',
        service_radius_km: 30, service_type: 'freelance', studio_address: null,
        lat: -2.1235, lng: 106.1120,
        skills: ['Event & Dokumentasi', 'Prewedding & Wedding'],
      },
      {
        studio_name: 'Balunijuk Grad Shoot',
        user: { full_name: 'Eko Mahendra', email: 'balunijuk.grad@lensaloka.seed', phone: '6281200001006' },
        business_whatsapp: '6281200001006',
        description: 'Fotografer freelance kampus UBB untuk wisuda, portrait outdoor, dan foto kelompok mahasiswa.',
        price_start: 150000, price_unit: 'per_session', base_city: 'Bangka',
        service_radius_km: 20, service_type: 'freelance', studio_address: null,
        lat: -2.0738, lng: 106.0825,
        skills: ['Wisuda & Portrait'],
      },
      {
        studio_name: 'Sungailiat Coastal Frame',
        user: { full_name: 'Fandi Akbar', email: 'sungailiat.coastal@lensaloka.seed', phone: '6281200001007' },
        business_whatsapp: '6281200001007',
        description: 'Fotografer freelance basis Sungailiat untuk sesi liburan pantai, couple, dan dokumentasi golden hour pesisir Bangka.',
        price_start: 225000, price_unit: 'per_session', base_city: 'Sungailiat',
        service_radius_km: 35, service_type: 'freelance', studio_address: null,
        lat: -1.8565, lng: 106.1180,
        skills: ['Prewedding & Wedding', 'Event & Dokumentasi'],
      },
    ];

    const photographerIdByName = {};
    for (const p of photographers) {
      const before = await conn.query('SELECT user_id FROM users WHERE email = ? LIMIT 1', [p.user.email]);
      const r = await ensurePhotographer(conn, p);
      photographerIdByName[p.studio_name] = r.id;
      if (r.created) {
        summary.photographersCreated++;
        if (before[0].length === 0) summary.usersCreated++; // approximate
        console.log('[seed] + photographer:', p.studio_name, '(#'+r.id+')');
      } else {
        console.log('[seed] = photographer skipped (exists):', p.studio_name, '(#'+r.id+')');
      }
      // skills
      for (const skillName of p.skills) {
        const catId = await getCategoryId(conn, skillName, 'photographer');
        await ensureSkill(conn, r.id, catId);
        summary.skillsLinked++;
      }
    }

    // --- Portfolios (min 2 per new photographer) ---
    const P = (studio, title, url, catName, spotName, desc) => ({
      photographer_id: photographerIdByName[studio],
      title, photo_url: url, category_name: catName, spot_name: spotName, description: desc,
    });

    const portfolioDefs = [
      P('Lensa Merdeka Studio', 'Portrait Wisuda Klasik Pangkalpinang',
        'https://images.unsplash.com/photo-1523050854058-8df90110c9f1?w=1200&q=80&auto=format&fit=crop',
        'Wisuda & Portrait', 'Alun-Alun Taman Merdeka', 'Sesi wisuda outdoor dengan toga di ruang terbuka hijau.'),
      P('Lensa Merdeka Studio', 'Prewedding Heritage Museum Timah',
        'https://images.unsplash.com/photo-1529636798458-92182e662485?w=1200&q=80&auto=format&fit=crop',
        'Prewedding & Wedding', 'Museum Timah Indonesia', 'Konsep prewedding bernuansa heritage di bangunan kolonial.'),

      P('Sudirman Frame Lab', 'Katalog Produk Kopi Lokal Bangka',
        'https://images.unsplash.com/photo-1509042239860-f550ce710b93?w=1200&q=80&auto=format&fit=crop',
        'Produk & UMKM', null, 'Foto produk minuman UMKM dengan setup lighting studio.'),
      P('Sudirman Frame Lab', 'Flatlay Kuliner UMKM Pangkalpinang',
        'https://images.unsplash.com/photo-1473093295043-cdd812d0e601?w=1200&q=80&auto=format&fit=crop',
        'Produk & UMKM', null, 'Sesi foto menu kuliner untuk kebutuhan katalog dan media sosial.'),

      P('Koba Raya Visual Studio', 'Prewedding Sunset Bukit Kejora',
        'https://images.unsplash.com/photo-1474552226712-ac0f0961a954?w=1200&q=80&auto=format&fit=crop',
        'Prewedding & Wedding', 'Bukit Kejora', 'Siluet pasangan saat golden hour di puncak bukit.'),
      P('Koba Raya Visual Studio', 'Family Portrait Outdoor Bangka Tengah',
        'https://images.unsplash.com/photo-1511895426328-dc8714191300?w=1200&q=80&auto=format&fit=crop',
        'Wisuda & Portrait', 'Pantai Batu Belubang', 'Foto keluarga santai dengan latar batu granit dan laut.'),

      P('Pedang Cahaya Creative', 'Yearbook Ceria SMA Pangkalpinang',
        'https://images.unsplash.com/photo-1529156069898-49953e39b3ac?w=1200&q=80&auto=format&fit=crop',
        'Wisuda & Portrait', 'Taman Dealova', 'Sesi yearbook grup dengan konsep fun di taman kota.'),
      P('Pedang Cahaya Creative', 'Dokumentasi Acara Komunitas Lokal',
        'https://images.unsplash.com/photo-1523580494863-6f3031224c94?w=1200&q=80&auto=format&fit=crop',
        'Event & Dokumentasi', 'Alun-Alun Taman Merdeka', 'Liputan acara komunitas dengan momen candid natural.'),

      P('Raka Lens Outdoor', 'Street Portrait Golden Hour Pangkalpinang',
        'https://images.unsplash.com/photo-1531746020798-e6953c6e8e04?w=1200&q=80&auto=format&fit=crop',
        'Event & Dokumentasi', 'Taman Dealova', 'Portrait outdoor dengan cahaya sore yang hangat.'),
      P('Raka Lens Outdoor', 'Couple Session Senja Tepi Pantai',
        'https://images.unsplash.com/photo-1516589178581-6cd7833ae3b2?w=1200&q=80&auto=format&fit=crop',
        'Prewedding & Wedding', 'Pantai Batu Belubang', 'Sesi couple casual memanfaatkan golden hour pesisir.'),

      P('Balunijuk Grad Shoot', 'Wisuda Outdoor Kampus UBB',
        'https://images.unsplash.com/photo-1627556704290-2b1f5853ff78?w=1200&q=80&auto=format&fit=crop',
        'Wisuda & Portrait', 'Alun-Alun Taman Merdeka', 'Foto wisuda mahasiswa dengan latar ruang terbuka hijau.'),
      P('Balunijuk Grad Shoot', 'Group Shot Wisuda Sahabat',
        'https://images.unsplash.com/photo-1523580846011-d3a5bc25702b?w=1200&q=80&auto=format&fit=crop',
        'Wisuda & Portrait', null, 'Foto grup wisuda dengan pose dinamis dan ceria.'),

      P('Sungailiat Coastal Frame', 'Golden Hour Couple Pantai Tikus Emas',
        'https://images.unsplash.com/photo-1519741497674-611481863552?w=1200&q=80&auto=format&fit=crop',
        'Prewedding & Wedding', 'Pantai Tikus Emas', 'Couple session saat matahari terbenam di pasir putih.'),
      P('Sungailiat Coastal Frame', 'Liburan Pantai Tanjung Pesona',
        'https://images.unsplash.com/photo-1506953823976-52e1fdc0149a?w=1200&q=80&auto=format&fit=crop',
        'Event & Dokumentasi', 'Pantai Tanjung Pesona', 'Dokumentasi liburan keluarga di pantai granit ikonik Sungailiat.'),
    ];

    for (const def of portfolioDefs) {
      if (!def.photographer_id) { console.log('[seed] ! skip portfolio, photographer not found:', def.title); continue; }
      const catId = await getCategoryId(conn, def.category_name, 'photographer');
      const spotId = def.spot_name ? (spotIdByName[def.spot_name] || null) : null;
      const r = await ensurePortfolio(conn, {
        photographer_id: def.photographer_id,
        spot_id: spotId,
        category_id: catId,
        title: def.title,
        photo_url: def.photo_url,
        description: def.description,
      });
      if (r.created) { summary.portfoliosCreated++; console.log('[seed] + portfolio:', def.title); }
      else { console.log('[seed] = portfolio skipped:', def.title); }
    }

    await conn.commit();
    console.log('\n[seed] SUMMARY:', JSON.stringify(summary, null, 2));
    console.log('[seed] DONE. (idempotent - aman dijalankan ulang)');
  } catch (e) {
    await conn.rollback();
    console.error('[seed] FAILED, rolled back:', e.message);
    console.error(e);
    process.exitCode = 1;
  } finally {
    await conn.end();
  }
}

main().catch((e) => { console.error(e); process.exit(1); });
