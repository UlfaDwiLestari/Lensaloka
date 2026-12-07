const mysql = require('mysql2/promise');
require('dotenv').config();

const BROKEN_UNSPLASH_IDS = {
  'photo-1523050854058-8df90110c9f1': 'photo-1541339907198-e08756dedf3f'
};

const WISUDA_TAMAN_MERDEKA_IMAGE = 'photo-1523240795612-9a054b0db644';

const FALLBACK_IMAGES = [
  'https://images.unsplash.com/photo-1523240795612-9a054b0db644?w=1200&q=80&auto=format&fit=crop',
  'https://images.unsplash.com/photo-1541339907198-e08756dedf3f?w=1200&q=80&auto=format&fit=crop',
  'https://images.unsplash.com/photo-1519741497674-611481863552?w=1200&q=80&auto=format&fit=crop',
  'https://images.unsplash.com/photo-1509042239860-f550ce710b93?w=1200&q=80&auto=format&fit=crop',
  'https://images.unsplash.com/photo-1474552226712-ac0f0961a954?w=1200&q=80&auto=format&fit=crop'
];

const UNSPLASH_QUERY = '?w=1200&q=80&auto=format&fit=crop';

function normalizeWhatsApp(rawPhone) {
  const digits = String(rawPhone || '').replace(/\D/g, '');
  if (!digits) return '';
  if (digits.startsWith('0')) {
    return `62${digits.slice(1)}`;
  }
  if (digits.startsWith('62')) {
    return digits;
  }
  return `62${digits}`;
}

function extractUnsplashPhotoId(rawUrl) {
  const raw = String(rawUrl || '').trim();
  const match = raw.match(/images\.unsplash\.com\/(photo-[A-Za-z0-9-]+)/);
  return match ? match[1] : null;
}

function buildPortfolioImageUrl(row) {
  let photoId = extractUnsplashPhotoId(row.photo_url);

  if (row.title === 'Sesi Wisuda Outdoor Taman Merdeka') {
    photoId = WISUDA_TAMAN_MERDEKA_IMAGE;
  } else if (photoId && BROKEN_UNSPLASH_IDS[photoId]) {
    photoId = BROKEN_UNSPLASH_IDS[photoId];
  }

  if (!photoId) {
    return FALLBACK_IMAGES[Number(row.portfolio_id) % FALLBACK_IMAGES.length];
  }

  return `https://images.unsplash.com/${photoId}${UNSPLASH_QUERY}`;
}

async function verifyImageUrl(url) {
  if (!url) return { status: 0, ok: false };
  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 10000);
    const response = await fetch(url, {
      method: 'GET',
      headers: { Range: 'bytes=0-1023' },
      signal: controller.signal
    });
    clearTimeout(timer);
    return { status: response.status, ok: response.status < 400 };
  } catch {
    return { status: 0, ok: false };
  }
}

