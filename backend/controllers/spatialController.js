const { pool } = require('../config/db');

function parseFacilities(rawFacilities) {
  if (!rawFacilities) return [];
  if (Array.isArray(rawFacilities)) return rawFacilities;
  if (typeof rawFacilities === 'string') {
    try {
      const parsed = JSON.parse(rawFacilities);
      return Array.isArray(parsed) ? parsed : [];
    } catch {
      return [];
    }
  }
  return [];
}

function formatSpotRow(row) {
  return {
    ...row,
    ticket_price: Number(row.ticket_price || 0),
    latitude: Number(row.latitude),
    longitude: Number(row.longitude),
    avg_rating: Number(row.avg_rating || 0),
    total_reviews: Number(row.total_reviews || 0),
    facilities: parseFacilities(row.facilities)
  };
}

function formatPhotographerRow(row) {
  const hasPhysical = Boolean(row.has_physical_studio);
  const serviceType =
    row.service_type || (hasPhysical ? 'both' : 'freelance');
  const radiusKm = Number(row.service_radius_km || 0);
  return {
    ...row,
    price_start: Number(row.price_start || 0),
    service_radius_km: radiusKm,
    coverage_radius_km: radiusKm, // alias backward-compatible (DB canonical column: service_radius_km)
    has_physical_studio: hasPhysical,
    service_type: serviceType,
    is_available: Boolean(row.is_available),
    latitude: Number(row.latitude),
    longitude: Number(row.longitude),
    avg_rating: Number(row.avg_rating || 0),
    total_reviews: Number(row.total_reviews || 0),
    skills_list: row.skills
      ? String(row.skills)
          .split(',')
          .map((s) => s.trim())
          .filter(Boolean)
      : []
  };
}

async function getCategories(req, res) {
  try {
    const { target_type } = req.query;
    let query = `
      SELECT category_id, category_name, target_type, icon_slug
      FROM service_categories
    `;
    const params = [];

    if (target_type && ['photographer', 'spot', 'both'].includes(target_type)) {
      query += ` WHERE target_type = ? OR target_type = 'both'`;
      params.push(target_type);
    }

    query += ' ORDER BY category_id ASC';

    const [rows] = await pool.query(query, params);
    return res.json({
      success: true,
      data: rows
    });
  } catch (error) {
    console.error('[Get Categories Error]:', error);
    return res.status(500).json({
      success: false,
      message: 'Gagal memuat daftar kategori.'
    });
  }
}

async function getSpots(req, res) {
  try {
    const { category_id, commercial_permit, best_time, search } = req.query;
    const conditions = [];
    const params = [];

    if (category_id && !Number.isNaN(Number(category_id))) {
      conditions.push('category_id = ?');
      params.push(Number(category_id));
    }

    if (
      commercial_permit &&
      ['free', 'permission_required', 'paid_permit'].includes(commercial_permit)
    ) {
      conditions.push('commercial_permit = ?');
      params.push(commercial_permit);
    }

    if (best_time && ['morning', 'afternoon', 'night', 'anytime'].includes(best_time)) {
      conditions.push('best_time = ?');
      params.push(best_time);
    }

    if (search && String(search).trim() !== '') {
      const keyword = `%${String(search).trim()}%`;
      conditions.push(
        '(spot_name LIKE ? OR address LIKE ? OR description LIKE ? OR category_name LIKE ?)'
      );
      params.push(keyword, keyword, keyword, keyword);
    }

    let query = 'SELECT * FROM v_photo_spots_detail';
    if (conditions.length > 0) {
      query += ` WHERE ${conditions.join(' AND ')}`;
    }
    query += ' ORDER BY avg_rating DESC, total_reviews DESC, spot_id ASC';

    const [rows] = await pool.query(query, params);
    const formatted = rows.map(formatSpotRow);

    return res.json({
      success: true,
      data: formatted
    });
  } catch (error) {
    console.error('[Get Spots Error]:', error);
    return res.status(500).json({
      success: false,
      message: 'Gagal memuat data spot foto.'
    });
  }
}

