# Tirada de globos

| Pantalla | Dirección | Quién la usa |
|---|---|---|
| Inscripción | `/inscripcion` | Quien apunta a los tiradores |
| Árbitro carabina / pistola | `/arbitro/carabina`, `/arbitro/pistola` | Cada árbitro (móvil o PC) |
| Clasificación | `/clasificacion` | Ordenador (se actualiza cada 10 s) |
| Podios | `/tv` | Televisión (doble clic = pantalla completa) |
| Sorteo aleatorio | `/sorteo` | En una pantalla indicas el máximo y quitas los números que no entran; en otra gira la ruleta |
| Configuración | `/config` | Nº de series, tiempo del carrusel, copia en CSV (descargar e importar), borrar todo |

Orden: más globos en total. Empate: gana la mejor última serie, después la
anterior, etc. Si todas coinciden, comparten puesto.

Cada tirador recibe al apuntarse un número (01, 02…), el mismo en las dos
categorías, que sirve para el sorteo. Vuelve a empezar al borrar todo.

Los niños (casilla «Niño/a» en la inscripción) tienen su propia clasificación en
cada categoría y no aparecen en la general.

## Subirla a Vercel

1. Sube el proyecto a GitHub e impórtalo en Vercel (o ejecuta `npx vercel` en esta carpeta).
2. En el proyecto de Vercel: **Storage → Create Database → Neon**, y conéctala al proyecto.
   Esto crea la variable `DATABASE_URL`.
3. En **Settings → Environment Variables** añade `APP_PIN` con el PIN que quieras.
4. Vuelve a desplegar (**Redeploy**). Las tablas se crean solas.

## El día de la tirada

Abre `/clasificacion` en el ordenador. Abre `/tv` en otra ventana, arrástrala a la
televisión y haz doble clic (o F11). El PIN se pide una vez en cada terminal que escribe.

## Probar en tu ordenador

    npm install
    npm run dev

Sin `DATABASE_URL` usa una base de datos local de pruebas en `.datos-local/`.

Con la aplicación en marcha, `npm run seed` añade tiradores y resultados de ejemplo.
