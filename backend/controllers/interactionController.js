const { pool } = require('../config/db');

function normalizeWhatsApp(rawNumber) {
  const digits = String(rawNumber || '').replace(/\D/g, '');
  if (!digits) return '';
  if (digits.startsWith('0')) {
    return `62${digits.slice(1)}`;
  }
  if (digits.startsWith('62')) {
    return digits;
  }
  return `62${digits}`;
}

function todayDateString() {
  const now = new Date();
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, '0');
  const day = String(now.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

function formatDateIndonesian(dateStr) {
  try {
    const date = new Date(dateStr);
    if (Number.isNaN(date.getTime())) return dateStr;
    return date.toLocaleDateString('id-ID', {
      day: 'numeric',
      month: 'long',
      year: 'numeric'
    });
  } catch {
    return dateStr;
  }
}

async function createInquiry(req, res) {
  try {
    const { photographer_id, spot_id, category_id, session_date, notes, session_location_type } = req.body;

    const photographerId = Number(photographer_id);
    if (!Number.isInteger(photographerId) || photographerId <= 0) {
      return res.status(400).json({
        success: false,
        message: 'Fotografer tujuan wajib dipilih.'
      });
    }

    if (!session_date || !/^\d{4}-\d{2}-\d{2}$/.test(String(session_date))) {
      return res.status(400).json({
        success: false,
        message: 'Tanggal sesi foto wajib diisi dengan format yang valid.'
      });
    }

    if (String(session_date) < todayDateString()) {
      return res.status(400).json({
        success: false,
        message: 'Tanggal sesi tidak boleh tanggal yang sudah lewat.'
      });
    }

    const [photographerRows] = await pool.query(
      `SELECT p.photographer_id, p.user_id, p.studio_name, p.business_whatsapp, p.studio_address, u.full_name AS owner_name
       FROM photographers p
       JOIN users u ON u.user_id = p.user_id
       WHERE p.photographer_id = ?
       LIMIT 1`,
      [photographerId]
    );

    if (photographerRows.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'Fotografer tidak ditemukan.'
      });
    }

    const photographer = photographerRows[0];

    if (photographer.user_id === req.user.user_id) {
      return res.status(403).json({
        success: false,
        message: 'Anda tidak dapat memesan profil fotografer milik sendiri.'
      });
    }

    const isStudioRequested = session_location_type === 'studio';
    let resolvedSpotId = null;
    let spotName = null;
    if (!isStudioRequested && spot_id !== undefined && spot_id !== null && spot_id !== '') {
      const parsedSpotId = Number(spot_id);
      if (!Number.isInteger(parsedSpotId) || parsedSpotId <= 0) {
        return res.status(400).json({
          success: false,
          message: 'Spot foto yang dipilih tidak valid.'
        });
      }
      const [spotRows] = await pool.query(
        'SELECT spot_id, spot_name FROM photo_spots WHERE spot_id = ? LIMIT 1',
        [parsedSpotId]
      );
      if (spotRows.length === 0) {
        return res.status(404).json({
          success: false,
          message: 'Spot foto tidak ditemukan.'
        });
      }
      resolvedSpotId = spotRows[0].spot_id;
      spotName = spotRows[0].spot_name;
    }

    let resolvedCategoryId = null;
    let categoryName = null;
    if (category_id !== undefined && category_id !== null && category_id !== '') {
      const parsedCategoryId = Number(category_id);
      if (!Number.isInteger(parsedCategoryId) || parsedCategoryId <= 0) {
        return res.status(400).json({
          success: false,
          message: 'Kategori sesi foto tidak valid.'
        });
      }
      const [catRows] = await pool.query(
        'SELECT category_id, category_name FROM service_categories WHERE category_id = ? LIMIT 1',
        [parsedCategoryId]
      );
      if (catRows.length === 0) {
        return res.status(404).json({
          success: false,
          message: 'Kategori layanan tidak ditemukan.'
        });
      }
      resolvedCategoryId = catRows[0].category_id;
      categoryName = catRows[0].category_name;
    }

    const cleanNotes = notes ? String(notes).trim() : null;
    const allowedLocationTypes = ['spot', 'studio'];
    const safeSessionLocationType = allowedLocationTypes.includes(session_location_type)
      ? session_location_type
      : (resolvedSpotId ? 'spot' : 'studio');

    if (safeSessionLocationType === 'studio') {
      resolvedSpotId = null;
      spotName = null;
    }

    const [insertResult] = await pool.query(
      `INSERT INTO booking_inquiries (
        user_id,
        photographer_id,
        spot_id,
        session_location_type,
        category_id,
        session_date,
        notes,
        status
      ) VALUES (?, ?, ?, ?, ?, ?, ?, 'contacted')`,
      [
        req.user.user_id,
        photographerId,
        resolvedSpotId,
        safeSessionLocationType,
        resolvedCategoryId,
        String(session_date),
        cleanNotes
      ]
    );

    const [createdRows] = await pool.query(
      `SELECT
         bi.*,
         p.studio_name,
         p.business_whatsapp,
         s.spot_name,
         sc.category_name
       FROM booking_inquiries bi
       JOIN photographers p ON p.photographer_id = bi.photographer_id
       LEFT JOIN photo_spots s ON s.spot_id = bi.spot_id
       LEFT JOIN service_categories sc ON sc.category_id = bi.category_id
       WHERE bi.inquiry_id = ?
       LIMIT 1`,
      [insertResult.insertId]
    );

    const waPhone = normalizeWhatsApp(photographer.business_whatsapp);
    const formattedDate = formatDateIndonesian(session_date);
    const studioLabel = photographer.studio_address
      ? `di studio Anda (${photographer.studio_address})`
      : 'di studio Anda';
    const locationLabel =
      safeSessionLocationType === 'studio'
        ? studioLabel
        : (spotName ? `di lokasi *${spotName}*` : 'di lokasi outdoor');

    const messageLines = [
      `Halo ${photographer.studio_name}, saya ${req.user.full_name} dari LensaLoka.`,
      `Saya ingin menanyakan ketersediaan jadwal sesi foto pada tanggal *${formattedDate}* ` +
        locationLabel +
        (categoryName ? ` untuk kategori *${categoryName}*` : '') +
        '.'
    ];
    if (cleanNotes) {
      messageLines.push(`Catatan tambahan: ${cleanNotes}`);
    }
    messageLines.push('Mohon informasinya ya, terima kasih!');

    const whatsappUrl = `https://wa.me/${waPhone}?text=${encodeURIComponent(
      messageLines.join('\n')
    )}`;

    return res.status(201).json({
      success: true,
      data: {
        inquiry: createdRows[0],
        whatsapp_url: whatsappUrl
      },
      message: 'Permintaan booking berhasil dicatat dan siap dilanjutkan ke WhatsApp.'
    });
  } catch (error) {
    console.error('[Create Inquiry Error]:', error);
    return res.status(500).json({
      success: false,
      message: 'Gagal menyimpan permintaan booking.'
    });
  }
}

