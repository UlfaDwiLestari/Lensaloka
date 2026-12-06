const express = require('express');
const cors = require('cors');
require('dotenv').config();

const { pool, testDatabaseConnection } = require('./config/db');
const authRoutes = require('./routes/authRoutes');
const spatialRoutes = require('./routes/spatialRoutes');
const interactionRoutes = require('./routes/interactionRoutes');

const app = express();
const PORT = Number(process.env.PORT) || 5000;

app.use(
  cors({
    origin: process.env.CORS_ORIGIN || '*',
    credentials: true
  })
);
app.use(express.json({ limit: '2mb' }));

app.get('/api/health', async (req, res) => {
  try {
    await pool.query('SELECT 1');
    return res.json({
      success: true,
      data: {
        status: 'ok',
        service: 'LensaLoka Geospatial API'
      }
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: 'Koneksi database gagal.'
    });
  }
});

app.use('/api/auth', authRoutes);
app.use('/api', spatialRoutes);
app.use('/api', interactionRoutes);

app.use('/api/*', (req, res) => {
  return res.status(404).json({
    success: false,
    message: 'Endpoint API tidak ditemukan.'
  });
});

app.use((err, req, res, next) => {
  console.error('[Unhandled Server Error]:', err);
  if (err instanceof SyntaxError && err.status === 400 && 'body' in err) {
    return res.status(400).json({
      success: false,
      message: 'Format JSON pada permintaan tidak valid.'
    });
  }
  return res.status(500).json({
    success: false,
    message: 'Terjadi kesalahan internal pada server.'
  });
});

async function startServer() {
  await testDatabaseConnection();
  app.listen(PORT, () => {
    console.log(`[API] LensaLoka server listening on http://localhost:${PORT}`);
  });
}

startServer();
