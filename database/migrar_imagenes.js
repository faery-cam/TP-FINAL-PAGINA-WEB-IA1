/**
 * Script de migración, se corre UNA SOLA VEZ:
 *
 *     node database/migrar_imagenes.js
 *
 * Registra en la tabla "user_images" las imágenes que ya estaban
 * guardadas en disco (public/uploads/obras/<usuario>/...) desde
 * antes de agregar esta tabla, para que no se "pierdan" del
 * nuevo sistema que lee todo desde la base de datos.
 *
 * Es seguro correrlo más de una vez: si una imagen ya está
 * registrada (filehash es UNIQUE), simplemente la salta.
 */
const fs = require('fs');
const path = require('path');
const db = require('./db.js');

const base = path.join(__dirname, '../public/uploads/obras');
const esImagen = (nombre) => /\.(jpe?g|png|webp|gif)$/i.test(nombre);

if (fs.existsSync(base)) {
    for (const usuario of fs.readdirSync(base)) {
        const carpeta = path.join(base, usuario);
        if (!fs.statSync(carpeta).isDirectory()) continue;

        for (const archivo of fs.readdirSync(carpeta).filter(esImagen)) {
            try {
                db.addUserImage(usuario, archivo, archivo, 'Obra de prueba');
                console.log('registrada:', usuario, archivo);
            } catch (error) {
                if (error.code === 'SQLITE_CONSTRAINT_UNIQUE') continue; // ya estaba
                throw error;
            }
        }
    }
}

console.log('Migración terminada.');
process.exit(0);