async function getSpotById(req, res) {
  try {
    const spotId = Number(req.params.id);
    if (!Number.isInteger(spotId) || spotId <= 0) {
      return res.status(400).json({
        success: false,
        message: 'ID spot foto tidak valid.'
      });
    }

    const [rows] = await pool.query(
      'SELECT * FROM v_photo_spots_detail WHERE spot_id = ? LIMIT 1',
      [spotId]
    );

    if (rows.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'Spot foto tidak ditemukan.'
      });
    }

    return res.json({
      success: true,
      data: formatSpotRow(rows[0])
    });
  } catch (error) {
    console.error('[Get Spot By Id Error]:', error);
    return res.status(500).json({
      success: false,
      message: 'Gagal memuat detail spot foto.'
    });
  }
}

async function matchPhotographersForSpot(req, res) {
  try {
    const spotId = Number(req.params.id);
    if (!Number.isInteger(spotId) || spotId <= 0) {
      return res.status(400).json({
        success: false,
        message: 'ID spot foto tidak valid.'
      });
    }

    const [spotRows] = await pool.query(
      'SELECT * FROM v_photo_spots_detail WHERE spot_id = ? LIMIT 1',
      [spotId]
    );

    if (spotRows.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'Spot foto tidak ditemukan.'
      });
    }

    const spot = formatSpotRow(spotRows[0]);

    const [matchedRows] = await pool.query(
      `SELECT
         v.*,
         ROUND(ST_Distance_Sphere(p.base_location, s.location) / 1000, 2) AS distance_km
       FROM photographers p
       JOIN photo_spots s ON s.spot_id = ?
       JOIN v_photographers_detail v ON v.photographer_id = p.photographer_id
       WHERE p.is_available = TRUE
         AND ST_Distance_Sphere(p.base_location, s.location) <= (p.service_radius_km * 1000)
       ORDER BY distance_km ASC, v.avg_rating DESC`,
      [spotId]
    );

    const [spotPortfolios] = await pool.query(
      `SELECT
         pf.portfolio_id,
         pf.photographer_id,
         pf.spot_id,
         pf.category_id,
         pf.title,
         pf.photo_url,
         pf.description,
         pf.created_at,
         sc.category_name,
         p.studio_name
       FROM portfolios pf
       JOIN service_categories sc ON sc.category_id = pf.category_id
       JOIN photographers p ON p.photographer_id = pf.photographer_id
       WHERE pf.spot_id = ?
       ORDER BY pf.created_at DESC, pf.portfolio_id DESC`,
      [spotId]
    );

    let skillRows = [];
    if (matchedRows.length > 0) {
      const matchedIds = matchedRows.map((m) => m.photographer_id);
      const [skills] = await pool.query(
        'SELECT photographer_id, category_id FROM photographer_skills WHERE photographer_id IN (?)',
        [matchedIds]
      );
      skillRows = skills;
    }

    const photographers = matchedRows.map((row) => {
      const formatted = formatPhotographerRow(row);
      return {
        ...formatted,
        distance_km: Number(row.distance_km),
        skill_ids: skillRows
          .filter((s) => s.photographer_id === row.photographer_id)
          .map((s) => s.category_id),
        spot_portfolios: spotPortfolios.filter(
          (pf) => pf.photographer_id === row.photographer_id
        )
      };
    });

    return res.json({
      success: true,
      data: {
        spot,
        photographers,
        spot_portfolios: spotPortfolios
      }
    });
  } catch (error) {
    console.error('[Match Photographers Error]:', error);
    return res.status(500).json({
      success: false,
      message: 'Gagal mencocokkan fotografer berdasarkan jarak spasial.'
    });
  }
}