async function migrate() {
  const conn = await mysql.createConnection({
    host: process.env.DB_HOST || 'localhost',
    user: process.env.DB_USER || 'root',
    password: process.env.DB_PASSWORD || '',
    database: process.env.DB_NAME || 'db_fotografer_spot_foto',
    port: Number(process.env.DB_PORT) || 3306
  });

  try {
    console.log('[sprint3-fix] Connected to', process.env.DB_NAME || 'db_fotografer_spot_foto');

    // 1) Normalize users.phone
    const [users] = await conn.query(
      "SELECT user_id, phone FROM users WHERE phone IS NOT NULL AND phone <> ''"
    );
    let userUpdates = 0;
    for (const user of users) {
      const normalized = normalizeWhatsApp(user.phone);
      if (normalized && normalized !== user.phone) {
        await conn.query('UPDATE users SET phone = ? WHERE user_id = ?', [
          normalized,
          user.user_id
        ]);
        userUpdates += 1;
      }
    }
    console.log(`[sprint3-fix] users.phone normalized: ${userUpdates} row(s)`);

    // 2) Normalize photographers.business_whatsapp
    const [photographers] = await conn.query(
      "SELECT photographer_id, business_whatsapp FROM photographers WHERE business_whatsapp IS NOT NULL AND business_whatsapp <> ''"
    );
    let photographerUpdates = 0;
    for (const photographer of photographers) {
      const normalized = normalizeWhatsApp(photographer.business_whatsapp);
      if (normalized && normalized !== photographer.business_whatsapp) {
        await conn.query('UPDATE photographers SET business_whatsapp = ? WHERE photographer_id = ?', [
          normalized,
          photographer.photographer_id
        ]);
        photographerUpdates += 1;
      }
    }
    console.log(`[sprint3-fix] photographers.business_whatsapp normalized: ${photographerUpdates} row(s)`);

    // 3) Repair and standardize portfolio image URLs
    const [portfolios] = await conn.query(
      'SELECT portfolio_id, title, photo_url FROM portfolios ORDER BY portfolio_id'
    );

    let portfolioUpdates = 0;
    for (const portfolio of portfolios) {
      const nextUrl = buildPortfolioImageUrl(portfolio);
      if (nextUrl !== portfolio.photo_url) {
        await conn.query('UPDATE portfolios SET photo_url = ? WHERE portfolio_id = ?', [
          nextUrl,
          portfolio.portfolio_id
        ]);
        portfolioUpdates += 1;
      }
    }
    console.log(`[sprint3-fix] portfolios.photo_url repaired/standardized: ${portfolioUpdates} row(s)`);

    // 4) Verify that every final image URL is reachable.
    // If a URL returns 4xx/5xx, replace it with a known-valid fallback.
    const [finalPortfolios] = await conn.query(
      'SELECT portfolio_id, title, photo_url FROM portfolios ORDER BY portfolio_id'
    );
    let fallbackUpdates = 0;
    let networkFailures = 0;

    for (const portfolio of finalPortfolios) {
      const result = await verifyImageUrl(portfolio.photo_url);
      if (result.status === 0) {
        networkFailures += 1;
        continue;
      }
      if (!result.ok) {
        const fallback = FALLBACK_IMAGES[Number(portfolio.portfolio_id) % FALLBACK_IMAGES.length];
        await conn.query('UPDATE portfolios SET photo_url = ? WHERE portfolio_id = ?', [
          fallback,
          portfolio.portfolio_id
        ]);
        fallbackUpdates += 1;
      }
    }

    console.log(`[sprint3-fix] portfolio URLs replaced by fallback: ${fallbackUpdates} row(s)`);
    if (networkFailures > 0) {
      console.warn(
        `[sprint3-fix] ${networkFailures} URL(s) could not be verified due to network errors; deterministic URLs were kept.`
      );
    }

    // 5) Final verification report
    const [phoneCheck] = await conn.query(
      "SELECT COUNT(*) AS total, SUM(phone LIKE '628%') AS normalized FROM users WHERE phone IS NOT NULL AND phone <> ''"
    );
    const [waCheck] = await conn.query(
      "SELECT COUNT(*) AS total, SUM(business_whatsapp LIKE '628%') AS normalized FROM photographers WHERE business_whatsapp IS NOT NULL AND business_whatsapp <> ''"
    );
    const [finalRows] = await conn.query(
      'SELECT portfolio_id, title, photo_url FROM portfolios ORDER BY portfolio_id'
    );

    console.log('[sprint3-fix] users.phone:', phoneCheck[0]);
    console.log('[sprint3-fix] photographers.business_whatsapp:', waCheck[0]);
    console.log('[sprint3-fix] Final portfolio URLs:');
    console.table(finalRows);

    const remainingBroken = finalRows.filter((row) =>
      String(row.photo_url || '').includes('photo-1523050854058-8df90110c9f1')
    );
    console.log('[sprint3-fix] Remaining known-broken URLs:', remainingBroken.length);
    console.log('[sprint3-fix] DONE.');
  } finally {
    await conn.end();
  }
}

migrate().catch((error) => {
  console.error('[sprint3-fix] FAILED:', error.message);
  console.error(error);
  process.exit(1);
});
