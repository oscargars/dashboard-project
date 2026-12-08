  /* Papelera de reciclaje: guarda una copia de lo borrado durante 15 días o hasta que se vacíe a mano */
  const trashTypeLabels = {
    movimiento: '💶 Movimiento', deuda: '🤝 Deuda',
    cumpleanos: '🎂 Cumpleaños/Evento', meta: '🐷 Hucha', nota: '📝 Nota',
    tarea: '✅ Tarea', contacto: '📇 Contacto', reseña: '🎬 Reseña',
    compra: '🛒 Producto de la Compra', deseo: '🎁 Artículo de la Wishlist', paquete: '📦 Pedido',
    nota_dia: '🗓️ Nota del Calendario', comida: '🍽️ Comida', agua: '💧 Agua del día'
  };

  function moveToTrash(type, label, data, extra = {}) {
    trashBin.unshift({ trashId: Date.now() + Math.random(), type, label, data, extra, deletedAt: new Date().toISOString() });
    if (trashBin.length > 100) trashBin = trashBin.slice(0, 100);
    markUnsaved();
  }

  function restoreFromTrash(trashId) {
    const entry = trashBin.find(t => t.trashId === trashId);
    if (!entry) return;

    switch (entry.type) {
      case 'movimiento':
        if (!financeData[entry.extra.dateKey]) financeData[entry.extra.dateKey] = [];
        financeData[entry.extra.dateKey].push(entry.data);
        break;
      case 'deuda': debts.push(entry.data); break;
      case 'cumpleanos': birthdays.push(entry.data); break;
      case 'meta': goals.push(entry.data); break;
      case 'nota': notes.push(entry.data); break;
      case 'tarea': tasks.push(entry.data); break;
      case 'contacto': contacts.push(entry.data); break;
      case 'reseña': mediaReviews.push(entry.data); break;
      case 'compra': shoppingList.push(entry.data); break;
      case 'deseo': wishlist.push(entry.data); break;
      case 'paquete': packages.push(entry.data); break;
      case 'nota_dia': calendarNotes.push(entry.data); break;
      case 'comida':
        if (!meals[entry.extra.dateKey]) meals[entry.extra.dateKey] = [];
        meals[entry.extra.dateKey].push(entry.data);
        break;
      case 'agua':
        water[entry.extra.dateKey] = (Array.isArray(water[entry.extra.dateKey]) ? water[entry.extra.dateKey] : []).concat(entry.data);
        break;
    }

    trashBin = trashBin.filter(t => t.trashId !== trashId);
    markUnsaved();
    renderApp();
    renderNotesList();
    renderTasksList();
    renderContactsList();
    renderMediaList();
    renderBirthdaysCalendar();
    renderHomeBirthdaysBanner();
    renderHomeTodayBirthdayBanner();
    renderShoppingList();
    renderWishlistGrid();
    renderPackagesList();
    renderCalNotesYearGrid();
    renderFood();
    renderTrashList();
    showCopyToast('♻️ Elemento restaurado');
  }

  function permanentlyDeleteFromTrash(trashId) {
    trashBin = trashBin.filter(t => t.trashId !== trashId);
    markUnsaved();
    renderTrashList();
  }

  function emptyTrash() {
    trashBin = [];
    markUnsaved();
    renderTrashList();
  }

  function renderTrashList() {
    const list = document.getElementById('trashList');
    if (!list) return;
    list.innerHTML = '';

    if (trashBin.length === 0) {
      list.innerHTML = '<p style="color:var(--subtext); font-size:0.9rem;">La papelera está vacía.</p>';
      return;
    }

    trashBin.forEach(entry => {
      const when = new Date(entry.deletedAt).toLocaleString('es-ES', { day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit' });
      list.innerHTML += `
        <div class="reminder-card">
          <div>
            <div style="font-weight: 600;">${trashTypeLabels[entry.type] || entry.type}: ${entry.label}</div>
            <div class="reminder-date">Eliminado el ${when}</div>
          </div>
          <div style="display:flex; gap:6px;">
            <button class="btn-cyan hide-on-readonly" onclick="restoreFromTrash(${entry.trashId})">♻️ Restaurar</button>
            <button class="btn-danger hide-on-readonly" onclick="permanentlyDeleteFromTrash(${entry.trashId})">Borrar def.</button>
          </div>
        </div>`;
    });
  }

  function formatAmount(val, isIncome = true) {
    if (isPrivacyMode) return '**** €';
    return `${isIncome ? '+' : '-'}${val.toFixed(2)} €`;
  }

  function formatGenericAmount(val) {
    if (isPrivacyMode) return '**** €';
    return `${val.toFixed(2)} €`;
  }

  function showCopyToast(message) {
    const toast = document.getElementById('copyToast');
    if (message) toast.innerText = message;
    else toast.innerText = '¡Copiado al portapapeles!';
    toast.style.display = 'block';
    setTimeout(() => {
      toast.style.display = 'none';
    }, 2200);
  }

  function copyToClipboard(text, typeName = 'Texto') {
    navigator.clipboard.writeText(text).then(() => {
      showCopyToast();
    });
  }

  function renderApp() {
    updateCategorySelects();
    updateTagFilterSelect();
    renderDebtsList();
    renderGoalsList();
    const mainArea = document.getElementById('mainContentArea');
    const yearArea = document.getElementById('yearView');

    if (activeView === 'year') {
      mainArea.style.display = 'none';
      yearArea.style.display = 'block';
      renderYearView();
    } else {
      mainArea.style.display = 'block';
      yearArea.style.display = 'none';

      if (activeView === 'list') {
        document.getElementById('calendar').style.display = 'none';
        document.getElementById('listView').style.display = 'block';
        renderListView();
      } else {
        document.getElementById('calendar').style.display = 'grid';
        document.getElementById('listView').style.display = 'none';
        renderCalendar();
      }
    }
  }

  function updateCategorySelects() {
    const filter = document.getElementById('categoryFilter');
    const input = document.getElementById('categoryInput');
    const tplInput = document.getElementById('tplCategory');

    const selectedFilter = filter.value;
    filter.innerHTML = '<option value="">Todas las categorías</option>';
    input.innerHTML = '';
    tplInput.innerHTML = '';

    categories.forEach(cat => {
      filter.innerHTML += `<option value="${cat}">${cat}</option>`;
      input.innerHTML += `<option value="${cat}">${cat}</option>`;
      tplInput.innerHTML += `<option value="${cat}">${cat}</option>`;
    });
    filter.value = selectedFilter;
  }

  function updateTagFilterSelect() {
    const tagFilter = document.getElementById('tagFilter');
    const selectedTag = tagFilter.value;
    
    const allTagsSet = new Set();
    Object.keys(financeData).forEach(dateKey => {
      (financeData[dateKey] || []).forEach(item => {
        if (item.tags) {
          item.tags.split(' ').forEach(t => {
            const cleanT = t.trim();
            if (cleanT.startsWith('#')) {
              allTagsSet.add(cleanT);
            }
          });
        }
      });
    });

    tagFilter.innerHTML = '<option value="">Todas las etiquetas</option>';
    allTagsSet.forEach(tag => {
      tagFilter.innerHTML += `<option value="${tag}">${tag}</option>`;
    });
    tagFilter.value = selectedTag;
  }

  function filterTag(tagName) {
    document.getElementById('tagFilter').value = tagName;
    renderApp();
  }

  function openAntSimulatorModal() {
    document.getElementById('antModalBackdrop').style.display = 'flex';
    calculateAntExpenses();
  }

  function closeAntSimulatorModal() {
    document.getElementById('antModalBackdrop').style.display = 'none';
  }

  function calculateAntExpenses() {
    const dailyVal = parseFloat(document.getElementById('antDailyInput').value) || 0;
    const monthly = dailyVal * 30;
    const yearly = dailyVal * 365;
    const fiveYears = yearly * 5;

    document.getElementById('antMonthlyResult').innerText = formatGenericAmount(monthly);
    document.getElementById('antYearlyResult').innerText = formatGenericAmount(yearly);
    document.getElementById('antFiveYearsResult').innerText = formatGenericAmount(fiveYears);
  }

  function togglePrivacyMode() {
    isPrivacyMode = !isPrivacyMode;
    const track = document.getElementById('privacyTrack');
    track.classList.toggle('active', isPrivacyMode);
    renderApp();
  }


