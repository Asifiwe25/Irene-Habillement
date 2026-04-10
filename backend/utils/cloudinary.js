// ══════════════════════════════════════════════
//  UTILITAIRE — Upload Images (Cloudinary)
// ══════════════════════════════════════════════
'use strict';

let cloudinary = null;

// Initialiser Cloudinary si les clés sont configurées
function initCloudinary() {
  if (process.env.CLOUDINARY_CLOUD_NAME && process.env.CLOUDINARY_API_KEY) {
    cloudinary = require('cloudinary').v2;
    cloudinary.config({
      cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
      api_key:    process.env.CLOUDINARY_API_KEY,
      api_secret: process.env.CLOUDINARY_API_SECRET,
      secure:     true,
    });
    console.log('✅ Cloudinary configuré');
  } else {
    console.warn('⚠️  Cloudinary non configuré (CLOUDINARY_* manquant)');
  }
}
initCloudinary();

// ── Uploader un buffer image ──
async function uploaderImage(buffer, options = {}) {
  if (!cloudinary) {
    // Mode simulation sans Cloudinary
    const nom = `img_${Date.now()}.jpg`;
    console.log(`[Cloudinary SIMULATION] Upload simulé : ${nom}`);
    return { secure_url: `/uploads/${nom}`, public_id: nom, simule: true };
  }

  return new Promise((resolve, reject) => {
    const defaults = {
      folder:          'irene-habillement',
      transformation:  [{ quality: 'auto', fetch_format: 'auto' }],
      resource_type:   'image',
    };
    const stream = cloudinary.uploader.upload_stream(
      { ...defaults, ...options },
      (err, result) => { if (err) reject(err); else resolve(result); }
    );
    stream.end(buffer);
  });
}

// ── Supprimer une image ──
async function supprimerImage(publicId) {
  if (!cloudinary) {
    console.log(`[Cloudinary SIMULATION] Suppression simulée : ${publicId}`);
    return { simule: true };
  }
  return cloudinary.uploader.destroy(publicId);
}

// ── Uploader plusieurs images ──
async function uploaderImages(buffers, options = {}) {
  const resultats = await Promise.allSettled(
    buffers.map((buf, i) => uploaderImage(buf, { ...options, public_id: `produit_${Date.now()}_${i}` }))
  );
  return resultats
    .filter(r => r.status === 'fulfilled')
    .map(r => r.value.secure_url);
}

// ── Optimiser une URL existante ──
function optimiserUrl(url, { largeur = 800, hauteur = 800, qualite = 'auto' } = {}) {
  if (!cloudinary || !url?.includes('cloudinary.com')) return url;
  return url.replace('/upload/', `/upload/w_${largeur},h_${hauteur},c_fill,q_${qualite},f_auto/`);
}

module.exports = { uploaderImage, supprimerImage, uploaderImages, optimiserUrl };