async function getMyInquiries(req, res) {
  try {
    const [rows] = await pool.query(
      `SELECT
         bi.*,
         p.studio_name,
         p.business_whatsapp,
         p.base_city,
         p.user_id AS photographer_user_id,
         pu.full_name AS photographer_owner_name,
         cu.full_name AS client_name,
         cu.phone AS client_phone,
         cu.email AS client_email,
         s.spot_name,
         s.address AS spot_address,
         sc.category_name,
         CASE
           WHEN p.user_id = ? THEN 'incoming'
           ELSE 'outgoing'
         END AS direction
       FROM booking_inquiries bi
       JOIN photographers p ON p.photographer_id = bi.photographer_id
       JOIN users pu ON pu.user_id = p.user_id
       JOIN users cu ON cu.user_id = bi.user_id
       LEFT JOIN photo_spots s ON s.spot_id = bi.spot_id
       LEFT JOIN service_categories sc ON sc.category_id = bi.category_id
       WHERE bi.user_id = ? OR p.user_id = ?
       ORDER BY bi.created_at DESC, bi.inquiry_id DESC`,
      [req.user.user_id, req.user.user_id, req.user.user_id]
    );

    return res.json({
      success: true,
      data: rows
    });
  } catch (error) {
    console.error('[Get My Inquiries Error]:', error);
    return res.status(500).json({
      success: false,
      message: 'Gagal memuat riwayat booking.'
    });
  }
}

