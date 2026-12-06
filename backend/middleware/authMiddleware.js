const jwt = require('jsonwebtoken');

function protect(req, res, next) {
  try {
    const authHeader = req.headers.authorization;

    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return res.status(401).json({
        success: false,
        message: 'Sesi tidak ditemukan. Silakan masuk terlebih dahulu.'
      });
    }

    const token = authHeader.split(' ')[1];
    if (!token) {
      return res.status(401).json({
        success: false,
        message: 'Token otentikasi tidak valid.'
      });
    }

    const secret = process.env.JWT_SECRET || 'lensaloka_dev_secret_key';
    const decoded = jwt.verify(token, secret);

    req.user = {
      user_id: decoded.user_id,
      email: decoded.email,
      full_name: decoded.full_name,
      role: decoded.role
    };

    return next();
  } catch (error) {
    return res.status(401).json({
      success: false,
      message: 'Sesi Anda telah berakhir. Silakan masuk kembali.'
    });
  }
}

function requireRole(...allowedRoles) {
  return (req, res, next) => {
    if (!req.user || !allowedRoles.includes(req.user.role)) {
      return res.status(403).json({
        success: false,
        message: 'Anda tidak memiliki izin untuk mengakses fitur ini.'
      });
    }
    return next();
  };
}

module.exports = {
  protect,
  requireRole
};
