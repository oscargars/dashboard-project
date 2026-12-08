  /* Búsqueda Global */
  function runGlobalSearch() {
    const q = document.getElementById('globalSearchInput').value.toLowerCase().trim();
    const resultsBox = document.getElementById('globalSearchResults');

    if (!q || q.length < 2) {
      resultsBox.style.display = 'none';
      resultsBox.innerHTML = '';
      return;
    }

    let results = [];

    Object.keys(financeData).forEach(dateKey => {
      (financeData[dateKey] || []).forEach(item => {
        const haystack = `${item.desc} ${item.note || ''} ${item.category || ''}`.toLowerCase();
        if (haystack.includes(q)) {
          results.push({ type: 'Movimiento', label: `${item.desc} (${dateKey})`, action: `openFromSearchMovement('${dateKey}')` });
        }
      });
    });

    notes.forEach(n => {
      const haystack = `${n.title} ${n.content || ''}`.toLowerCase();
      if (haystack.includes(q)) {
        results.push({ type: 'Nota', label: n.title, action: 'goToNotes()' });
      }
    });

    tasks.forEach(t => {
      if (t.text.toLowerCase().includes(q)) {
        results.push({ type: 'Tarea', label: t.text, action: 'goToTasks()' });
      }
    });

    contacts.forEach(c => {
      const phones = c.phones || (c.phone ? [c.phone] : []);
      const emails = c.emails || (c.email ? [c.email] : []);
      const haystack = `${c.name} ${phones.join(' ')} ${emails.join(' ')}`.toLowerCase();
      if (haystack.includes(q)) {
        results.push({ type: 'Contacto', label: c.name, action: 'goToContacts()' });
      }
    });

    mediaReviews.forEach(m => {
      if (m.title.toLowerCase().includes(q)) {
        results.push({ type: 'Reseña', label: m.title, action: 'goToMediaReviews()' });
      }
    });

    birthdays.forEach(b => {
      if (b.name.toLowerCase().includes(q)) {
        results.push({ type: 'Cumpleaños/Evento', label: b.name, action: 'goToBirthdays()' });
      }
    });

    shoppingList.forEach(item => {
      if (item.name.toLowerCase().includes(q)) {
        results.push({ type: 'Lista de la Compra', label: item.name, action: 'goToShopping()' });
      }
    });

    wishlist.forEach(item => {
      if (item.name.toLowerCase().includes(q)) {
        results.push({ type: 'Wishlist', label: item.name, action: 'goToShopping()' });
      }
    });

    packages.forEach(pkg => {
      if ((pkg.product || '').toLowerCase().includes(q)) {
        results.push({ type: 'Pedido', label: pkg.product, action: 'goToShopping()' });
      }
    });

    calendarNotes.forEach(n => {
      if (n.text.toLowerCase().includes(q)) {
        results.push({ type: 'Calendario', label: `${n.text} (${n.date})`, action: 'goToCalendarNotes()' });
      }
    });

    results = results.slice(0, 20);
    renderGlobalSearchResults(results);
  }

  function renderGlobalSearchResults(results) {
    const resultsBox = document.getElementById('globalSearchResults');
    if (results.length === 0) {
      resultsBox.innerHTML = '<div class="global-search-result-item">Sin resultados.</div>';
    } else {
      resultsBox.innerHTML = results.map(r => `
        <div class="global-search-result-item" onclick="${r.action}">
          <span class="gsr-type">${r.type}</span><br>${r.label}
        </div>`).join('');
    }
    resultsBox.style.display = 'block';
  }

  function hideGlobalSearchResults() {
    const resultsBox = document.getElementById('globalSearchResults');
    if (resultsBox) resultsBox.style.display = 'none';
  }

  function openFromSearchMovement(dateKey) {
    goToApp();
    const [y, m] = dateKey.split('-');
    currentDate = new Date(parseInt(y), parseInt(m) - 1, 1);
    activeView = 'calendar';
    renderApp();
    setTimeout(() => openModal(dateKey), 150);
  }

