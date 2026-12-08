  /* Módulo de Calendario: notas sueltas por día, sin relación con dinero (distinto de Economía) */
  let currentCalNotesMonth = null;
  const calNotesRepeatLabels = { weekly: '🔁 Cada semana', monthly: '🔁 Cada mes', yearly: '🔁 Cada año' };

  function goToCalendarNotes() {
    hideAllViewports();
    document.getElementById('homeScreen').style.display = 'none';
    document.getElementById('backHomeBar').style.display = 'flex';
    document.getElementById('calendarNotesViewport').style.display = 'block';
    currentCalNotesMonth = null;
    document.getElementById('calNotesMonthView').style.display = 'none';
    document.getElementById('calNotesYearGrid').style.display = 'grid';
    renderCalNotesYearGrid();
  }

  // Comprueba si una nota (posiblemente recurrente) cae en una fecha concreta.
  // Las notas recurrentes solo aplican desde su fecha original en adelante.
  function calNoteAppliesToDate(note, dateKey) {
    if (note.date === dateKey) return true;
    if (!note.repeat) return false;
    const anchor = new Date(note.date + 'T00:00:00');
    const target = new Date(dateKey + 'T00:00:00');
    if (target < anchor) return false;
    if (note.repeat === 'weekly') return target.getDay() === anchor.getDay();
    if (note.repeat === 'monthly') return target.getDate() === anchor.getDate();
    if (note.repeat === 'yearly') return target.getDate() === anchor.getDate() && target.getMonth() === anchor.getMonth();
    return false;
  }

  // Notas que caen en un mes concreto (incluyendo ocurrencias recurrentes), agrupadas por día
  function getCalNotesForMonth(month) {
    const year = new Date().getFullYear();
    const daysInMonth = new Date(year, month + 1, 0).getDate();
    const results = [];
    for (let day = 1; day <= daysInMonth; day++) {
      const dateKey = `${year}-${String(month + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
      calendarNotes.forEach(n => {
        if (calNoteAppliesToDate(n, dateKey)) results.push({ note: n, day });
      });
    }
    return results.sort((a, b) => a.day - b.day);
  }

  function renderCalNotesYearGrid() {
    const grid = document.getElementById('calNotesYearGrid');
    if (!grid) return;
    grid.innerHTML = '';

    const today = new Date();

    for (let month = 0; month < 12; month++) {
      const monthNotes = getCalNotesForMonth(month);

      const monthCard = document.createElement('div');
      monthCard.className = 'month-card';
      if (today.getMonth() === month) monthCard.style.borderColor = 'var(--primary)';
      monthCard.onclick = () => goToCalNotesMonth(month);

      const previewItems = monthNotes.slice(0, 4).map(({ note, day }) => `<div>📌 ${day} — ${note.text}</div>`).join('');
      const moreLabel = monthNotes.length > 4 ? `<div style="color:var(--subtext);">+${monthNotes.length - 4} más</div>` : '';
      const emptyLabel = monthNotes.length === 0 ? '<div style="color:var(--subtext);">Sin notas</div>' : '';

      monthCard.innerHTML = `
        <h4>${monthNames[month]}</h4>
        <div class="month-card-stats">${previewItems}${moreLabel}${emptyLabel}</div>
      `;
      grid.appendChild(monthCard);
    }
  }

  function goToCalNotesMonth(month) {
    currentCalNotesMonth = month;
    document.getElementById('calNotesYearGrid').style.display = 'none';
    document.getElementById('calNotesMonthView').style.display = 'block';
    renderCalNotesMonthGrid(month);
  }

  function backToCalNotesYear() {
    currentCalNotesMonth = null;
    document.getElementById('calNotesMonthView').style.display = 'none';
    document.getElementById('calNotesYearGrid').style.display = 'grid';
    renderCalNotesYearGrid();
  }

  function renderCalNotesMonthGrid(month) {
    const year = new Date().getFullYear();
    document.getElementById('calNotesMonthGridTitle').innerText = monthNames[month];

    const gridEl = document.getElementById('calNotesCalendarGrid');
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
      const dateKey = `${year}-${String(month + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
      const dayNotes = calendarNotes.filter(n => calNoteAppliesToDate(n, dateKey));

      const dayCell = document.createElement('div');
      dayCell.className = 'day';
      if (today.getMonth() === month && today.getDate() === day && today.getFullYear() === year) dayCell.style.borderColor = 'var(--primary)';
      dayCell.onclick = () => openCalNotesDayModal(dateKey);

      const notesHTML = dayNotes.slice(0, 3).map(n =>
        `<span style="display:block; width:100%; max-width:100%; font-size:0.62rem; line-height:1.3; white-space:nowrap; overflow:hidden; text-overflow:ellipsis;">${n.repeat ? '🔁' : '📌'} ${n.text}</span>`
      ).join('');
      const moreLabel = dayNotes.length > 3 ? `<span style="font-size:0.6rem; color:var(--subtext);">+${dayNotes.length - 3} más</span>` : '';

      dayCell.innerHTML = `
        <span class="day-number">${day}</span>
        <div style="display:flex; flex-direction:column; align-items:flex-start; gap:1px; width:100%; min-width:0;">${notesHTML}${moreLabel}</div>
      `;
      gridEl.appendChild(dayCell);
    }
  }

  function openCalNotesDayModal(dateKey) {
    document.getElementById('calNotesDayModalBackdrop').dataset.dateKey = dateKey;
    const d = new Date(dateKey + 'T00:00:00');
    document.getElementById('calNotesDayModalTitle').innerText = `${d.getDate()} de ${monthNames[d.getMonth()]}`;
    document.getElementById('calNotesNewNoteInput').value = '';
    document.getElementById('calNotesRepeatInput').value = '';
    renderCalNotesDayModalList(dateKey);
    document.getElementById('calNotesDayModalBackdrop').style.display = 'flex';
  }

  function renderCalNotesDayModalList(dateKey) {
    const listEl = document.getElementById('calNotesDayModalList');
    const dayNotes = calendarNotes.filter(n => calNoteAppliesToDate(n, dateKey));

    if (dayNotes.length === 0) {
      listEl.innerHTML = '<p style="color:var(--subtext); font-size:0.85rem;">No hay notas guardadas este día.</p>';
      return;
    }

    listEl.innerHTML = dayNotes.map(n => `
      <div class="reminder-card">
        <div>${n.text} ${n.repeat ? `<span class="badge">${calNotesRepeatLabels[n.repeat]}</span>` : ''}</div>
        <button class="btn-danger hide-on-readonly" onclick="deleteCalendarNote(${n.id})">✕</button>
      </div>`).join('');
  }

  function closeCalNotesDayModal() {
    document.getElementById('calNotesDayModalBackdrop').style.display = 'none';
  }

  function addCalendarNote() {
    const dateKey = document.getElementById('calNotesDayModalBackdrop').dataset.dateKey;
    const input = document.getElementById('calNotesNewNoteInput');
    const text = input.value.trim();
    const repeat = document.getElementById('calNotesRepeatInput').value;
    if (!text || !dateKey) return;

    calendarNotes.push({ id: Date.now(), date: dateKey, text, repeat });
    input.value = '';
    document.getElementById('calNotesRepeatInput').value = '';
    markUnsaved();
    renderCalNotesDayModalList(dateKey);
    if (currentCalNotesMonth !== null) renderCalNotesMonthGrid(currentCalNotesMonth);
  }

  // Al borrar una nota recurrente se elimina la serie completa (igual que en Cumpleaños/Tareas),
  // no solo la ocurrencia del día concreto que se estaba viendo.
  function deleteCalendarNote(id) {
    const item = calendarNotes.find(n => n.id === id);
    if (!item) return;
    moveToTrash('nota_dia', item.text || 'Nota', item);
    calendarNotes = calendarNotes.filter(n => n.id !== id);
    markUnsaved();
    renderCalNotesDayModalList(item.date);
    if (currentCalNotesMonth !== null) renderCalNotesMonthGrid(currentCalNotesMonth);
  }

  function exportCalendarNotesToIcs() {
    if (calendarNotes.length === 0) { alert('No tienes notas guardadas en el Calendario.'); return; }
    const rruleMap = { weekly: 'RRULE:FREQ=WEEKLY', monthly: 'RRULE:FREQ=MONTHLY', yearly: 'RRULE:FREQ=YEARLY' };
    const vevents = calendarNotes.map(n => {
      return [
        'BEGIN:VEVENT',
        `UID:calnote-${n.id}@dashboard-personal`,
        `DTSTAMP:${toIcsDate(new Date().toISOString().slice(0, 10))}T000000Z`,
        `DTSTART;VALUE=DATE:${toIcsDate(n.date)}`,
        `SUMMARY:${icsEscape(n.text)}`,
        n.repeat ? rruleMap[n.repeat] : '',
        'END:VEVENT'
      ].filter(Boolean).join('\r\n');
    });
    downloadIcsFile('calendario.ics', vevents);
  }
