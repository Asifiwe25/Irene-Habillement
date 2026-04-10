// ══════════════════════════════════════════════
//  MIDDLEWARE — Gestion des erreurs
// ══════════════════════════════════════════════
'use strict';

class AppError extends Error {
  constructor(message, statusCode = 500) {
    super(message);
    this.statusCode = statusCode;
    this.name = 'AppError';
  }
}

function erreurHandler(err, req, res, next) {
  const status  = err.statusCode || err.status || 500;
  const isProd  = process.env.NODE_ENV === 'production';
  const message = isProd && status === 500 ? 'Erreur interne du serveur' : err.message;

  // Log structuré
  if (status >= 500) {
    console.error(`[ERREUR ${status}] ${req.method} ${req.path} — ${err.message}`);
    if (!isProd) console.error(err.stack);
  }

  res.status(status).json({
    succes:  false,
    message,
    ...(req.id && { requestId: req.id }),
    ...(!isProd && status >= 500 && { stack: err.stack }),
  });
}

function nonTrouve(req, res) {
  res.status(404).json({
    succes:  false,
    message: `Route introuvable : ${req.method} ${req.originalUrl}`,
  });
}

module.exports = { AppError, erreurHandler, nonTrouve };
