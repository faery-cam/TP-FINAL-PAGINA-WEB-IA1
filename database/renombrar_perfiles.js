// Script de una sola vez: le da identidad real a los perfiles de prueba
// (menos "Moth", que es la cuenta real de Micaela), cambia todas las
// contraseñas a "444" y actualiza la descripción de sus imágenes.
// Se corre una sola vez a mano: node database/renombrar_perfiles.js

const Database = require('better-sqlite3');
const bcrypt = require('bcrypt');
const fs = require('fs');
const path = require('path');

const MAX_VISIBLE_NAME = 40; // mismo límite que routes/user.js
const MAX_BIO = 300;

const db = new Database(path.join(__dirname, 'users.db'));
const folderObras = path.join(__dirname, '..', 'public', 'uploads', 'obras');

const CAMBIOS = [
    {
        de: 'papita', a: 'porodina',
        visible_name: 'Elizaveta Porodina',
        bio: 'Fotógrafa. Esta imagen es de "Chart a New Course" (Vogue China, julio 2020), con Zhou Dongyu. Su estilo pictórico y experimental usa larga exposición, proyecciones e iluminación dramática, logrando un acabado similar al de una pintura.',
        filedesc: 'Chart a New Course — Vogue China, julio 2020',
    },
    {
        de: 'prueba1', a: 'shieriru',
        visible_name: 'シエリル / shieriru',
        bio: 'Artista de Japón 🌱🌿. Ilustra fanart y a sus propios personajes (OC). +98 mil seguidores en Instagram (@_shieriru_). lit.link/shieriru55',
        filedesc: 'Fanart / OC — shieriru',
    },
    {
        de: '444', a: 'berni',
        visible_name: 'Antonio Berni',
        bio: 'Pintor, grabador y muralista argentino (Rosario, 1905 - Buenos Aires, 1981). Creó a Juanito Laguna y Ramona Montiel: collages con chatarra y materiales descartados sobre la vida de los barrios populares. Gran Premio de Venecia, 1962.',
        filedesc: 'Serie Juanito Laguna',
    },
    {
        de: 'prueba2', a: 'stern',
        visible_name: 'Grete Stern',
        bio: 'Fotógrafa y diseñadora alemana-argentina (1904-1999), formada en la Bauhaus. Célebre por "Sueños": fotomontajes hechos entre 1948 y 1951 para la revista Idilio, a partir de los sueños que le mandaban las lectoras.',
        filedesc: 'Serie Sueños',
    },
    {
        de: 'prueba3', a: 'minujin',
        visible_name: 'Marta Minujín',
        bio: 'Artista argentina (1943), pionera del arte pop y el happening. Creó La Menesunda (1965) y el Partenón de libros (1983), entre otras instalaciones. Premio Konex de Platino en 1982 y 2002.',
        filedesc: 'Instalación / happening',
    },
];

// chequeos antes de tocar nada: que no se nos haya ido la mano con los
// límites que el propio formulario de "Configuración" respeta
for (const c of CAMBIOS) {
    if (c.visible_name.length > MAX_VISIBLE_NAME) {
        throw new Error(`"${c.visible_name}" supera los ${MAX_VISIBLE_NAME} caracteres de nombre visible`);
    }
    if (c.bio.length > MAX_BIO) {
        throw new Error(`La bio de "${c.a}" supera los ${MAX_BIO} caracteres (tiene ${c.bio.length})`);
    }
}

const hash444 = bcrypt.hashSync('444', 10);

const actualizar = db.transaction(() => {
    for (const c of CAMBIOS) {
        if (!db.prepare('SELECT 1 FROM users WHERE username = ?').get(c.de)) {
            throw new Error(`No existe el usuario "${c.de}" (¿este script ya se corrió antes?)`);
        }
        if (db.prepare('SELECT 1 FROM users WHERE username = ?').get(c.a)) {
            throw new Error(`Ya existe un usuario "${c.a}", no se puede renombrar "${c.de}" a eso`);
        }

        db.prepare('UPDATE users SET username = ?, hash = ? WHERE username = ?').run(c.a, hash444, c.de);
        db.prepare('UPDATE user_images SET username = ? WHERE username = ?').run(c.a, c.de);
        db.prepare('UPDATE user_images SET filedesc = ? WHERE username = ?').run(c.filedesc, c.a);

        // la fila en profiles es opcional (ver db.getProfile): puede no existir todavía
        if (db.prepare('SELECT 1 FROM profiles WHERE username = ?').get(c.de)) {
            db.prepare('UPDATE profiles SET username = ?, visible_name = ?, bio = ? WHERE username = ?')
                .run(c.a, c.visible_name, c.bio, c.de);
        } else {
            db.prepare('INSERT INTO profiles (username, visible_name, bio) VALUES (?, ?, ?)')
                .run(c.a, c.visible_name, c.bio);
        }
    }
});

actualizar();

// renombrar las carpetas de imágenes en disco. Esto va DESPUÉS de la
// transacción: si algo de esto fallara, los datos ya quedaron bien
// guardados (son las mismas imágenes, el único problema sería la carpeta).
for (const c of CAMBIOS) {
    const origen = path.join(folderObras, c.de);
    const destino = path.join(folderObras, c.a);
    if (fs.existsSync(origen)) {
        fs.renameSync(origen, destino);
        console.log(`Carpeta renombrada: ${c.de} -> ${c.a}`);
    } else {
        console.log(`(${c.de} no tenía carpeta de imágenes, no hay nada que mover)`);
    }
}

console.log('\nListo. Usuarios nuevos:', CAMBIOS.map(c => `${c.de} -> ${c.a}`).join(', '));
console.log('Todas las contraseñas de estos usuarios ahora son: 444');
console.log('"Moth" no se tocó.');

db.close();
