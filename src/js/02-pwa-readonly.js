  // Intenta hacer el dashboard instalable como app (icono en escritorio/móvil)
  // registrando el Service Worker real (sw.js). El manifest.json y los iconos
  // ya se enlazan directamente en el <head> como archivos normales.
  //
  // SOLO funciona si este archivo se sirve por http/https junto a sus archivos
  // hermanos (manifest.json, sw.js, iconos) — por ejemplo alojado en GitHub
  // Pages. Si se abre como archivo local (file://) o falta algún archivo
  // hermano, el navegador simplemente no ofrecerá instalarlo ni funcionar
  // offline, pero el resto del dashboard sigue funcionando con normalidad.
  function setupPwaInstallability() {
    try {
      if ('serviceWorker' in navigator && (location.protocol === 'https:' || location.hostname === 'localhost')) {
        navigator.serviceWorker.register('sw.js').catch(() => {
          // Silencioso: si no existe sw.js junto a este HTML (ej. abierto suelto
          // por file://), el dashboard sigue funcionando igual sin él.
        });
      }
    } catch (e) {
      // Cualquier fallo aquí nunca debe romper el resto del dashboard.
    }
  }

  function toggleReadOnlyMode() {
    isReadOnlyMode = !isReadOnlyMode;
    document.body.classList.toggle('readonly-mode', isReadOnlyMode);
    document.getElementById('readOnlyBtn').classList.toggle('floating-side-btn-active', isReadOnlyMode);
  }
