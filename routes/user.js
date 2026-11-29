/* ========== IMPORTS ========== */
const express = require('express');
const router = express.Router();
const db = require('../database/db.js');
const fs = require('fs');
const path = require('path');
const { formidable } = require('formidable');
const { folderObras, folderAvatares } = require('../src/folders.js');

const maxObras = 30;
const maxVisibleName = 40;
const maxBio = 300;

const validateName = /^[a-zA-Z0-9_]{3,20}$/;

/* ===== RESPUESTAS A PETICIONES (GET/POST) ===== */

router.get('/perfil', requireLogin, (req, res) => {
    mostrarPerfil(req, res, req.session.usuario);
});


router.post('/perfil/datos', requireLogin, (req, res) => {
    const visibleName = (req.body.visible_name || '').trim();
    const bio = (req.body.bio || '').trim();

    if (visibleName.length < 1 || visibleName.length > maxVisibleName) {
        return avisoPerfil(req, res, `Tu nombre debe tener entre 1 y ${maxVisibleName} caracteres.`, '?view=config');
    }
    if (bio.length > maxBio) {
        return avisoPerfil(req, res, `Tu biografía no puede superar los ${maxBio} caracteres.`, '?view=config');
    }
    db.saveProfile(req.session.usuario, visibleName, bio);
    avisoPerfil(req, res, 'Perfil actualizado con éxito!', '?view=config');
});

router.post('/perfil/avatar', requireLogin, (req, res) => {
    fs.mkdirSync(folderAvatares, { recursive: true });

    const formulario = formidable({
        uploadDir: folderAvatares,
        keepExtensions: true,
        maxFiles: 1,
        filter: ({ mimetype }) => mimetype && mimetype.startsWith('image/')
    });
    formulario.parse(req, (error, fields, files) => {
        if (error) return avisoPerfil(req, res, 'No se pudo subir la foto.', '?view=config');
        const archivo = files.picture && files.picture[0];
        if (!archivo) return avisoPerfil(req, res, 'El archivo debe ser una imagen', '?view=config');

        const anterior = db.getProfile(req.session.usuario).picture;
        db.savePicture(req.session.usuario, archivo.newFilename);
        if (anterior) fs.rmSync(path.join(folderAvatares, anterior), { force: true });
        avisoPerfil(req, res, 'Foto actualizada con éxito!', '?view=config');
    });
});

router.post('/perfil/obras', requireLogin, (req, res) => {
    const carpeta = carpetaDe(req.session.usuario);
    fs.mkdirSync(carpeta, { recursive: true });

    // el límite de obras ahora se chequea contra la base de datos,
    // que es la que manda sobre qué imágenes "existen" de verdad.
    const lugar = maxObras - db.countUserImages(req.session.usuario);
    if (lugar <= 0) {
        return res.send(`Llegaste al máximo de ${maxObras} obras.`);
    }

    const formulario = formidable({
        uploadDir: carpeta,
        keepExtensions: true,
        maxFiles: lugar,
        filter: ({ mimetype }) => mimetype && mimetype.startsWith('image/')
    });

    formulario.parse(req, (error, fields, files) => {
        if (error) return res.send('No se pudieron subir las imágenes.');

        // mismo patrón que la guía de la cátedra: una sola descripción
        // (descImg) se aplica a toda la tanda de archivos subidos en este envío.
        const subidas = files.obras || [];
        const desc = (fields.descImg && fields.descImg[0]) || '';

        for (const archivo of subidas) {
            db.addUserImage(req.session.usuario, archivo.newFilename, archivo.originalFilename, desc);
        }

        res.redirect('/user/perfil');
    });
});

router.post('/perfil/obras/borrar', requireLogin, (req, res) => {
    const folder = carpetaDe(req.session.usuario);
    const archivo = req.body.archivo;
    if (fs.existsSync(folder) && fs.readdirSync(folder).includes(archivo)) {
        fs.unlinkSync(path.join(folder, archivo));
    }
    // borramos también el registro en la base: así deja de aparecer
    // en la galería, en el collage y en la obra colectiva.
    db.deleteUserImage(req.session.usuario, archivo);
    res.redirect('/user/perfil');
});

router.get('/logout', (req, res) => {
    req.session.destroy(() => res.redirect('/'));
});

// esta ruta es "comodín" (acepta cualquier /user/<lo que sea>), por eso
// tiene que ir DESPUÉS de las rutas fijas como /logout: si fuera la
// primera, Express la usaría también para /user/logout, tratando
// "logout" como si fuera un nombre de usuario (y nunca cerraría sesión).
router.get('/:nombre', requireLogin, (req, res) => {
    const nombre = req.params.nombre;
    if (!validateName.test(nombre) || !db.userExists(nombre)) {
        return res.status(404).render('404');
    }
    mostrarPerfil(req, res, nombre);
});

/* ========== */

module.exports = router;

/* ===== FUNCIONES ===== */

function requireLogin(req, res, next) {
    if (!req.session.usuario) {
        req.session.mensaje = { form: 'login', texto: 'Inicia sesión o creá una cuenta para continuar.' };
        req.session.volver = req.originalUrl;
        return res.redirect('/login');
    }
    next();
}

function carpetaDe(nombre) {
    return path.join(folderObras, nombre);
}

function avisoPerfil(req, res, txt, consulta = '') {
    req.session.aviso = txt;
    res.redirect('/user/perfil' + consulta);
}

function mostrarPerfil(req, res, nombre) {
    const logueado = req.session.usuario === nombre;
    const view = logueado && req.query.view === 'config' ? 'config' : 'obras';

    // las imágenes ahora se leen de la tabla user_images (fuente de
    // verdad), no escaneando la carpeta. Le agregamos la url pública
    // a cada fila para que la vista solo tenga que usar <img src="...">.
    const images = db.getUserImages(nombre).map(fila => ({
        ...fila,
        url: '/uploads/obras/' + nombre + '/' + fila.filehash
    }));

    const profile = db.getProfile(nombre);
    const aviso = req.session.aviso;
    delete req.session.aviso;
    res.render('perfil', { nombre, logueado, view, images, profile, aviso });
}
