/* ========== IMPORTS ========== */
const express = require('express');
const db = require('../database/db.js');
const bcrypt = require('bcrypt');
const fs = require('fs');
const path = require('path');

const router = express.Router();

const { folderObras, folderAvatares } = require('../src/folders.js');

const OBJETIVO = 20; // imágenes que queremos juntar en total (aprox)
const LIMITE_FEED = 60;

const validateName = /^[a-zA-Z0-9_]{3,20}$/;
const reservedNames = ['perfil', 'feed', 'login', 'logout', 'signup', 'config', 'editar', 'profAvatar'];

/* ========== */

// inicio público: junta imágenes de todos los usuarios para la obra comunitaria
router.get('/', (req, res, next) => {
    const base = folderObras;
    let urls = [];

    if (fs.existsSync(base)) {
        // usuarios que tienen al menos una imagen
        const usuarios = fs.readdirSync(base).filter(u => {
            const carpeta = path.join(base, u);
            return fs.statSync(carpeta).isDirectory()
                && fs.readdirSync(carpeta).some(esImagen);
        });

        // cuántas por usuario: muchas si hay pocos, menos si hay muchos (mínimo 1)
        const porUsuario = usuarios.length > 0
            ? Math.ceil(OBJETIVO / usuarios.length)
            : 1;

        for (const usuario of usuarios) {
            const carpeta = path.join(base, usuario);
            const imgs = mezclar(fs.readdirSync(carpeta).filter(esImagen)).slice(0, porUsuario);
            for (const img of imgs) urls.push('/uploads/obras/' + usuario + '/' + img);
        }
    }
    const mensaje = req.session.mensaje;
    delete req.session.mensaje;

    res.render('index', { urlsObra: mezclar(urls), mensaje });
});

router.get('/signup', (req, res) => {
    res.render('signup');
});

router.get('/login', (req, res) => {
    res.render('login');
});

router.post('/signup', (req, res) => {
    const { nombre, email, password } = req.body;
    if (!nombre || !email || !password) {
        return mensajeError(req, res, 'signup', "Completá todos los campos.");
    }
    if (!validateName.test(nombre)) {
        return mensajeError(req, res, 'signup', 'El nombre debe tener de 3 a 20 caracteres; letras, números o guión bajo sin espacios.');
    }
    if (reservedNames.includes(nombre.toLowerCase())) {
        return mensajeError(req, res, 'signup', 'Ese nombre de usuario no está disponible.');
    }
    if (db.userExists(nombre)) {
        return mensajeError(req, res, 'signup', 'Ese nombre de usuario no está disponible.');
    }
    const hash = bcrypt.hashSync(password, 10);

    try {
        db.addUser(nombre, email, hash);
    } catch (error) {
        if (error.code === 'SQLITE_CONSTRAINT_UNIQUE') {
            return mensajeError(req, res, 'signup', "Este correo ya está registrado")
        }
        throw error;
    }
    req.session.mensaje = { form: 'login', texto: 'Cuenta creada. Ya podés ingresar!' }
    res.redirect('/login');
});

router.post('/login', (req, res) => {
    const { nombre, password } = req.body;
    if (!nombre || !password || !db.userExists(nombre) || !bcrypt.compareSync(password, db.getHash(nombre))) {
        return mensajeError(req, res, 'login', 'Usuario o contraseña incorrecta.');
    }
    const destino = req.session.volver || '/user/perfil';
    delete req.session.volver;
    req.session.usuario = nombre;
    res.redirect(destino);
});


router.get('/feed', (req, res) => {
    let obras = [];

    if (fs.existsSync(folderObras)) {
        const usuarios = fs.readdirSync(folderObras).filter(u => {
            return fs.statSync(path.join(folderObras, u)).isDirectory() && db.userExists(u);
        });

        for (const user of usuarios) {
            const nombreVisible = db.getProfile(user).visible_name;
            const imgs = fs.readdirSync(path.join(folderObras, user)).filter(esImagen);
            for (const img of imgs) {
                obras.push({ url: '/uploads/obras/' + user + '/' + img, user, nombreVisible });
            }
        }
    }
    res.render('feed', { obras: mezclar(obras).slice(0, LIMITE_FEED) });
});

/* ========== */
module.exports = router;

/* ===== FUNCIONES ===== */

// extensiones que tomamos como imagen
function esImagen(nombre) {
    return /\.(jpe?g|png|webp|gif)$/i.test(nombre);
}

// mezcla un array (algoritmo Fisher Yates)
function mezclar(arr) {
    const copia = arr.slice();
    for (let i = copia.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [copia[i], copia[j]] = [copia[j], copia[i]];
    }
    return copia;
}

function mensajeError(req, res, form, texto) {
    req.session.mensaje = { form, texto };
    res.redirect('/' + form);
}