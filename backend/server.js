// ══════════════════════════════════════════════════════════════
//  IRENE HABILLEMENT — Serveur Principal Express.js
//  Node.js v18+ · PostgreSQL · JWT · Redis · Cloudinary
// ══════════════════════════════════════════════════════════════
'use strict';

require('dotenv').config();
const express     = require('express');
const cors        = require('cors');
const helmet      = require('helmet');
const morgan      = require('morgan');
const compression = require('compression');
const rateLimit   = require('express-rate-limit');
const path        = require('path');

const app  = express();
const PORT = process.env.PORT || 3000;

// ── Sécurité ──
app.use(helmet({ contentSecurityPolicy: false, crossOriginEmbedderPolicy: false }));
app.use(cors({
  origin:      process.env.CORS_ORIGIN?.split(',') || ['http://localhost:3000','http://localhost:5173'],
  credentials: true,
  methods:     ['GET','POST','PUT','PATCH','DELETE','OPTIONS'],
  allowedHeaders: ['Content-Type','Authorization','X-Requested-With'],
}));

// ── Body parsing ──
app.use(compression());
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true, limit: '10mb' }));

// ── Logs HTTP ──
if (process.env.NODE_ENV !== 'test') {
  app.use(morgan(process.env.NODE_ENV === 'production' ? 'combined' : 'dev'));
}

// ── Rate limiting global ──
app.use('/api/', rateLimit({
  windowMs: parseInt(process.env.RATE_LIMIT_WINDOW_MS) || 15 * 60 * 1000,
  max:      parseInt(process.env.RATE_LIMIT_MAX)        || 200,
  standardHeaders: true,
  legacyHeaders:   false,
  message: { succes: false, message: 'Trop de requêtes. Réessayez dans 15 minutes.' },
}));

// ── Routes API v1 ──
app.use('/api/v1/auth',       require('./routes/auth'));
app.use('/api/v1/produits',   require('./routes/produits'));
app.use('/api/v1/commandes',  require('./routes/commandes'));
app.use('/api/v1/clients',    require('./routes/clients'));
app.use('/api/v1/paiements',  require('./routes/paiements'));
app.use('/api/v1/admin',      require('./routes/admin'));
app.use('/api/v1/upload',     require('./routes/upload'));
app.use('/api/v1/config',     require('./routes/config'));
app.use('/api/v1/analytics',  require('./routes/analytics'));
app.use('/api/v1/whatsapp',   require('./routes/whatsapp'));

// ── Santé API ──
app.get('/api/v1/sante', (req, res) => {
  res.json({
    succes:       true,
    service:      'Irene Habillement API',
    version:      '1.0.0',
    environnement: process.env.NODE_ENV || 'development',
    timestamp:    new Date().toISOString(),
    uptime:       Math.floor(process.uptime()) + 's',
  });
});

// ── Fichiers statiques (frontend) ──
app.use(express.static(path.join(__dirname, '../frontend')));
app.get('*', (req, res) => {
  if (!req.path.startsWith('/api')) {
    res.sendFile(path.join(__dirname, '../frontend/index.html'));
  }
});

// ── 404 ──
app.use((req, res) => {
  res.status(404).json({ succes: false, message: `Route introuvable: ${req.method} ${req.path}` });
});

// ── Erreurs globales ──
app.use((err, req, res, next) => {
  console.error('[ERREUR]', err.message);
  const status  = err.statusCode || err.status || 500;
  const message = process.env.NODE_ENV === 'production' ? 'Erreur interne du serveur' : err.message;
  res.status(status).json({
    succes: false, message,
    ...(process.env.NODE_ENV !== 'production' && { stack: err.stack }),
  });
});

// ── Démarrage ──
app.listen(PORT, () => {
  console.log('\n╔══════════════════════════════════════════╗');
  console.log('║   IRENE HABILLEMENT API — Démarrée       ║');
  console.log('╠══════════════════════════════════════════╣');
  console.log(`║  Port          : ${PORT}                      ║`);
  console.log(`║  Environnement : ${(process.env.NODE_ENV||'development').padEnd(22)}║`);
  console.log(`║  Santé         : /api/v1/sante           ║`);
  console.log('╚══════════════════════════════════════════╝\n');
});

module.exports = app;