async function updateInquiryStatus(req, res) {
  try {
    const inquiryId = Number(req.params.id);
    const { status } = req.body;
    const validStatuses = ['contacted', 'confirmed', 'completed', 'cancelled'];

    if (!Number.isInteger(inquiryId) || inquiryId <= 0) {
      return res.status(400).json({
        success: false,
        message: 'ID booking tidak valid.'
      });
    }

    if (!validStatuses.includes(status)) {
      return res.status(400).json({
        success: false,
        message: 'Status booking tidak valid.'
      });
    }

    const [rows] = await pool.query(
      `SELECT bi.inquiry_id, bi.user_id, p.user_id AS photographer_user_id
       FROM booking_inquiries bi
       JOIN photographers p ON p.photographer_id = bi.photographer_id
       WHERE bi.inquiry_id = ?
       LIMIT 1`,
      [inquiryId]
    );

    if (rows.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'Riwayat booking tidak ditemukan.'
      });
    }

    const inquiry = rows[0];
    const isClient = inquiry.user_id === req.user.user_id;
    const isPhotographerOwner = inquiry.photographer_user_id === req.user.user_id;

    if (!isClient && !isPhotographerOwner && req.user.role !== 'admin') {
      return res.status(403).json({
        success: false,
        message: 'Anda tidak berwenang mengubah status booking ini.'
      });
    }

    if (isClient && !isPhotographerOwner && status === 'confirmed') {
      return res.status(403).json({
        success: false,
        message: 'Hanya fotografer yang dapat mengonfirmasi jadwal sesi.'
      });
    }

    await pool.query('UPDATE booking_inquiries SET status = ? WHERE inquiry_id = ?', [
      status,
      inquiryId
    ]);

    return res.json({
      success: true,
      data: {
        inquiry_id: inquiryId,
        status
      },
      message: 'Status booking berhasil diperbarui.'
    });
  } catch (error) {
    console.error('[Update Inquiry Status Error]:', error);
    return res.status(500).json({
      success: false,
      message: 'Gagal memperbarui status booking.'
    });
  }
}

async function getReviews(req, res) {
  try {
    const { spot_id, photographer_id } = req.query;

    if (spot_id && photographer_id) {
      return res.status(400).json({
        success: false,
        message: 'Filter ulasan harus memilih salah satu: spot_id atau photographer_id.'
      });
    }

    const conditions = [];
    const params = [];

    if (spot_id && !Number.isNaN(Number(spot_id))) {
      conditions.push('r.spot_id = ?');
      params.push(Number(spot_id));
    }

    if (photographer_id && !Number.isNaN(Number(photographer_id))) {
      conditions.push('r.photographer_id = ?');
      params.push(Number(photographer_id));
    }

    let query = `
      SELECT
        r.review_id,
        r.user_id,
        r.inquiry_id,
        r.photographer_id,
        r.spot_id,
        r.rating,
        r.comment,
        r.created_at,
        u.full_name AS reviewer_name
      FROM reviews r
      JOIN users u ON u.user_id = r.user_id
    `;

    if (conditions.length > 0) {
      query += ` WHERE ${conditions.join(' AND ')}`;
    }

    query += ' ORDER BY r.created_at DESC, r.review_id DESC';

    const [rows] = await pool.query(query, params);
    return res.json({
      success: true,
      data: rows
    });
  } catch (error) {
    console.error('[Get Reviews Error]:', error);
    return res.status(500).json({
      success: false,
      message: 'Gagal memuat ulasan.'
    });
  }
}

