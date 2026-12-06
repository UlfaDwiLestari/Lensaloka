const mysql = require('mysql2/promise');
require('dotenv').config();

async function columnExists(conn, table, column) {
  const [rows] = await conn.query(
    `SELECT 1 FROM information_schema.COLUMNS
     WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = ? AND COLUMN_NAME = ? LIMIT 1`,
    [table, column]
  );
  return rows.length > 0;
}

async function migrate() {
  const conn = await mysql.createConnection({
    host: process.env.DB_HOST || 'localhost',
    user: process.env.DB_USER || 'root',
    password: process.env.DB_PASSWORD || '',
    database: process.env.DB_NAME || 'db_fotografer_spot_foto',
    port: Number(process.env.DB_PORT) || 3306,
    multipleStatements: true,
  });

  try {
    console.log('[migrate] Connected to', process.env.DB_NAME || 'db_fotografer_spot_foto');

    // 1) photographers.service_type
    const hasServiceType = await columnExists(conn, 'photographers', 'service_type');
    if (!hasServiceType) {
      console.log('[migrate] Adding photographers.service_type ...');
      await conn.query(
        `ALTER TABLE photographers
         ADD COLUMN service_type ENUM('studio','freelance','both') NOT NULL DEFAULT 'freelance'
         AFTER has_physical_studio`
      );
      // Backfill based on existing has_physical_studio (only at first add)
      const [r] = await conn.query(
        `UPDATE photographers
         SET service_type = CASE WHEN has_physical_studio = 1 THEN 'both' ELSE 'freelance' END`
      );
      console.log('[migrate] service_type added + backfilled rows:', r.affectedRows);
    } else {
      console.log('[migrate] photographers.service_type already exists, skip.');
    }

    // 2) booking_inquiries.session_location_type
    const hasSessionLoc = await columnExists(conn, 'booking_inquiries', 'session_location_type');
    if (!hasSessionLoc) {
      console.log('[migrate] Adding booking_inquiries.session_location_type ...');
      await conn.query(
        `ALTER TABLE booking_inquiries
         ADD COLUMN session_location_type ENUM('spot','studio') NOT NULL DEFAULT 'spot'
         AFTER spot_id`
      );
      // Backfill: existing rows with a spot_id -> 'spot', without -> 'spot' (default already)
      console.log('[migrate] session_location_type added.');
    } else {
      console.log('[migrate] booking_inquiries.session_location_type already exists, skip.');
    }

    // 3) Update view v_photographers_detail to expose service_type
    console.log('[migrate] Updating view v_photographers_detail ...');
    await conn.query(`DROP VIEW IF EXISTS v_photographers_detail`);
    await conn.query(`
      CREATE VIEW v_photographers_detail AS
      SELECT
        p.photographer_id,
        p.user_id,
        u.full_name AS owner_name,
        p.studio_name,
        p.business_whatsapp,
        p.description,
        p.price_start,
        p.price_unit,
        p.base_city,
        p.service_radius_km,
        p.has_physical_studio,
        p.service_type,
        p.studio_address,
        p.is_available,
        ST_Latitude(p.base_location)  AS latitude,
        ST_Longitude(p.base_location) AS longitude,
        GROUP_CONCAT(DISTINCT sc.category_name ORDER BY sc.category_name ASC SEPARATOR ', ') AS skills,
        COALESCE(ROUND(AVG(r.rating), 1), 0.0) AS avg_rating,
        COUNT(DISTINCT r.review_id) AS total_reviews
      FROM photographers p
      JOIN users u ON p.user_id = u.user_id
      LEFT JOIN photographer_skills ps ON p.photographer_id = ps.photographer_id
      LEFT JOIN service_categories sc ON ps.category_id = sc.category_id
      LEFT JOIN reviews r ON p.photographer_id = r.photographer_id
      GROUP BY p.photographer_id
    `);
    console.log('[migrate] View v_photographers_detail updated.');

    // Verify
    const [colsP] = await conn.query('SHOW COLUMNS FROM photographers');
    const [colsI] = await conn.query('SHOW COLUMNS FROM booking_inquiries');
    console.log('[verify] photographers columns:', colsP.map(c=>c.Field).join(', '));
    console.log('[verify] booking_inquiries columns:', colsI.map(c=>c.Field).join(', '));
    const [viewRows] = await conn.query("SHOW CREATE VIEW v_photographers_detail");
    const def = viewRows[0]['Create View'];
    console.log('[verify] view contains service_type:', def.includes('service_type'));

    console.log('[migrate] DONE.');
  } finally {
    await conn.end();
  }
}

migrate().catch((e) => {
  console.error('[migrate] FAILED:', e.message);
  console.error(e);
  process.exit(1);
});
