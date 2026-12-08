  /* Cumpleaños, Fiestas y Eventos (fecha anual recurrente) */
  const birthdayTypeLabels = { cumpleanos: '🎂 Cumpleaños', fiesta: '🎉 Fiesta', evento: '📌 Evento' };

  // Genera y descarga un archivo .ics estándar (RFC 5545) importable en Google Calendar, Outlook, etc.
  function icsEscape(text) {
    return String(text || '').replace(/([,;])/g, '\\$1').replace(/\n/g, '\\n');
  }
  function toIcsDate(dateStr) {
    return dateStr.replace(/-/g, '');
  }
  function downloadIcsFile(filename, vevents) {
    const lines = [
      'BEGIN:VCALENDAR',
      'VERSION:2.0',
      'PRODID:-//Dashboard Personal//ES',
      'CALSCALE:GREGORIAN',
      ...vevents,
      'END:VCALENDAR'
    ];
    const icsContent = lines.join('\r\n');
    const blob = new Blob([icsContent], { type: 'text/calendar;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
  }

  function exportBirthdaysToIcs() {
    if (birthdays.length === 0) { alert('No tienes cumpleaños ni eventos guardados.'); return; }
    const vevents = birthdays.map(b => {
      return [
        'BEGIN:VEVENT',
        `UID:birthday-${b.id}@dashboard-personal`,
        `DTSTAMP:${toIcsDate(new Date().toISOString().slice(0, 10))}T000000Z`,
        `DTSTART;VALUE=DATE:${toIcsDate(b.date)}`,
        `SUMMARY:${icsEscape((birthdayTypeLabels[b.type] || '').replace(/^\S+\s/, '') + ' ' + b.name)}`,
        b.note ? `DESCRIPTION:${icsEscape(b.note)}` : '',
        'RRULE:FREQ=YEARLY',
        'END:VEVENT'
      ].filter(Boolean).join('\r\n');
    });
    downloadIcsFile('cumpleanos_y_eventos.ics', vevents);
  }

  function openBirthdayModal(id = null) {
    document.getElementById('birthdayEditId').value = '';
    document.getElementById('birthdayNameInput').value = '';
    document.getElementById('birthdayTypeInput').value = 'cumpleanos';
    document.getElementById('birthdayDateInput').value = '';
    document.getElementById('birthdayNoteInput').value = '';
    document.getElementById('birthdayGiftIdeasInput').value = '';
    document.getElementById('birthdayGiftStatusInput').value = '';
    document.getElementById('birthdayGiftBudgetInput').value = '';

    if (id) {
      const b = birthdays.find(x => x.id === id);
      if (b) {
        document.getElementById('birthdayEditId').value = b.id;
        document.getElementById('birthdayNameInput').value = b.name;
        document.getElementById('birthdayTypeInput').value = b.type;
        document.getElementById('birthdayDateInput').value = b.date;
        document.getElementById('birthdayNoteInput').value = b.note || '';
        document.getElementById('birthdayGiftIdeasInput').value = b.giftIdeas || '';
        document.getElementById('birthdayGiftStatusInput').value = b.giftStatus || '';
        document.getElementById('birthdayGiftBudgetInput').value = b.giftBudget || '';
        document.getElementById('birthdayModalTitle').innerText = 'Editar Cumpleaños/Evento';
      }
    } else {
      document.getElementById('birthdayModalTitle').innerText = 'Nuevo Cumpleaños/Evento';
    }

    document.getElementById('birthdayModalBackdrop').style.display = 'flex';
  }

  function closeBirthdayModal() {
    document.getElementById('birthdayModalBackdrop').style.display = 'none';
  }

  function saveBirthday() {
    const editId = document.getElementById('birthdayEditId').value;
    const name = document.getElementById('birthdayNameInput').value.trim();
    const type = document.getElementById('birthdayTypeInput').value;
    const date = document.getElementById('birthdayDateInput').value;
    const note = document.getElementById('birthdayNoteInput').value.trim();
    const giftIdeas = document.getElementById('birthdayGiftIdeasInput').value.trim();
    const giftStatus = document.getElementById('birthdayGiftStatusInput').value;
    const giftBudget = parseFloat(document.getElementById('birthdayGiftBudgetInput').value) || null;
    if (!name || !date) return;

    if (editId) {
      const b = birthdays.find(x => x.id == editId);
      if (b) {
        b.name = name; b.type = type; b.date = date; b.note = note;
        b.giftIdeas = giftIdeas; b.giftStatus = giftStatus; b.giftBudget = giftBudget;
      }
    } else {
      birthdays.push({ id: Date.now(), name, type, date, note, giftIdeas, giftStatus, giftBudget });
    }

    markUnsaved();
    closeBirthdayModal();
    renderBirthdaysCalendar();
    renderHomeBirthdaysBanner();
    renderHomeTodayBirthdayBanner();
    if (currentBirthdayMonth !== null) renderBirthdayMonthGrid(currentBirthdayMonth);
    if (activeBirthdayViewMode === 'proximity') renderBirthdayProximityList();
  }

  function deleteBirthday(id) {
    const item = birthdays.find(b => b.id === id);
    if (item) moveToTrash('cumpleanos', item.name || 'Evento', item);
    birthdays = birthdays.filter(b => b.id !== id);
    markUnsaved();
    renderBirthdaysCalendar();
    renderHomeBirthdaysBanner();
    renderHomeTodayBirthdayBanner();
    if (currentBirthdayMonth !== null) renderBirthdayMonthGrid(currentBirthdayMonth);
    if (activeBirthdayViewMode === 'proximity') renderBirthdayProximityList();
  }

  // Registra el regalo como gasto en Finanzas y marca automáticamente el estado como "Comprado"
  function registerGiftExpense(id) {
    const b = birthdays.find(x => x.id === id);
    if (!b) return;
    openGenericExpenseModal(`Regalo para ${b.name}`, 'Otros', b.giftBudget || 0, () => {
      b.giftStatus = 'comprado';
      markUnsaved();
      renderBirthdaysCalendar();
      if (currentBirthdayMonth !== null) renderBirthdayMonthGrid(currentBirthdayMonth);
      if (activeBirthdayViewMode === 'proximity') renderBirthdayProximityList();
    });
  }

  // Calcula la próxima fecha en la que cae este evento (la fecha se repite cada año)
  function getNextOccurrence(dateStr) {
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const original = new Date(dateStr + 'T00:00:00');
    let next = new Date(today.getFullYear(), original.getMonth(), original.getDate());
    if (next < today) {
      next = new Date(today.getFullYear() + 1, original.getMonth(), original.getDate());
    }
    const diffDays = Math.round((next - today) / 86400000);
    const age = next.getFullYear() - original.getFullYear();
    return { next, diffDays, age };
  }

  // Calcula el signo del zodiaco a partir del mes y día (sin librerías)
  function getZodiacSign(month, day) {
    const signs = [
      { name: 'Capricornio', emoji: '♑', end: [1, 19] }, { name: 'Acuario', emoji: '♒', end: [2, 18] },
      { name: 'Piscis', emoji: '♓', end: [3, 20] }, { name: 'Aries', emoji: '♈', end: [4, 19] },
      { name: 'Tauro', emoji: '♉', end: [5, 20] }, { name: 'Géminis', emoji: '♊', end: [6, 20] },
      { name: 'Cáncer', emoji: '♋', end: [7, 22] }, { name: 'Leo', emoji: '♌', end: [8, 22] },
      { name: 'Virgo', emoji: '♍', end: [9, 22] }, { name: 'Libra', emoji: '♎', end: [10, 22] },
      { name: 'Escorpio', emoji: '♏', end: [11, 21] }, { name: 'Sagitario', emoji: '♐', end: [12, 21] },
      { name: 'Capricornio', emoji: '♑', end: [12, 31] }
    ];
    for (const s of signs) {
      if (month < s.end[0] || (month === s.end[0] && day <= s.end[1])) return s;
    }
    return signs[0];
  }

  function renderCountdownBadge(occ) {
    if (occ.diffDays === 0) return `<span class="birthday-countdown-badge today">¡Es HOY! 🎉</span>`;
    if (occ.diffDays <= 7) return `<span class="birthday-countdown-badge soon">Faltan ${occ.diffDays} día${occ.diffDays > 1 ? 's' : ''}</span>`;
    return `<span class="birthday-countdown-badge later">Faltan ${occ.diffDays} días</span>`;
  }

  const giftStatusLabels = { pensado: '💡 Pensado', comprado: '🛒 Comprado', envuelto: '🎁 Envuelto', entregado: '🚚 Entregado' };

  function setBirthdayViewMode(mode) {
    activeBirthdayViewMode = mode;
    document.getElementById('birthdayViewYearBtn').classList.toggle('active', mode === 'year');
    document.getElementById('birthdayViewProximityBtn').classList.toggle('active', mode === 'proximity');
    document.getElementById('birthdayYearModeContainer').classList.toggle('hidden', mode !== 'year');
    document.getElementById('birthdayProximityContainer').classList.toggle('hidden', mode !== 'proximity');
    if (mode === 'proximity') renderBirthdayProximityList();
  }

  // Lista plana de todos los cumpleaños/eventos ordenada por cercanía a hoy (no alfabética)
  function renderBirthdayProximityList() {
    const list = document.getElementById('birthdayProximityList');
    if (birthdays.length === 0) {
      list.innerHTML = '<p style="color:var(--subtext); font-size:0.9rem;">No tienes cumpleaños ni eventos guardados.</p>';
      return;
    }

    const sorted = [...birthdays].map(b => ({ b, occ: getNextOccurrence(b.date) })).sort((a, b) => a.occ.diffDays - b.occ.diffDays);

    list.innerHTML = sorted.map(({ b, occ }) => {
      const bd = new Date(b.date + 'T00:00:00');
      const zodiac = getZodiacSign(bd.getMonth() + 1, bd.getDate());
      const ageLabel = b.type === 'cumpleanos' ? ` · Cumple ${occ.age} años` : '';
      const giftPill = b.giftStatus ? `<span class="gift-status-pill gift-status-${b.giftStatus}">${giftStatusLabels[b.giftStatus]}</span>` : '';
      return `
        <div class="birthday-proximity-item">
          ${renderContactAvatarHTML({ name: b.name, avatarUrl: '' }, 44)}
          <div style="flex:1;">
            <div style="font-weight:600;">${birthdayTypeLabels[b.type] || '📌'} ${b.name}${ageLabel}</div>
            <div style="font-size:0.75rem; color:var(--subtext);">${zodiac.emoji} ${zodiac.name} · ${b.date.slice(5)}</div>
            <div style="margin-top:4px; display:flex; gap:6px; flex-wrap:wrap;">${renderCountdownBadge(occ)} ${giftPill}</div>
          </div>
          <div style="display:flex; gap:6px;">
            <button class="btn-secondary hide-on-readonly" onclick="openBirthdayModal(${b.id})">✏️</button>
            <button class="btn-danger" onclick="deleteBirthday(${b.id})">✕</button>
          </div>
        </div>`;
    }).join('');
  }

  /* Vista Anual de Cumpleaños y Eventos (12 tarjetas de mes, como la vista anual de finanzas) */

  // Los eventos que caen en un mes, ordenados por día (se repiten cada año, sin importar el año guardado)
  function getBirthdaysForMonth(month) {
    return birthdays
      .filter(b => new Date(b.date + 'T00:00:00').getMonth() === month)
      .sort((a, b) => new Date(a.date + 'T00:00:00').getDate() - new Date(b.date + 'T00:00:00').getDate());
  }

  function exportBirthdaysToPDF() {
    if (birthdays.length === 0) { alert('No tienes cumpleaños ni eventos guardados.'); return; }

    let bodyHtml = `<h1>🎂 Calendario de Cumpleaños y Eventos</h1>`;
    for (let m = 0; m < 12; m++) {
      const monthEvents = getBirthdaysForMonth(m);
      if (monthEvents.length === 0) continue;
      bodyHtml += `<h2>${monthNames[m]}</h2><ul>`;
      monthEvents.forEach(b => {
        const day = new Date(b.date + 'T00:00:00').getDate();
        const label = birthdayTypeLabels[b.type] || '📌';
        bodyHtml += `<li><strong>Día ${day}</strong> — ${label} ${b.name}${b.note ? ` (${b.note})` : ''}</li>`;
      });
      bodyHtml += `</ul>`;
    }

    const printWin = window.open('', '_blank');
    printWin.document.write(`
      <html>
      <head>
        <title>Cumpleaños y Eventos</title>
        <style>
          body { font-family: Arial, sans-serif; padding: 30px; color: #111; }
          h1 { border-bottom: 2px solid #333; padding-bottom: 10px; }
          h2 { margin-top: 24px; color: #4f46e5; }
          li { margin-bottom: 4px; }
        </style>
      </head>
      <body>${bodyHtml}</body>
      </html>
    `);
    printWin.document.close();
    printWin.focus();
    printWin.print();
  }

  function renderBirthdaysCalendar() {
    const grid = document.getElementById('birthdayYearGrid');
    if (!grid) return;
    grid.innerHTML = '';

    const today = new Date();

    for (let month = 0; month < 12; month++) {
      const monthEvents = getBirthdaysForMonth(month);

      const monthCard = document.createElement('div');
      monthCard.className = 'month-card';
      if (today.getMonth() === month) monthCard.style.borderColor = 'var(--primary)';
      monthCard.onclick = () => goToBirthdayMonth(month);

      const previewItems = monthEvents.slice(0, 4).map(b => {
        const day = new Date(b.date + 'T00:00:00').getDate();
        const icon = (birthdayTypeLabels[b.type] || '📌').split(' ')[0];
        return `<div>${icon} ${day} — ${b.name}</div>`;
      }).join('');
      const moreLabel = monthEvents.length > 4 ? `<div style="color:var(--subtext);">+${monthEvents.length - 4} más</div>` : '';
      const emptyLabel = monthEvents.length === 0 ? '<div style="color:var(--subtext);">Sin eventos</div>' : '';

      monthCard.innerHTML = `
        <h4>${monthNames[month]}</h4>
        <div class="month-card-stats">${previewItems}${moreLabel}${emptyLabel}</div>
      `;
      grid.appendChild(monthCard);
    }
  }

  // Muestra el mes seleccionado como calendario día a día (igual que el apartado de Calendario financiero)
  function goToBirthdayMonth(month) {
    currentBirthdayMonth = month;
    document.getElementById('birthdayYearGrid').style.display = 'none';
    document.getElementById('birthdayMonthView').style.display = 'block';
    setBirthdayMonthViewMode('calendar');
    renderBirthdayMonthGrid(month);
  }

  function backToBirthdayYear() {
    currentBirthdayMonth = null;
    document.getElementById('birthdayMonthView').style.display = 'none';
    document.getElementById('birthdayYearGrid').style.display = 'grid';
    renderBirthdaysCalendar();
  }

  function setBirthdayMonthViewMode(mode) {
    activeBirthdayMonthViewMode = mode;
    document.getElementById('birthdayMonthViewCalBtn').classList.toggle('active', mode === 'calendar');
    document.getElementById('birthdayMonthViewMosaicBtn').classList.toggle('active', mode === 'mosaic');
    document.getElementById('birthdayCalendarGrid').classList.toggle('hidden', mode !== 'calendar');
    document.getElementById('birthdayMosaicGrid').classList.toggle('hidden', mode !== 'mosaic');
    if (mode === 'mosaic' && currentBirthdayMonth !== null) renderBirthdayMosaicGrid(currentBirthdayMonth);
  }

  // Muestra los cumpleaños/eventos del mes como un mosaico de avatares agrupado por semanas
  function renderBirthdayMosaicGrid(month) {
    const year = new Date().getFullYear();
    const gridEl = document.getElementById('birthdayMosaicGrid');
    const monthEvents = getBirthdaysForMonth(month);

    if (monthEvents.length === 0) {
      gridEl.innerHTML = '<p style="color:var(--subtext); font-size:0.9rem; grid-column: 1/-1;">No hay eventos este mes.</p>';
      return;
    }

    const firstDayIndex = (new Date(year, month, 1).getDay() + 6) % 7;
    const weeks = {};
    monthEvents.forEach(b => {
      const day = new Date(b.date + 'T00:00:00').getDate();
      const weekNum = Math.floor((day - 1 + firstDayIndex) / 7) + 1;
      if (!weeks[weekNum]) weeks[weekNum] = [];
      weeks[weekNum].push(b);
    });

    let html = '';
    Object.keys(weeks).sort((a, b) => a - b).forEach(weekNum => {
      html += `<div class="birthday-mosaic-week-label">Semana ${weekNum}</div>`;
      weeks[weekNum].forEach(b => {
        const day = new Date(b.date + 'T00:00:00').getDate();
        const occ = getNextOccurrence(b.date);
        html += `
          <div class="birthday-mosaic-card" onclick="openBirthdayDayModal(${month}, ${day})" style="cursor:pointer;">
            ${renderContactAvatarHTML({ name: b.name, avatarUrl: '' }, 64)}
            <div style="font-size:0.78rem; font-weight:600; margin-top:4px;">${b.name}</div>
            <div style="font-size:0.68rem; color:var(--subtext);">Día ${day}</div>
            ${renderCountdownBadge(occ)}
          </div>`;
      });
    });
    gridEl.innerHTML = html;
  }

  function renderBirthdayMonthGrid(month) {
    const year = new Date().getFullYear();
    document.getElementById('birthdayMonthGridTitle').innerText = monthNames[month];

    const gridEl = document.getElementById('birthdayCalendarGrid');
    gridEl.innerHTML = '';

    weekDays.forEach(day => {
      const dayHeader = document.createElement('div');
      dayHeader.className = 'weekday';
      dayHeader.innerText = day;
      gridEl.appendChild(dayHeader);
    });

    const firstDayIndex = (new Date(year, month, 1).getDay() + 6) % 7;
    const daysInMonth = new Date(year, month + 1, 0).getDate();

    for (let i = 0; i < firstDayIndex; i++) {
      const emptyCell = document.createElement('div');
      emptyCell.className = 'day empty';
      gridEl.appendChild(emptyCell);
    }

    const today = new Date();

    for (let day = 1; day <= daysInMonth; day++) {
      const dayEvents = birthdays.filter(b => {
        const bd = new Date(b.date + 'T00:00:00');
        return bd.getMonth() === month && bd.getDate() === day;
      });

      const dayCell = document.createElement('div');
      dayCell.className = 'day';
      if (today.getMonth() === month && today.getDate() === day) dayCell.style.borderColor = 'var(--primary)';
      dayCell.onclick = () => openBirthdayDayModal(month, day);

      const eventsHTML = dayEvents.slice(0, 3).map(b => {
        const icon = (birthdayTypeLabels[b.type] || '📌').split(' ')[0];
        return `<span style="display:block; width:100%; max-width:100%; font-size:0.62rem; line-height:1.3; white-space:nowrap; overflow:hidden; text-overflow:ellipsis;">${icon} ${b.name}</span>`;
      }).join('');
      const moreLabel = dayEvents.length > 3 ? `<span style="font-size:0.6rem; color:var(--subtext);">+${dayEvents.length - 3} más</span>` : '';

      dayCell.innerHTML = `
        <span class="day-number">${day}</span>
        <div style="display:flex; flex-direction:column; align-items:flex-start; gap:1px; width:100%; min-width:0;">${eventsHTML}${moreLabel}</div>
      `;
      gridEl.appendChild(dayCell);
    }
  }

  function openBirthdayDayModal(month, day) {
    const dayEvents = birthdays.filter(b => {
      const bd = new Date(b.date + 'T00:00:00');
      return bd.getMonth() === month && bd.getDate() === day;
    });

    document.getElementById('birthdayMonthModalTitle').innerText = `${day} de ${monthNames[month]}`;

    const listEl = document.getElementById('birthdayMonthModalList');
    if (dayEvents.length === 0) {
      listEl.innerHTML = '<p style="color:var(--subtext); font-size:0.85rem;">No hay eventos guardados este día.</p>';
    } else {
      listEl.innerHTML = dayEvents.map(b => {
        const occ = getNextOccurrence(b.date);
        const zodiac = getZodiacSign(month + 1, day);
        const ageLabel = b.type === 'cumpleanos' ? ` · Cumple ${occ.age} años` : '';
        const giftBlockHtml = b.type === 'cumpleanos' ? `
          <div style="margin-top:6px; font-size:0.78rem;">
            ${b.giftIdeas ? `<div><strong>🎁 Ideas:</strong> ${b.giftIdeas.replace(/\n/g, ', ')}</div>` : ''}
            ${b.giftStatus ? `<span class="gift-status-pill gift-status-${b.giftStatus}">${giftStatusLabels[b.giftStatus]}</span>` : ''}
            ${b.giftBudget ? `<span style="color:var(--subtext);"> · Presupuesto: ${b.giftBudget.toFixed(2)}€</span>` : ''}
            ${b.giftStatus !== 'comprado' && b.giftStatus !== 'entregado' ? `<div class="hide-on-readonly" style="margin-top:4px;"><button class="btn-cyan" style="font-size:0.72rem; padding:3px 8px;" onclick="registerGiftExpense(${b.id})">💰 Marcar Comprado y Registrar Gasto</button></div>` : ''}
          </div>` : '';
        return `
          <div class="reminder-card">
            <div>
              <div style="font-weight: 600;">${birthdayTypeLabels[b.type] || '📌'} ${b.name}${ageLabel}</div>
              <div style="font-size:0.75rem; color:var(--subtext); margin-top:2px;">${zodiac.emoji} ${zodiac.name} · ${renderCountdownBadge(occ)}</div>
              ${b.note ? `<div style="font-size: 0.8rem; color: var(--subtext); margin-top: 4px;">${b.note}</div>` : ''}
              ${giftBlockHtml}
            </div>
            <div style="display:flex; gap:6px;">
              <button class="btn-secondary hide-on-readonly" onclick="closeBirthdayMonthModal(); openBirthdayModal(${b.id});">✏️</button>
              <button class="btn-danger hide-on-readonly" onclick="deleteBirthday(${b.id}); openBirthdayDayModal(${month}, ${day});">✕</button>
            </div>
          </div>`;
      }).join('');
    }

    document.getElementById('birthdayMonthModalBackdrop').style.display = 'flex';
  }

  function closeBirthdayMonthModal() {
    document.getElementById('birthdayMonthModalBackdrop').style.display = 'none';
  }

  function renderHomeBirthdaysBanner() {
    const banner = document.getElementById('homeBirthdaysBanner');
    if (!banner) return;

    const upcoming = birthdays
      .map(b => ({ b, occ: getNextOccurrence(b.date) }))
      .filter(x => x.occ.diffDays > 0 && x.occ.diffDays <= 7)
      .sort((a, b) => a.occ.diffDays - b.occ.diffDays)
      .slice(0, 3);

    if (upcoming.length === 0) {
      banner.innerHTML = '';
      return;
    }

    const items = upcoming.map(({ b, occ }) => {
      const diffLabel = occ.diffDays === 1 ? 'mañana' : `en ${occ.diffDays} días`;
      return `<div>${birthdayTypeLabels[b.type] || '📌'} <strong>${b.name}</strong> — ${diffLabel}</div>`;
    }).join('');

    banner.innerHTML = `<div class="home-reminders-banner" onclick="goToBirthdays()" style="cursor:pointer;">🎂 <strong>Próximos cumpleaños/eventos:</strong><br>${items}</div>`;
  }

  // Banner destacado con confeti si alguien cumple años (o hay un evento) HOY; el confeti solo se dispara una vez al día
  function renderHomeTodayBirthdayBanner() {
    const banner = document.getElementById('homeTodayBirthdayBanner');
    if (!banner) return;

    const todayEvents = birthdays.filter(b => getNextOccurrence(b.date).diffDays === 0);
    if (todayEvents.length === 0) {
      banner.innerHTML = '';
      return;
    }

    const names = todayEvents.map(b => b.name).join(', ');
    banner.innerHTML = `<div class="home-today-birthday-banner" onclick="goToBirthdays()">🎉 ¡Hoy es el día de ${names}! 🎂</div>`;

    const todayKey = new Date().toISOString().slice(0, 10);
    const confettiFlagKey = 'dashboard_bday_confetti_' + todayKey;
    if (!localStorage.getItem(confettiFlagKey)) {
      fireConfetti();
      localStorage.setItem(confettiFlagKey, '1');
    }
  }