async function createReview(req, res) {
  try {
    const { photographer_id, spot_id, inquiry_id, rating, comment } = req.body;

    const hasPhotographer =
      photographer_id !== undefined && photographer_id !== null && photographer_id !== '';
    const hasSpot = spot_id !== undefined && spot_id !== null && spot_id !== '';

    if ((hasPhotographer && hasSpot) || (!hasPhotographer && !hasSpot)) {
      return res.status(400).json({
        success: false,
        message:
          'Ulasan harus ditujukan tepat pada satu target: fotografer ATAU spot foto.'
      });
    }

    const numericRating = Number(rating);
    if (!Number.isInteger(numericRating) || numericRating < 1 || numericRating > 5) {
      return res.status(400).json({
        success: false,
        message: 'Rating ulasan harus berupa bilangan bulat antara 1 hingga 5.'
      });
    }

    const cleanComment = comment ? String(comment).trim() : '';
    if (!cleanComment) {
      return res.status(400).json({
        success: false,
        message: 'Komentar ulasan tidak boleh kosong.'
      });
    }

    const targetPhotographerId = hasPhotographer ? Number(photographer_id) : null;
    const targetSpotId = hasSpot ? Number(spot_id) : null;

    if (targetPhotographerId !== null) {
      if (!Number.isInteger(targetPhotographerId) || targetPhotographerId <= 0) {
        return res.status(400).json({
          success: false,
          message: 'ID fotografer tidak valid.'
        });
      }
      const [pExists] = await pool.query(
        'SELECT photographer_id FROM photographers WHERE photographer_id = ? LIMIT 1',
        [targetPhotographerId]
      );
      if (pExists.length === 0) {
        return res.status(404).json({
          success: false,
          message: 'Fotografer yang diulas tidak ditemukan.'
        });
      }
    }

    if (targetSpotId !== null) {
      if (!Number.isInteger(targetSpotId) || targetSpotId <= 0) {
        return res.status(400).json({
          success: false,
          message: 'ID spot foto tidak valid.'
        });
      }
      const [sExists] = await pool.query(
        'SELECT spot_id FROM photo_spots WHERE spot_id = ? LIMIT 1',
        [targetSpotId]
      );
      if (sExists.length === 0) {
        return res.status(404).json({
          success: false,
          message: 'Spot foto yang diulas tidak ditemukan.'
        });
      }
    }

    let resolvedInquiryId = null;
    if (inquiry_id !== undefined && inquiry_id !== null && inquiry_id !== '') {
      const parsedInquiryId = Number(inquiry_id);
      if (Number.isInteger(parsedInquiryId) && parsedInquiryId > 0) {
        const [inqRows] = await pool.query(
          'SELECT inquiry_id FROM booking_inquiries WHERE inquiry_id = ? AND user_id = ? LIMIT 1',
          [parsedInquiryId, req.user.user_id]
        );
        if (inqRows.length > 0) {
          resolvedInquiryId = inqRows[0].inquiry_id;
        }
      }
    }

    const [insertResult] = await pool.query(
      `INSERT INTO reviews (
        user_id,
        inquiry_id,
        photographer_id,
        spot_id,
        rating,
        comment
      ) VALUES (?, ?, ?, ?, ?, ?)`,
      [
        req.user.user_id,
        resolvedInquiryId,
        targetPhotographerId,
        targetSpotId,
        numericRating,
        cleanComment
      ]
    );

    const [createdReviewRows] = await pool.query(
      `SELECT
         r.review_id,
         r.user_id,
         r.inquiry_id,
         r.photographer_id,
         r.spot_id,
         r.rating,
         r.comment,
         r.created_at,
         u.full_name AS reviewer_name
       FROM reviews r
       JOIN users u ON u.user_id = r.user_id
       WHERE r.review_id = ?
       LIMIT 1`,
      [insertResult.insertId]
    );

    let summary = { avg_rating: numericRating, total_reviews: 1 };
    if (targetSpotId !== null) {
      const [sumRows] = await pool.query(
        'SELECT avg_rating, total_reviews FROM v_photo_spots_detail WHERE spot_id = ? LIMIT 1',
        [targetSpotId]
      );
      if (sumRows.length > 0) summary = sumRows[0];
    } else if (targetPhotographerId !== null) {
      const [sumRows] = await pool.query(
        'SELECT avg_rating, total_reviews FROM v_photographers_detail WHERE photographer_id = ? LIMIT 1',
        [targetPhotographerId]
      );
      if (sumRows.length > 0) summary = sumRows[0];
    }

    return res.status(201).json({
      success: true,
      data: {
        review: createdReviewRows[0],
        avg_rating: Number(summary.avg_rating || 0),
        total_reviews: Number(summary.total_reviews || 0)
      },
      message: 'Terima kasih! Ulasan Anda berhasil dipublikasikan.'
    });
  } catch (error) {
    console.error('[Create Review Error]:', error);
    return res.status(500).json({
      success: false,
      message: 'Gagal menyimpan ulasan.'
    });
  }
}

