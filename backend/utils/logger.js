// ══════════════════════════════════════════════
//  UTILITAIRE — Logger Winston
// ══════════════════════════════════════════════
'use strict';

const { createLogger, format, transports } = require('winston');
const path = require('path');
const fs   = require('fs');

// Créer dossier logs si nécessaire
const logDir = path.join(__dirname, '../../logs');
if (!fs.existsSync(logDir)) fs.mkdirSync(logDir, { recursive: true });

const logger = createLogger({
  level: process.env.LOG_LEVEL || 'info',
  format: format.combine(
    format.timestamp({ format: 'YYYY-MM-DD HH:mm:ss' }),
    format.errors({ stack: true }),
    format.splat(),
    format.json()
  ),
  defaultMeta: { service: 'irene-habillement-api' },
  transports: [
    // Fichier erreurs
    new transports.File({
      filename: path.join(logDir, 'erreurs.log'),
      level:    'error',
      maxsize:  5 * 1024 * 1024, // 5 MB
      maxFiles: 5,
    }),
    // Fichier combiné
    new transports.File({
      filename: path.join(logDir, 'app.log'),
      maxsize:  10 * 1024 * 1024,
      maxFiles: 10,
    }),
  ],
});

// En développement : aussi afficher dans la console
if (process.env.NODE_ENV !== 'production') {
  logger.add(new transports.Console({
    format: format.combine(
      format.colorize(),
      format.printf(({ timestamp, level, message, ...meta }) => {
        const extras = Object.keys(meta).length ? ' ' + JSON.stringify(meta) : '';
        return `${timestamp} [${level}]: ${message}${extras}`;
      })
    ),
  }));
}

// Méthode d'enregistrement d'activité en base
async function logActivite(db, { utilisateurId, action, entiteType, entiteId, details, ip, userAgent }) {
  try {
    await db.query(
      `INSERT INTO logs_activite (utilisateur_id, action, entite_type, entite_id, details, ip, user_agent)
       VALUES ($1, $2, $3, $4, $5, $6, $7)`,
      [utilisateurId||null, action, entiteType||null, entiteId||null,
       details ? JSON.stringify(details) : null, ip||null, userAgent||null]
    );
  } catch (err) {
    logger.error('Erreur enregistrement log activité:', err.message);
  }
}

module.exports = { logger, logActivite };
