/* ========== IMPORTS ========== */
const express = require('express');
const session = require('express-session');
const path = require('path');

const indexRouter = require('./routes/index.js');
const userRouter = require('./routes/user.js');
const obraRouter = require('./routes/obra.js');

/* ========== CONFIGURACIÓN DEL SERVIDOR ========== */
const PORT = 3000;
const app = express(); //objeto del servidor

app.set('port', PORT); // puerto del servidor guardado en la llave port del obj. app

app.set('views', path.join(__dirname, 'views')); // plantillas
app.set('view engine', 'ejs'); //motor de vistas EJS

/* funciones de respuesta (middleware) */
app.use(express.urlencoded({ extended: true })); // procesa los datos de las peticiones 'post' y los deja disponible en 'req.body'

// Middleware global de sesión.
app.use(session({ resave: false, saveUninitialized: false, secret: 'clave secreta en el servidor' }))
app.use(express.json()); // Middleware para parsear JSON
app.use(express.static(path.join(__dirname, 'public')));
app.use((req, res, next) => {
    res.locals.usuario = req.session.usuario;
    next();
}); //guardar usuario de la sesión

/* ========== RUTAS ========== */
app.use('/', indexRouter);
app.use('/user', userRouter);
app.use('/obra', obraRouter);


/* ===== RESPUESTAS A PETICIONES (GET/POST) ===== */

/* ===== */

app.listen(app.get('port'));
console.log(`Server running on port ${PORT}`);