async function updatePhotographerProfile(req, res) {
  const connection = await pool.getConnection();
  let transactionStarted = false;
  try {
    const {
      studio_name,
      business_whatsapp,
      description,
      price_start,
      price_unit,
      base_city,
      service_radius_km,
      coverage_radius_km, // alias accepted (not stored as separate column)
      has_physical_studio,
      service_type,
      studio_address,
      is_available,
      latitude,
      longitude,
      skill_ids
    } = req.body;

    if (!studio_name || !String(studio_name).trim()) {
      return res.status(400).json({
        success: false,
        message: 'Nama studio atau brand fotografer wajib diisi.'
      });
    }

    if (!business_whatsapp || !String(business_whatsapp).trim()) {
      return res.status(400).json({
        success: false,
        message: 'Nomor WhatsApp bisnis wajib diisi.'
      });
    }

    if (!base_city || !String(base_city).trim()) {
      return res.status(400).json({
        success: false,
        message: 'Kota basis operasional wajib diisi.'
      });
    }

    const lat = Number(latitude);
    const lng = Number(longitude);
    if (!Number.isFinite(lat) || lat < -90 || lat > 90 || !Number.isFinite(lng) || lng < -180 || lng > 180) {
      return res.status(400).json({
        success: false,
        message: 'Koordinat lokasi basis di peta tidak valid (lintang -90..90, bujur -180..180).'
      });
    }

    const parsedPrice = Number(price_start);
    if (!Number.isFinite(parsedPrice) || parsedPrice < 0) {
      return res.status(400).json({
        success: false,
        message: 'Tarif awal harus berupa angka valid minimal 0.'
      });
    }

    const validUnits = ['per_hour', 'per_session', 'per_package'];
    const safeUnit = validUnits.includes(price_unit) ? price_unit : 'per_session';

    const radiusInput = service_radius_km ?? coverage_radius_km;
    const parsedRadius = Number(radiusInput);
    if (!Number.isInteger(parsedRadius) || parsedRadius < 1 || parsedRadius > 250) {
      return res.status(400).json({
        success: false,
        message: 'Radius jangkauan layanan harus antara 1 hingga 250 km.'
      });
    }

    const allowedServiceTypes = ['studio', 'freelance', 'both'];
    const [pRows] = await connection.query(
      'SELECT photographer_id, service_type, has_physical_studio FROM photographers WHERE user_id = ? LIMIT 1',
      [req.user.user_id]
    );

    if (pRows.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'Data profil fotografer tidak ditemukan untuk akun ini.'
      });
    }

    const photographerId = pRows[0].photographer_id;
    const normalizedWa = normalizeWhatsApp(business_whatsapp);
    if (!normalizedWa) {
      return res.status(400).json({
        success: false,
        message: 'Nomor WhatsApp bisnis tidak valid.'
      });
    }
    // service_type is the primary selector; sync has_physical_studio from it.
    // If service_type not provided (legacy client), derive from has_physical_studio.
    let safeServiceType;
    if (allowedServiceTypes.includes(service_type)) {
      safeServiceType = service_type;
    } else if (has_physical_studio !== undefined) {
      safeServiceType = has_physical_studio ? 'both' : 'freelance';
    } else {
      safeServiceType = pRows[0].service_type || (pRows[0].has_physical_studio ? 'both' : 'freelance');
    }
    const hasStudioFlag = (safeServiceType === 'studio' || safeServiceType === 'both') ? 1 : 0;
    const availableFlag = is_available === false || is_available === 0 ? 0 : 1;

    await connection.beginTransaction();
    transactionStarted = true;

    await connection.query(
      `UPDATE photographers
       SET
         studio_name = ?,
         business_whatsapp = ?,
         description = ?,
         price_start = ?,
         price_unit = ?,
         base_city = ?,
         service_radius_km = ?,
         has_physical_studio = ?,
         service_type = ?,
         studio_address = ?,
         is_available = ?,
         base_location = ST_GeomFromText(CONCAT('POINT(', ?, ' ', ?, ')'), 4326)
       WHERE photographer_id = ?`,
      [
        String(studio_name).trim(),
        normalizedWa,
        description ? String(description).trim() : null,
        parsedPrice,
        safeUnit,
        String(base_city).trim(),
        parsedRadius,
        hasStudioFlag,
        safeServiceType,
        hasStudioFlag && studio_address ? String(studio_address).trim() : null,
        availableFlag,
        lat,
        lng,
        photographerId
      ]
    );

    if (Array.isArray(skill_ids)) {
      await connection.query('DELETE FROM photographer_skills WHERE photographer_id = ?', [
        photographerId
      ]);

      const uniqueValidIds = [...new Set(skill_ids.map(Number).filter((id) => Number.isInteger(id) && id > 0))];
      if (uniqueValidIds.length > 0) {
        const [validCategories] = await connection.query(
          'SELECT category_id FROM service_categories WHERE category_id IN (?)',
          [uniqueValidIds]
        );
        if (validCategories.length > 0) {
          const insertValues = validCategories.map((c) => [photographerId, c.category_id]);
          await connection.query(
            'INSERT INTO photographer_skills (photographer_id, category_id) VALUES ?',
            [insertValues]
          );
        }
      }
    }

    await connection.commit();

    const [updatedRows] = await pool.query(
      'SELECT * FROM v_photographers_detail WHERE photographer_id = ? LIMIT 1',
      [photographerId]
    );
    const [updatedSkills] = await pool.query(
      'SELECT category_id FROM photographer_skills WHERE photographer_id = ?',
      [photographerId]
    );

    if (updatedRows.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'Profil fotografer tidak ditemukan setelah pembaruan.'
      });
    }

    const updatedProfile = updatedRows[0];

    const radiusKm = Number(updatedProfile.service_radius_km || 0);
    return res.json({
      success: true,
      data: {
        ...updatedProfile,
        price_start: Number(updatedProfile.price_start || 0),
        service_radius_km: radiusKm,
        coverage_radius_km: radiusKm, // alias
        has_physical_studio: Boolean(updatedProfile.has_physical_studio),
        service_type: updatedProfile.service_type || (updatedProfile.has_physical_studio ? 'both' : 'freelance'),
        is_available: Boolean(updatedProfile.is_available),
        latitude: Number(updatedProfile.latitude),
        longitude: Number(updatedProfile.longitude),
        avg_rating: Number(updatedProfile.avg_rating || 0),
        total_reviews: Number(updatedProfile.total_reviews || 0),
        skill_ids: updatedSkills.map((s) => s.category_id)
      },
      message: 'Profil studio dan koordinat jangkauan spasial berhasil diperbarui.'
    });
  } catch (error) {
    if (transactionStarted) {
      try {
        await connection.rollback();
      } catch (rollbackError) {
        console.error('[Update Photographer Profile Rollback Error]:', rollbackError);
      }
    }
    console.error('[Update Photographer Profile Error]:', error);
    return res.status(500).json({
      success: false,
      message: 'Gagal memperbarui profil fotografer.'
    });
  } finally {
    connection.release();
  }
}

