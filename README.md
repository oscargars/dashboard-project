# Dashboard Personal — código fuente dividido

Este proyecto separa tu `DashboardPersonal.html` (un único archivo de ~8.000
líneas) en archivos pequeños y organizados por apartado, para que sea más
fácil trabajar en él. El archivo final que abres en el navegador **sigue
siendo un único HTML portátil**, igual que siempre — nada cambia en cómo lo
usas día a día.

## 📱 Instalarlo como app en el móvil (PWA)

La carpeta `public/` contiene todo lo necesario para publicarlo como una app
instalable de verdad (icono, pantalla de carga, funciona sin conexión):
`DashboardPersonal.html`, `manifest.json`, `sw.js` y los iconos. Para que
funcione en el móvil, primero hay que alojar esa carpeta en algún sitio con
HTTPS — el doble clic local (`file://`) no permite Service Workers.

**Publicarlo gratis con GitHub Pages:**

1. Crea un repositorio nuevo en GitHub (puede ser privado).
2. Sube el **contenido** de la carpeta `public/` a la raíz del repositorio
   (o a una carpeta `docs/` si prefieres esa opción de GitHub Pages) —
   `DashboardPersonal.html`, `manifest.json`, `sw.js` y los 3 iconos, todos
   juntos en el mismo nivel.
3. En el repositorio: **Settings → Pages → Source**, elige la rama y carpeta
   donde los subiste, y guarda.
4. GitHub te da una URL parecida a
   `https://tu-usuario.github.io/tu-repositorio/DashboardPersonal.html`.
   Tarda un par de minutos en activarse la primera vez.

**Instalarlo en el móvil:**

- **Android (Chrome):** abre esa URL, toca el menú (⋮) → "Instalar app" o
  "Añadir a pantalla de inicio".
- **iPhone (Safari):** abre esa URL, toca el icono de compartir (□↑) →
  "Añadir a pantalla de inicio".

Con esto tendrás un icono propio, se abrirá sin barra de navegador, y
seguirá funcionando aunque no tengas conexión (el Service Worker cachea
todo lo necesario la primera vez que lo abres con internet).

⚠️ **Sobre tus datos:** los datos viven en el almacenamiento del navegador
(`localStorage`), que está ligado a cada origen (dirección web). Si ya
usabas el dashboard como archivo local o en otra dirección, esos datos
**no se trasladan solos** a la nueva instalación — exporta primero un backup
cifrado desde la versión antigua y luego impórtalo en la nueva una vez
instalada.

Cada vez que cambies algo en `src/` y quieras actualizar la versión
publicada, ejecuta `node build.js` (regenera `public/DashboardPersonal.html`)
y vuelve a subir esa carpeta a GitHub.

## Estructura

```
dashboard-project/
├── build.js                   ← script que reconstruye el HTML final
├── public/                    ← lo que subes a GitHub Pages / hosting
│   ├── DashboardPersonal.html   (generado)
│   ├── manifest.json
│   ├── sw.js
│   ├── icon-192.png
│   ├── icon-512.png
│   └── apple-touch-icon.png
└── src/
    ├── template-head-top.html   (meta tags, <title>, librerías externas)
    ├── template-body.html       (todo el HTML visible: pantallas, modales...)
    ├── template-tail.html       (cierre de </body></html>)
    ├── css/styles.css           (todos los estilos)
    ├── embeds/                  (herramientas autocontenidas, se incrustan tal cual en un iframe)
    │   ├── calculadora.html
    │   ├── temporizador.html
    │   └── biblioteca-series.html   (apartado "Mis Series")
    └── js/
        ├── 00-core.js             (estado global, navegación, PIN, autoguardado)
        ├── 01-trash.js            (Papelera)
        ├── 02-pwa-readonly.js     (instalación como app + modo solo lectura)
        ├── 03-search.js           (buscador global)
        ├── 04-finance.js          (Economía: movimientos, presupuestos, gráficos)
        ├── 05-loans.js            (préstamos/deudas y resumen del día)
        ├── 06-birthdays.js        (Cumpleaños y eventos)
        ├── 07-shopping.js         (Compras: lista, wishlist, pedidos)
        ├── 08-calendar-notes.js   (Calendario: notas por día)
        ├── 09-tools.js            (carga de las herramientas de src/embeds)
        ├── 10-savings.js          (huchas / metas de ahorro)
        ├── 11-notes.js            (Notas)
        ├── 12-tasks.js            (Tareas: Lista, Kanban, Matriz)
        ├── 13-contacts.js         (Contactos)
        ├── 14-media.js            (Reseñas)
        ├── 16-passgen.js          (generador de contraseñas)
        ├── 17-crypto-backup.js    (cifrado AES + backup/importación)
        ├── 18-food.js             (Alimentación: diario, menú semanal, plantillas)
        └── 19-water.js            (Agua: anotación diaria dentro de Alimentación)
```