async function getPhotographers(req, res) {
  try {
    const { category_id, max_price, search, available_only, service_type } = req.query;
    const conditions = [];
    const params = [];

    if (category_id && !Number.isNaN(Number(category_id))) {
      conditions.push(
        'EXISTS (SELECT 1 FROM photographer_skills ps WHERE ps.photographer_id = v.photographer_id AND ps.category_id = ?)'
      );
      params.push(Number(category_id));
    }

    if (service_type === 'studio') {
      conditions.push("v.service_type IN ('studio', 'both')");
    } else if (service_type === 'freelance') {
      conditions.push("v.service_type IN ('freelance', 'both')");
    } else if (service_type === 'both') {
      conditions.push("v.service_type = 'both'");
    }

    if (max_price && !Number.isNaN(Number(max_price)) && Number(max_price) > 0) {
      conditions.push('v.price_start <= ?');
      params.push(Number(max_price));
    }

    if (available_only === 'true' || available_only === '1') {
      conditions.push('v.is_available = 1');
    }

    if (search && String(search).trim() !== '') {
      const keyword = `%${String(search).trim()}%`;
      conditions.push(
        '(v.studio_name LIKE ? OR v.owner_name LIKE ? OR v.base_city LIKE ? OR v.description LIKE ? OR v.skills LIKE ?)'
      );
      params.push(keyword, keyword, keyword, keyword, keyword);
    }

    let query = 'SELECT v.* FROM v_photographers_detail v';
    if (conditions.length > 0) {
      query += ` WHERE ${conditions.join(' AND ')}`;
    }
    query += ' ORDER BY v.is_available DESC, v.avg_rating DESC, v.photographer_id ASC';

    const [rows] = await pool.query(query, params);

    if (rows.length === 0) {
      return res.json({
        success: true,
        data: []
      });
    }

    const photographerIds = rows.map((r) => r.photographer_id);

    const [skillRows] = await pool.query(
      'SELECT photographer_id, category_id FROM photographer_skills WHERE photographer_id IN (?)',
      [photographerIds]
    );

    const [portfolioRows] = await pool.query(
      `SELECT
         pf.*,
         sc.category_name,
         s.spot_name
       FROM portfolios pf
       JOIN service_categories sc ON sc.category_id = pf.category_id
       LEFT JOIN photo_spots s ON s.spot_id = pf.spot_id
       WHERE pf.photographer_id IN (?)
       ORDER BY pf.created_at DESC, pf.portfolio_id DESC`,
      [photographerIds]
    );

    const formatted = rows.map((row) => {
      const base = formatPhotographerRow(row);
      return {
        ...base,
        skill_ids: skillRows
          .filter((s) => s.photographer_id === row.photographer_id)
          .map((s) => s.category_id),
        portfolios: portfolioRows.filter((pf) => pf.photographer_id === row.photographer_id)
      };
    });

    return res.json({
      success: true,
      data: formatted
    });
  } catch (error) {
    console.error('[Get Photographers Error]:', error);
    return res.status(500).json({
      success: false,
      message: 'Gagal memuat daftar fotografer.'
    });
  }
}

async function getPhotographerById(req, res) {
  try {
    const photographerId = Number(req.params.id);
    if (!Number.isInteger(photographerId) || photographerId <= 0) {
      return res.status(400).json({
        success: false,
        message: 'ID fotografer tidak valid.'
      });
    }

    const [rows] = await pool.query(
      'SELECT * FROM v_photographers_detail WHERE photographer_id = ? LIMIT 1',
      [photographerId]
    );

    if (rows.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'Profil fotografer tidak ditemukan.'
      });
    }

    const [skillRows] = await pool.query(
      'SELECT category_id FROM photographer_skills WHERE photographer_id = ?',
      [photographerId]
    );

    const [portfolioRows] = await pool.query(
      `SELECT
         pf.*,
         sc.category_name,
         s.spot_name
       FROM portfolios pf
       JOIN service_categories sc ON sc.category_id = pf.category_id
       LEFT JOIN photo_spots s ON s.spot_id = pf.spot_id
       WHERE pf.photographer_id = ?
       ORDER BY pf.created_at DESC, pf.portfolio_id DESC`,
      [photographerId]
    );

    const formatted = {
      ...formatPhotographerRow(rows[0]),
      skill_ids: skillRows.map((s) => s.category_id),
      portfolios: portfolioRows
    };

    return res.json({
      success: true,
      data: formatted
    });
  } catch (error) {
    console.error('[Get Photographer By Id Error]:', error);
    return res.status(500).json({
      success: false,
      message: 'Gagal memuat detail fotografer.'
    });
  }
}

module.exports = {
  getCategories,
  getSpots,
  getSpotById,
  matchPhotographersForSpot,
  getPhotographers,
  getPhotographerById
};
