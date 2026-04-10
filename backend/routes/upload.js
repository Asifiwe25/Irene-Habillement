// ══════════════════════════════════════════════
//  ROUTE UPLOAD — /api/v1/upload
// ══════════════════════════════════════════════
'use strict';
const express   = require('express');
const router    = express.Router();
const multer    = require('multer');
const { verifierToken, exigerRole } = require('../middleware/auth');

const storage = multer.memoryStorage();
const upload  = multer({ storage, limits:{ fileSize:5*1024*1024 }, fileFilter:(req,file,cb)=>{ if(file.mimetype.startsWith('image/')) cb(null,true); else cb(new Error('Fichier image uniquement.')); } });

router.post('/image', verifierToken, upload.single('image'), async (req, res) => {
  try {
    if (!req.file) return res.status(400).json({succes:false,message:'Aucun fichier reçu.'});

    // Avec Cloudinary configuré :
    // const cloudinary = require('cloudinary').v2;
    // const result = await cloudinary.uploader.upload_stream({ folder:'irene-habillement' }, (err, r) => { ... });

    // Pour les tests sans Cloudinary, retourner un placeholder
    res.json({ succes:true, message:'Image uploadée.', donnees:{ url:`/uploads/${req.file.originalname}`, taille:req.file.size, type:req.file.mimetype } });
  } catch(err) { res.status(500).json({succes:false,message:'Erreur upload image.'}); }
});

router.post('/images', verifierToken, upload.array('images',8), async (req, res) => {
  try {
    if (!req.files?.length) return res.status(400).json({succes:false,message:'Aucun fichier reçu.'});
    const urls = req.files.map(f => `/uploads/${f.originalname}`);
    res.json({ succes:true, message:`${req.files.length} image(s) uploadée(s).`, donnees:{ urls } });
  } catch(err) { res.status(500).json({succes:false,message:'Erreur upload images.'}); }
});

module.exports = router;