**Herramientas embebidas (`src/embeds/`)**: para añadir otra herramienta
autocontenida basta con dejar su `.html` en esa carpeta, añadir un marco
`<iframe>` en `template-body.html` y una función `goTo...()` en
`09-tools.js`. `build.js` las incrusta en base64 y se cargan la primera vez
que se abren. Comparten el almacenamiento del navegador con el dashboard, así
que cada una debe usar claves de `localStorage` propias (hoy: `bib1`,
`calc_*`, `timerState`, `theme`) y distintas de las del dashboard (`dashboard_*`).

Los archivos JS se cargan en ese orden exacto (00, 01, 02...) porque muchas
funciones comparten variables globales entre sí — igual que ocurría dentro
del único archivo original. Por eso llevan el número delante: para que nadie
cambie el orden sin querer.

## Cómo usarlo

**Para editar algo:** abre el archivo `.js` o `.css` correspondiente dentro
de `src/`, en vez del HTML gigante. Por ejemplo, para tocar Tareas, editas
`src/js/12-tasks.js`.

**Para generar el HTML final** (el que realmente abres en el navegador o
subes a GitHub Pages), ejecuta desde una terminal, dentro de esta carpeta:

```bash
node build.js
```

Necesitas tener [Node.js](https://nodejs.org) instalado (no hace falta nada
más, no usa ninguna librería externa). Esto regenera `public/DashboardPersonal.html`
a partir de todo lo que haya en `src/`.

**Flujo de trabajo recomendado:**
1. Pide los cambios como siempre.
2. Los cambios se aplican sobre los archivos dentro de `src/`.
3. Se ejecuta `node build.js` para regenerar el HTML final en `public/`.
4. Para uso local: abres `public/DashboardPersonal.html` como siempre — un
   solo archivo, sin servidor, sin instalación.
   Para uso como app móvil: subes de nuevo la carpeta `public/` a GitHub.

## Por qué así y no con módulos de JavaScript "de verdad"

Se valoró usar `import`/`export` (módulos ES) para que cada archivo declare
explícitamente de qué depende. Se descartó por dos motivos:

1. Los navegadores bloquean por seguridad cargar módulos JS cuando abres un
   HTML con doble clic (protocolo `file://`) — necesitarías un servidor local
   solo para abrir tu propio dashboard.
2. El código ya existente comparte variables y funciones libremente entre
   secciones (por ejemplo, casi todos los apartados usan `categories`,
   `markUnsaved()`, `moveToTrash()`...). Convertirlo a módulos habría exigido
   reescribir cientos de referencias cruzadas, con mucho riesgo de romper
   algo que ya funciona, para un beneficio principalmente estético.

Este enfoque (separar para editar, unir para ejecutar) da lo mismo en la
práctica — archivos pequeños y manejables — sin ese riesgo ni esa
complicación añadida.

## Verificación

El HTML generado por `build.js` (antes de añadir el manifest/PWA reales) fue
comprobado **byte a byte idéntico** al archivo que ya tenías funcionando
(verificado con `md5sum`). El único cambio de comportamiento posterior es el
sistema de instalación como app, que solo se activa cuando el archivo se
aloja por HTTPS junto a sus archivos hermanos — abrir el HTML suelto sigue
funcionando exactamente igual que siempre.

