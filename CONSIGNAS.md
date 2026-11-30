# CONSIGNA DEL TRABAJO


Desarrollar, a partir de la estructura de sitio y los recursos vistos en clase (proyecto modelo de la última clase), un sitio web artístico de caracter colaborativo. Esto significa que los usuarios (después de hacer login en el sitio) pueden subir información de algún tipo (texto, imágenes, contestar encuestas, etc) y esta información creará una obra de arte visual colaborativa a partir de la representación de los datos.

El sitio de cumplir con las siguientes especificaciones:

+ Temática clara y estilo coherente en cada una de las páginas (endpoints).
+ Sistema de registro e ingreso de usuario.
+ Contar con una página de usuario donde cada usuario/a pueda administrar su perfil e información: cargar, borrar, editar datos, etc.
+ Por lo menos un sketch en p5.js
+ Una visualización en forma de obra de arte compuesta de la información contribuida por los/las usuarios/as.

***

# TAREAS

> ###### Tachar las ya realizadas e ir agregando tareas faltantes (se usa doble ~)

- ~~Navegación por enlaces~~
- ~~Endpoints definidos~~
- Estética (falta unificar el estilo en todas las páginas)
- ~~Logueo e inicio de sesión~~
- ~~Página sin logueo, con obra en p5~~
- ~~Collage 2D (sketch p5)~~
- ~~Subida de datos registrada en base de datos (tabla user_images, como el modelo de cátedra)~~
- ~~Conexión con p5 vía loadJSON + endpoint /obra/data (como el modelo de cátedra)~~
- Collage 3D (sketch p5) (solo si hay tiempo)


### PÁGINAS

- ~~Perfil de usuario con obra p5 interactiva, galería y configuracion para editar sus datos e imagenes subidas.~~
- ~~Espacio para obra comunitaria~~
- ~~Feed con obras subidas de distintos usuarios~~
- ~~Perfil de usuario dinamico (no el de la persona logueada)~~


***

## ANOTACIONES

- Collage 2D reutilizado para el global pero sin interacción, si con movimiento de las imagenes (quizas cambios de color o transparecia en el tiempo, mientras no sea muy complicado)
- Cada imagen subida queda registrada en la tabla `user_images` (username, filehash, filename, filedesc) con una descripción que escribe quien la sube. El sketch de cada collage y el de la obra colectiva piden esos datos al servidor con `loadJSON('/obra/data')` o `loadJSON('/obra/data/<usuario>')`, igual que en la guía de la clase 11.


# NOTAS

falta terminar la estética

puede probar iniciando sesión con usuario y contraseña **prueba1** para ambos campos y ahi ver probar el collage que se genera, tiene distintos botones para jugar.
