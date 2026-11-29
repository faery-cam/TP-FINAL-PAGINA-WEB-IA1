/* ========== IMPORTS ========== */
const express = require('express');
const db = require('../database/db.js');

const router = express.Router();

/**
 * Esta ruta es pública (no requiere login): entrega los datos de las
 * imágenes en JSON para que los sketches de p5.js los pidan con
 * loadJSON, tal como lo pide la cátedra en la guía "Express y p5.js".
 */

// Agrega a cada fila la URL pública donde está el archivo guardado.
function conUrl(fila) {
    return { ...fila, url: '/uploads/obras/' + fila.username + '/' + fila.filehash };
}

// Datos de TODAS las imágenes de TODOS los usuarios (obra colectiva, en la home).
router.get('/data', (req, res) => {
    const data = db.getSketchData();
    res.send(data.map(conUrl));
});

// Datos de las imágenes de UN solo usuario (collage individual de su perfil).
router.get('/data/:username', (req, res) => {
    const data = db.getUserImages(req.params.username);
    res.send(data.map(conUrl));
});

/* ========== */
module.exports = router;
