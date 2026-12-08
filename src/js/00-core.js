  let currentDate = new Date();
  let selectedDateKey = '';
  let activeView = 'calendar'; // 'calendar', 'list', 'year'
  let isDarkMode = false;
  let isPrivacyMode = false;
  let isReadOnlyMode = false;
  let hasUnsavedChanges = false;
  let temporaryTicketBase64 = '';
  let activeMediaTypeTab = 'animes';
  let activeMediaStatusTab = 'siguiendo';
  let securityPin = localStorage.getItem('dashboard_pin') || '';

  let financeData = {};
  let templates = [];
  let goals = [];
  let debts = [];
  let notes = [];
  let tasks = [];
  let taskXpTotal = 0;
  let contacts = [];
  let mediaReviews = [];
  let budgets = {};
  let birthdays = [];
  let currentBirthdayMonth = null;
  let activeBirthdayViewMode = 'year';
  let activeBirthdayMonthViewMode = 'calendar';
  let shoppingList = [];
  let shoppingAisles = ['Frutas/Verduras', 'Carnicería/Pescadería', 'Lácteos', 'Limpieza', 'Bebidas', 'Panadería', 'Otros'];
  let wishlist = [];
  let packages = [];
  let calendarNotes = [];
  let activeShoppingTab = 'lista';
  let pendingGenericExpenseCallback = null;
  let trashBin = [];
  let meals = {};
  let mealTemplates = [];
  let water = {};
  let waterSettings = { goal: 2000 };
  let categories = ["Comida", "Vivienda", "Transporte", "Ocio", "Servicios", "Salario", "Bizum", "Otros"];

  let categoryChartInstance = null;
  let comparisonChartInstance = null;
  let trendChartInstance = null;
  let yearComparisonChartInstance = null;

  const monthNames = ["Enero", "Febrero", "Marzo", "Abril", "Mayo", "Junio", "Julio", "Agosto", "Septiembre", "Octubre", "Noviembre", "Diciembre"];
  const weekDays = ["Lun", "Mar", "Mié", "Jue", "Vie", "Sáb", "Dom"];
  const tagColorPalette = ["#4f46e5", "#ef4444", "#f59e0b", "#10b981", "#06b6d4", "#8b5cf6", "#ec4899", "#64748b"];

  // Comprobar PIN al cargar la página
  window.addEventListener('DOMContentLoaded', () => {
    setupPwaInstallability();
    if (securityPin && securityPin.trim() !== '') {
      document.getElementById('pinLockScreen').style.display = 'flex';
    } else {
      restoreFromAutoSave();
      applyRecurringTemplates();
    }
  });

  function unlockApp() {
    const val = document.getElementById('unlockPinInput').value;
    if (val === securityPin) {
      document.getElementById('pinLockScreen').style.display = 'none';
      document.getElementById('unlockPinInput').value = '';
      restoreFromAutoSave();
      applyRecurringTemplates();
    } else {
      alert("PIN o contraseña incorrecta.");
    }
  }

  function openPinConfigModal() {
    document.getElementById('configPinInput').value = securityPin;
    document.getElementById('pinConfigModalBackdrop').style.display = 'flex';
  }
  function closePinConfigModal() {
    document.getElementById('pinConfigModalBackdrop').style.display = 'none';
  }
  function savePinConfig() {
    const p = document.getElementById('configPinInput').value.trim();
    securityPin = p;
    localStorage.setItem('dashboard_pin', p);
    closePinConfigModal();
    alert(p ? "PIN de seguridad configurado correctamente." : "Protección por PIN desactivada.");
  }

  function goToApp() {
    document.getElementById('homeScreen').style.display = 'none';
    document.getElementById('backHomeBar').style.display = 'flex';
    document.getElementById('appViewport').style.display = 'grid';
    renderApp();
  }

  function goToNotes() {
    document.getElementById('homeScreen').style.display = 'none';
    document.getElementById('backHomeBar').style.display = 'flex';
    document.getElementById('notesViewport').style.display = 'block';
    renderNotesList();
  }

  function goToTasks() {
    document.getElementById('homeScreen').style.display = 'none';
    document.getElementById('backHomeBar').style.display = 'flex';
    document.getElementById('tasksViewport').style.display = 'block';
    renderTasksList();
  }

  function goToPasswordGenerator() {
    hideAllViewports();
    document.getElementById('homeScreen').style.display = 'none';
    document.getElementById('backHomeBar').style.display = 'flex';
    document.getElementById('passViewport').style.display = 'block';
    generatePassword();
  }

  function goToContacts() {
    document.getElementById('homeScreen').style.display = 'none';
    document.getElementById('backHomeBar').style.display = 'flex';
    document.getElementById('contactsViewport').style.display = 'block';
    renderContactsList();
  }

  function goToMediaReviews() {
    document.getElementById('homeScreen').style.display = 'none';
    document.getElementById('backHomeBar').style.display = 'flex';
    document.getElementById('mediaViewport').style.display = 'block';
    renderMediaList();
  }

  function goToBirthdays() {
    hideAllViewports();
    document.getElementById('homeScreen').style.display = 'none';
    document.getElementById('backHomeBar').style.display = 'flex';
    document.getElementById('birthdaysViewport').style.display = 'block';
    currentBirthdayMonth = null;
    document.getElementById('birthdayMonthView').style.display = 'none';
    document.getElementById('birthdayYearGrid').style.display = 'grid';
    setBirthdayViewMode('year');
    renderBirthdaysCalendar();
  }

  function goToTrash() {
    hideAllViewports();
    document.getElementById('homeScreen').style.display = 'none';
    document.getElementById('backHomeBar').style.display = 'flex';
    document.getElementById('trashViewport').style.display = 'block';
    renderTrashList();
  }

  // Lista única de todos los apartados. Al abrir cualquiera (sobre todo desde los botones
  // flotantes, que se pueden pulsar estando ya dentro de otro apartado) se ocultan primero
  // todos los demás para que nunca se queden dos apartados apilados en pantalla.
  const ALL_VIEWPORT_IDS = [
    'appViewport', 'notesViewport', 'tasksViewport', 'passViewport', 'contactsViewport',
    'mediaViewport', 'birthdaysViewport', 'shoppingViewport',
    'calendarNotesViewport', 'calculatorViewport', 'timerViewport', 'seriesLibraryViewport', 'trashViewport', 'foodViewport'
  ];
  function hideAllViewports() {
    ALL_VIEWPORT_IDS.forEach(id => {
      const el = document.getElementById(id);
      if (el) el.style.display = 'none';
    });
  }

  function goHome() {
    document.getElementById('homeScreen').style.display = 'flex';
    document.getElementById('backHomeBar').style.display = 'none';
    hideAllViewports();
    renderHomeBirthdaysBanner();
    renderHomeTodayBirthdayBanner();
    renderHomeTodaySummary();
    renderHomeExportWarning();
  }

  window.addEventListener('beforeunload', function (e) {
    if (hasUnsavedChanges) {
      e.preventDefault();
      e.returnValue = '';
    }
  });

  let autoSaveTimeout = null;

  function markUnsaved() {
    hasUnsavedChanges = true;
    const badge = document.getElementById('saveStatus');
    badge.innerText = '⚠️ Cambios sin guardar';
    badge.className = 'save-status-badge status-unsaved';
    scheduleAutoSave();
  }

  function markSaved() {
    hasUnsavedChanges = false;
    const badge = document.getElementById('saveStatus');
    badge.innerText = '✅ Guardado';
    badge.className = 'save-status-badge status-saved';
  }

  // Autoguardado local: guarda una copia en el navegador (localStorage) para
  // no perder los cambios si se recarga la página sin exportar. NO sustituye
  // a la exportación manual (que sigue siendo tu backup portable/real).
  function scheduleAutoSave() {
    clearTimeout(autoSaveTimeout);
    autoSaveTimeout = setTimeout(autoSaveToLocalStorage, 800);
  }

  function autoSaveToLocalStorage() {
    try {
      const snapshot = {
        finances: financeData, templates, goals, debts, notes, tasks, taskXpTotal,
        contacts, mediaReviews, budgets,
        birthdays, shoppingList, shoppingAisles, wishlist, packages, calendarNotes,
        trashBin, meals, mealTemplates, water, waterSettings, categories, savedAt: new Date().toISOString()
      };
      localStorage.setItem('dashboard_autosave', JSON.stringify(snapshot));
    } catch (e) {
      console.error('No se pudo autoguardar en localStorage:', e);
    }
  }

  // Sincronización entre pestañas: si otra pestaña con este mismo dashboard
  // guarda cambios, avisa aquí en vez de sobrescribir en silencio (para no
  // perder ediciones que aún no hayas terminado en esta pestaña).
  let ignoreNextStorageEvent = false;
  window.addEventListener('storage', (e) => {
    if (e.key === 'dashboard_autosave' && e.newValue && !ignoreNextStorageEvent) {
      showCrossTabSyncBanner();
    }
  });

  function showCrossTabSyncBanner() {
    if (document.getElementById('crossTabSyncBanner')) return;
    const banner = document.createElement('div');
    banner.id = 'crossTabSyncBanner';
    banner.style.cssText = 'position:fixed; bottom:16px; left:50%; transform:translateX(-50%); background:var(--primary); color:white; padding:10px 16px; border-radius:8px; z-index:9999; font-size:0.85rem; display:flex; gap:10px; align-items:center; box-shadow:0 4px 12px rgba(0,0,0,0.25);';
    banner.innerHTML = `
      <span>🔄 Hay cambios más recientes en otra pestaña.</span>
      <button onclick="restoreFromAutoSave(); document.getElementById('crossTabSyncBanner').remove();" style="background:white; color:var(--primary); border:none; border-radius:6px; padding:4px 10px; cursor:pointer; font-weight:600;">Actualizar</button>
      <button onclick="document.getElementById('crossTabSyncBanner').remove();" style="background:none; border:1px solid white; color:white; border-radius:6px; padding:4px 10px; cursor:pointer;">Ignorar</button>
    `;
    document.body.appendChild(banner);
  }

  function restoreFromAutoSave() {
    const raw = localStorage.getItem('dashboard_autosave');
    if (!raw) return;
    try {
      const data = JSON.parse(raw);
      financeData = data.finances || {};
      templates = data.templates || [];
      goals = data.goals || [];
      debts = data.debts || [];
      notes = data.notes || [];
      tasks = data.tasks || [];
      taskXpTotal = data.taskXpTotal || 0;
      contacts = data.contacts || [];
      mediaReviews = data.mediaReviews || [];
      budgets = data.budgets || {};
      birthdays = data.birthdays || [];
      shoppingList = data.shoppingList || [];
      shoppingAisles = data.shoppingAisles || ['Frutas/Verduras', 'Carnicería/Pescadería', 'Lácteos', 'Limpieza', 'Bebidas', 'Panadería', 'Otros'];
      wishlist = data.wishlist || [];
      packages = data.packages || [];
      calendarNotes = data.calendarNotes || [];
      trashBin = data.trashBin || [];
      meals = data.meals || {};
      mealTemplates = data.mealTemplates || [];
      water = (data.water && typeof data.water === 'object' && !Array.isArray(data.water)) ? data.water : {};
      waterSettings = (data.waterSettings && typeof data.waterSettings === 'object' && !Array.isArray(data.waterSettings)) ? data.waterSettings : { goal: 2000 };
      categories = data.categories || categories;

      renderApp();
      renderNotesList();
      renderTasksList();
      renderContactsList();
      renderMediaList();
      renderBirthdaysCalendar();
      renderHomeBirthdaysBanner();
      renderHomeTodayBirthdayBanner();
      renderShoppingAisleSelect();
      renderShoppingList();
      renderWishlistGrid();
      renderPackagesList();
      renderCalNotesYearGrid();
      renderTrashList();
      renderFood();

      const when = data.savedAt ? new Date(data.savedAt).toLocaleString('es-ES') : '';
      showCopyToast(`🔄 Sesión anterior recuperada automáticamente (${when})`);
    } catch (e) {
      console.error('No se pudo restaurar el autoguardado:', e);
    }
  }

  function clearAutoSave() {
    localStorage.removeItem('dashboard_autosave');
  }

