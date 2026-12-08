  /* Herramientas independientes: Calculadora, Temporizador y Mis Series (biblioteca de series).
     Cada una vive en su propio iframe aislado (srcdoc), así que su código no interfiere con el
     del dashboard. El HTML de cada herramienta está en src/embeds/ y build.js lo incrusta. */

  function decodeEmbeddedTool(key) {
    const binary = atob(EMBEDDED_TOOLS_B64[key]);
    const bytes = Uint8Array.from(binary, c => c.charCodeAt(0));
    return new TextDecoder('utf-8').decode(bytes);
  }

  // Se carga solo la primera vez que se abre. Después el iframe se queda cargado (solo se
  // oculta), así que el temporizador sigue corriendo y la calculadora conserva su estado
  // aunque navegues a otro apartado y vuelvas.
  function loadEmbeddedTool(frameId, key) {
    const frame = document.getElementById(frameId);
    if (!frame || frame.dataset.loaded) return;
    frame.srcdoc = decodeEmbeddedTool(key);
    frame.dataset.loaded = 'true';
  }

  function goToCalculator() {
    hideAllViewports();
    document.getElementById('homeScreen').style.display = 'none';
    document.getElementById('backHomeBar').style.display = 'flex';
    document.getElementById('calculatorViewport').style.display = 'block';
    loadEmbeddedTool('calculatorFrame', 'calculadora');
  }

  function goToTimer() {
    hideAllViewports();
    document.getElementById('homeScreen').style.display = 'none';
    document.getElementById('backHomeBar').style.display = 'flex';
    document.getElementById('timerViewport').style.display = 'block';
    loadEmbeddedTool('timerFrame', 'temporizador');
  }

  function goToSeriesLibrary() {
    hideAllViewports();
    document.getElementById('homeScreen').style.display = 'none';
    document.getElementById('backHomeBar').style.display = 'flex';
    document.getElementById('seriesLibraryViewport').style.display = 'block';
    loadEmbeddedTool('seriesLibraryFrame', 'biblioteca-series');
  }