async function createPortfolio(req, res) {
  try {
    const { title, photo_url, spot_id, category_id, description } = req.body;

    if (!title || !String(title).trim()) {
      return res.status(400).json({
        success: false,
        message: 'Judul karya portofolio wajib diisi.'
      });
    }

    if (!photo_url || !/^https?:\/\/.+/i.test(String(photo_url).trim())) {
      return res.status(400).json({
        success: false,
        message: 'URL foto portofolio harus diawali http:// atau https://.'
      });
    }

    const catId = Number(category_id);
    if (!Number.isInteger(catId) || catId <= 0) {
      return res.status(400).json({
        success: false,
        message: 'Kategori karya portofolio wajib dipilih.'
      });
    }

    const [pRows] = await pool.query(
      'SELECT photographer_id FROM photographers WHERE user_id = ? LIMIT 1',
      [req.user.user_id]
    );

    if (pRows.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'Profil fotografer tidak ditemukan.'
      });
    }
    const photographerId = pRows[0].photographer_id;

    const [catRows] = await pool.query(
      'SELECT category_id FROM service_categories WHERE category_id = ? LIMIT 1',
      [catId]
    );
    if (catRows.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'Kategori portofolio tidak ditemukan.'
      });
    }

    let resolvedSpotId = null;
    if (spot_id !== undefined && spot_id !== null && spot_id !== '') {
      const parsedSpotId = Number(spot_id);
      if (!Number.isInteger(parsedSpotId) || parsedSpotId <= 0) {
        return res.status(400).json({
          success: false,
          message: 'Spot foto yang dipilih tidak valid.'
        });
      }
      const [spotRows] = await pool.query(
        'SELECT spot_id FROM photo_spots WHERE spot_id = ? LIMIT 1',
        [parsedSpotId]
      );
      if (spotRows.length === 0) {
        return res.status(404).json({
          success: false,
          message: 'Spot foto tidak ditemukan.'
        });
      }
      resolvedSpotId = spotRows[0].spot_id;
    }

    const [insertResult] = await pool.query(
      `INSERT INTO portfolios (
        photographer_id,
        spot_id,
        category_id,
        title,
        photo_url,
        description
      ) VALUES (?, ?, ?, ?, ?, ?)`,
      [
        photographerId,
        resolvedSpotId,
        catId,
        String(title).trim(),
        String(photo_url).trim(),
        description ? String(description).trim() : null
      ]
    );

    const [createdRows] = await pool.query(
      `SELECT pf.*, sc.category_name, s.spot_name
       FROM portfolios pf
       JOIN service_categories sc ON sc.category_id = pf.category_id
       LEFT JOIN photo_spots s ON s.spot_id = pf.spot_id
       WHERE pf.portfolio_id = ?
       LIMIT 1`,
      [insertResult.insertId]
    );

    return res.status(201).json({
      success: true,
      data: createdRows[0],
      message: 'Foto portofolio baru berhasil ditambahkan.'
    });
  } catch (error) {
    console.error('[Create Portfolio Error]:', error);
    return res.status(500).json({
      success: false,
      message: 'Gagal menambahkan foto portofolio.'
    });
  }
}

