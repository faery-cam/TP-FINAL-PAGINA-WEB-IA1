/* ========== IMPORTS ========== */
const express = require('express');
const db = require('../database/db.js');
const bcrypt = require('bcrypt');

const router = express.Router();

const LIMITE_FEED = 60;

const validateName = /^[a-zA-Z0-9_]{3,20}$/;
const reservedNames = ['perfil', 'feed', 'login', 'logout', 'signup', 'config', 'editar', 'profAvatar'];

/* ========== */

// inicio público: el sketch de la obra colectiva pide las imágenes
// directo a /obra/data (ver routes/obra.js); acá solo avisamos si hay
// o no imágenes para decidir si mostramos el canvas o un mensaje.
router.get('/', (req, res, next) => {
    const obras = db.getSketchData();
    const cantidadObras = obras.length;
    const cantidadArtistas = new Set(obras.map(o => o.username)).size;

    res.render('index', { hayObras: cantidadObras > 0, cantidadObras, cantidadArtistas });
});

router.get('/signup', (req, res) => {
    res.render('signup', { mensaje: tomarMensaje(req) });
});

router.get('/login', (req, res) => {
    res.render('login', { mensaje: tomarMensaje(req) });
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
    // igual que la obra colectiva: las imágenes se leen de la base,
    // no escaneando carpetas.
    const obras = db.getSketchData().map(fila => ({
        url: '/uploads/obras/' + fila.username + '/' + fila.filehash,
        user: fila.username,
        nombreVisible: db.getProfile(fila.username).visible_name,
        filedesc: fila.filedesc
    }));

    res.render('feed', { obras: mezclar(obras).slice(0, LIMITE_FEED) });
});

/* ========== */
module.exports = router;

/* ===== FUNCIONES ===== */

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

// Saca de la sesión el aviso que dejó mensajeError (si hay) y lo borra, así
// el formulario lo muestra una sola vez y no queda pegado en las visitas
// siguientes. Sin esto, la vista nunca recibe el mensaje y los errores de
// login/registro quedan mudos.
function tomarMensaje(req) {
    const mensaje = req.session.mensaje;
    delete req.session.mensaje;
    return mensaje;
}