async function deletePortfolio(req, res) {
  try {
    const portfolioId = Number(req.params.id);
    if (!Number.isInteger(portfolioId) || portfolioId <= 0) {
      return res.status(400).json({
        success: false,
        message: 'ID portofolio tidak valid.'
      });
    }

    const [rows] = await pool.query(
      `SELECT pf.portfolio_id, p.user_id
       FROM portfolios pf
       JOIN photographers p ON p.photographer_id = pf.photographer_id
       WHERE pf.portfolio_id = ?
       LIMIT 1`,
      [portfolioId]
    );

    if (rows.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'Portofolio tidak ditemukan.'
      });
    }

    if (rows[0].user_id !== req.user.user_id && req.user.role !== 'admin') {
      return res.status(403).json({
        success: false,
        message: 'Anda tidak berwenang menghapus portofolio ini.'
      });
    }

    await pool.query('DELETE FROM portfolios WHERE portfolio_id = ?', [portfolioId]);

    return res.json({
      success: true,
      message: 'Portofolio berhasil dihapus.'
    });
  } catch (error) {
    console.error('[Delete Portfolio Error]:', error);
    return res.status(500).json({
      success: false,
      message: 'Gagal menghapus portofolio.'
    });
  }
}

module.exports = {
  createInquiry,
  getMyInquiries,
  updateInquiryStatus,
  getReviews,
  createReview,
  updatePhotographerProfile,
  createPortfolio,
  deletePortfolio
};
