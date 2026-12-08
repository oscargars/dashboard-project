  /* Funciones de Tareas Organizadas por Urgente, Medio y No Urgente (con Círculos) */
  /* Funciones de Tareas: Lista, Kanban, Matriz de Eisenhower, Gamificación */
  let activeTasksViewMode = 'list';
  let activeTaskSmartFilter = '';
  let draggedTaskId = null;
  let pendingTaskExpenseId = null;

  function setTasksViewMode(mode) {
    activeTasksViewMode = mode;
    document.getElementById('tasksViewListBtn').classList.toggle('active', mode === 'list');
    document.getElementById('tasksViewKanbanBtn').classList.toggle('active', mode === 'kanban');
    document.getElementById('tasksViewMatrixBtn').classList.toggle('active', mode === 'matrix');
    document.getElementById('tasksListView').classList.toggle('hidden', mode !== 'list');
    document.getElementById('tasksKanbanView').classList.toggle('hidden', mode !== 'kanban');
    document.getElementById('tasksMatrixView').classList.toggle('hidden', mode !== 'matrix');
    renderTasksList();
  }

  function setTaskSmartFilter(filter) {
    activeTaskSmartFilter = filter;
    document.querySelectorAll('.tasks-smart-filters .tasks-smart-filter-btn').forEach(btn => btn.classList.remove('active'));
    event.target.classList.add('active');
    renderTasksList();
  }

  function updateTaskRepeatExtraFields() {
    const repeat = document.getElementById('taskRepeatInput').value;
    document.getElementById('taskRepeatCustomDaysInput').classList.toggle('hidden', repeat !== 'days_after_completion');
    document.getElementById('taskRepeatWeekdayInput').classList.toggle('hidden', repeat !== 'last_weekday_of_month');
  }

  function addTask() {
    const input = document.getElementById('taskInput');
    const text = input.value.trim();
    const priority = document.getElementById('taskPriorityInput').value;
    const dueDate = document.getElementById('taskDueDateInput').value;
    const repeat = document.getElementById('taskRepeatInput').value;
    const project = document.getElementById('taskProjectInput').value.trim();
    const important = document.getElementById('taskImportantInput').checked;
    const repeatCustomDays = document.getElementById('taskRepeatCustomDaysInput').value;
    const repeatWeekday = document.getElementById('taskRepeatWeekdayInput').value;

    if (!text) return;
    const contactId = document.getElementById('taskContactInput').value;
    tasks.push({
      id: Date.now(), text, completed: false, priority, dueDate, contactId: contactId || null,
      color: selectedTaskColor, repeat, repeatCustomDays: repeatCustomDays || null, repeatWeekday: repeatWeekday || null,
      project: project || '', important, status: 'todo', xpAwarded: false
    });
    input.value = '';
    document.getElementById('taskDueDateInput').value = '';
    document.getElementById('taskRepeatInput').value = '';
    document.getElementById('taskProjectInput').value = '';
    document.getElementById('taskImportantInput').checked = false;
    document.getElementById('taskRepeatCustomDaysInput').value = '';
    document.getElementById('taskRepeatCustomDaysInput').classList.add('hidden');
    document.getElementById('taskRepeatWeekdayInput').classList.add('hidden');
    markUnsaved();
    renderTasksList();
  }

  // Encuentra la última fecha de un día de la semana concreto (0=Dom..6=Sáb) dentro de un mes
  function getLastWeekdayOfMonth(year, month, weekday) {
    const lastDay = new Date(year, month + 1, 0);
    const lastDow = lastDay.getDay();
    let diff = lastDow - weekday;
    if (diff < 0) diff += 7;
    lastDay.setDate(lastDay.getDate() - diff);
    return lastDay;
  }

  function getNextRepeatDate(t) {
    const base = t.dueDate ? new Date(t.dueDate + 'T00:00:00') : new Date();

    if (t.repeat === 'weekly') { base.setDate(base.getDate() + 7); return base.toISOString().slice(0, 10); }
    if (t.repeat === 'monthly') { base.setMonth(base.getMonth() + 1); return base.toISOString().slice(0, 10); }

    if (t.repeat === 'days_after_completion') {
      const fromToday = new Date();
      fromToday.setDate(fromToday.getDate() + (parseInt(t.repeatCustomDays) || 1));
      return fromToday.toISOString().slice(0, 10);
    }

    if (t.repeat === 'last_weekday_of_month') {
      const refDate = t.dueDate ? new Date(t.dueDate + 'T00:00:00') : new Date();
      const nextMonth = new Date(refDate.getFullYear(), refDate.getMonth() + 1, 1);
      const result = getLastWeekdayOfMonth(nextMonth.getFullYear(), nextMonth.getMonth(), parseInt(t.repeatWeekday));
      return result.toISOString().slice(0, 10);
    }

    return base.toISOString().slice(0, 10);
  }

  // Suma puntos de experiencia solo una vez por tarea completada, para no poder "farmear" marcando/desmarcando
  function awardTaskXp(t) {
    if (t.xpAwarded) return;
    const points = t.priority === 'urgente' ? 15 : (t.priority === 'medio' ? 10 : 5);
    taskXpTotal += points;
    t.xpAwarded = true;
  }

  // Confeti ligero en CSS/JS puro, sin librerías externas
  function fireConfetti() {
    const colors = ['#ef4444', '#f59e0b', '#10b981', '#3b82f6', '#8b5cf6', '#ec4899'];
    for (let i = 0; i < 28; i++) {
      const piece = document.createElement('div');
      piece.className = 'confetti-piece';
      piece.style.left = Math.random() * 100 + 'vw';
      piece.style.background = colors[Math.floor(Math.random() * colors.length)];
      piece.style.transform = `rotate(${Math.random() * 360}deg)`;
      const duration = 1.2 + Math.random() * 1;
      piece.style.transition = `top ${duration}s ease-in, opacity ${duration}s ease-in`;
      document.body.appendChild(piece);
      requestAnimationFrame(() => {
        piece.style.top = '100vh';
        piece.style.opacity = '0';
      });
      setTimeout(() => piece.remove(), duration * 1000 + 100);
    }
  }

  function toggleTask(id) {
    const t = tasks.find(x => x.id === id);
    if (t) {
      t.completed = !t.completed;
      t.completedAt = t.completed ? new Date().toISOString() : null;
      t.status = t.completed ? 'done' : 'todo';

      if (t.completed) {
        awardTaskXp(t);
        fireConfetti();

        // Si la tarea es recurrente y se acaba de completar, crea automáticamente
        // la siguiente ocurrencia pendiente (la completada se conserva para las estadísticas).
        if (t.repeat) {
          tasks.push({
            id: Date.now(), text: t.text, completed: false, priority: t.priority,
            dueDate: getNextRepeatDate(t), contactId: t.contactId,
            color: t.color, repeat: t.repeat, repeatCustomDays: t.repeatCustomDays, repeatWeekday: t.repeatWeekday,
            project: t.project, important: t.important, status: 'todo', xpAwarded: false
          });
        }
      }

      markUnsaved();
      renderTasksList();
    }
  }

  // Avanza el estado Kanban con un clic (alternativa accesible al arrastrar y soltar)
  function advanceTaskStatus(id) {
    const t = tasks.find(x => x.id === id);
    if (!t) return;
    const order = ['todo', 'in_progress', 'done'];
    const currentIndex = order.indexOf(t.status || 'todo');
    const nextStatus = order[Math.min(currentIndex + 1, order.length - 1)];
    applyTaskStatusChange(t, nextStatus);
    markUnsaved();
    renderTasksList();
  }

  function applyTaskStatusChange(t, newStatus) {
    const wasCompleted = t.completed;
    t.status = newStatus;
    t.completed = newStatus === 'done';
    if (t.completed && !wasCompleted) {
      t.completedAt = new Date().toISOString();
      awardTaskXp(t);
      fireConfetti();
      if (t.repeat) {
        tasks.push({
          id: Date.now(), text: t.text, completed: false, priority: t.priority,
          dueDate: getNextRepeatDate(t), contactId: t.contactId,
          color: t.color, repeat: t.repeat, repeatCustomDays: t.repeatCustomDays, repeatWeekday: t.repeatWeekday,
          project: t.project, important: t.important, status: 'todo', xpAwarded: false
        });
      }
    } else if (!t.completed) {
      t.completedAt = null;
    }
  }

  function handleTaskDragStart(id, event) {
    draggedTaskId = id;
    if (event && event.dataTransfer) event.dataTransfer.setData('text/plain', String(id));
  }

  function handleColumnDrop(event, value, kind) {
    event.preventDefault();
    if (draggedTaskId === null) return;
    const t = tasks.find(x => x.id === draggedTaskId);
    if (t) {
      if (kind === 'priority') {
        t.priority = value;
      } else if (kind === 'kanban') {
        applyTaskStatusChange(t, value);
      }
      markUnsaved();
    }
    draggedTaskId = null;
    renderTasksList();
  }

  function deleteTask(id) {
    const item = tasks.find(x => x.id === id);
    if (item) moveToTrash('tarea', item.text || 'Tarea', item);
    tasks = tasks.filter(x => x.id !== id);
    markUnsaved();
    renderTasksList();
  }

  function getTaskDateInfo(t) {
    if (!t.dueDate) return { isOverdue: false, isToday: false, isWithinWeek: false };
    const today = new Date(); today.setHours(0, 0, 0, 0);
    const due = new Date(t.dueDate + 'T00:00:00');
    const diffDays = Math.round((due - today) / 86400000);
    return { isOverdue: diffDays < 0 && !t.completed, isToday: diffDays === 0, isWithinWeek: diffDays >= 0 && diffDays <= 7 };
  }

  function getFilteredTasksForSmartFilter() {
    if (!activeTaskSmartFilter) return tasks;
    return tasks.filter(t => {
      const info = getTaskDateInfo(t);
      if (activeTaskSmartFilter === 'inbox') return !t.project && !t.dueDate;
      if (activeTaskSmartFilter === 'overdue') return info.isOverdue;
      if (activeTaskSmartFilter === 'today') return info.isToday;
      if (activeTaskSmartFilter === 'week') return info.isWithinWeek;
      return true;
    });
  }

  // Construye la tarjeta HTML de una tarea, reutilizada en las tres vistas (Lista, Kanban, Matriz)
  function buildTaskCardHTML(t) {
    const linkedContact = t.contactId ? contacts.find(c => c.id == t.contactId) : null;
    const borderStyle = t.color ? `border-left: 4px solid ${t.color};` : '';
    const subtasks = t.subtasks || [];
    const doneCount = subtasks.filter(s => s.done).length;
    const progressPct = subtasks.length > 0 ? Math.round((doneCount / subtasks.length) * 100) : null;
    const info = getTaskDateInfo(t);

    const repeatLabels = {
      weekly: 'Cada semana', monthly: 'Cada mes',
      days_after_completion: `Cada ${t.repeatCustomDays || 1} día(s) tras completarla`,
      last_weekday_of_month: 'Último día de la semana del mes'
    };

    const subtasksHtml = subtasks.map(st => `
      <div class="subtask-row">
        <input type="checkbox" ${st.done ? 'checked' : ''} onchange="toggleSubtask(${t.id}, ${st.id})">
        <span style="${st.done ? 'text-decoration:line-through; color:var(--subtext);' : ''}">${st.text}</span>
        <button class="hide-on-readonly" onclick="deleteSubtask(${t.id}, ${st.id})" style="margin-left:auto; background:none; border:none; color:var(--danger); cursor:pointer; font-size:0.7rem;">✕</button>
      </div>`).join('');

    return `
      <div class="task-card-mini ${t.completed ? 'completed' : ''}" style="${borderStyle}" draggable="true" ondragstart="handleTaskDragStart(${t.id}, event)">
        <div style="display: flex; align-items: center; gap: 8px; flex:1;">
          <span class="priority-dot ${t.priority}"></span>
          <input type="checkbox" ${t.completed ? 'checked' : ''} onchange="toggleTask(${t.id})" style="cursor: pointer; width: 15px; height: 15px;">
          <div style="flex:1;">
            <span>${t.important ? '⭐ ' : ''}${info.isOverdue ? '🔴 ' : ''}${t.text}</span> ${subtasks.length > 0 ? `<small style="color:var(--subtext);">(${doneCount}/${subtasks.length})</small>` : ''}
            ${progressPct !== null ? `<div class="subtask-progress-bar-bg"><div class="subtask-progress-bar-fill" style="width:${progressPct}%;"></div></div>` : ''}
            ${t.project ? `<br><span class="task-project-badge">#${t.project}</span>` : ''}
            ${t.dueDate ? `<br><small style="color:${info.isOverdue ? 'var(--danger)' : 'var(--subtext)'};">📅 ${t.dueDate}</small>` : ''}
            ${linkedContact ? `<br><small style="color:var(--subtext);">👤 ${linkedContact.name}</small>` : ''}
            ${t.repeat ? `<br><small style="color:var(--subtext);">🔁 ${repeatLabels[t.repeat] || ''}</small>` : ''}
            <div class="subtask-list">
              ${subtasksHtml}
              <div class="hide-on-readonly" style="display:flex; gap:4px; margin-top:4px;">
                <input type="text" placeholder="+ Subtarea" id="subtaskInput-${t.id}" style="font-size:0.72rem; padding:3px 6px; flex:1;" onkeypress="if(event.key==='Enter') addSubtask(${t.id})">
              </div>
              <div class="hide-on-readonly" style="display:flex; gap:4px; margin-top:4px;">
                ${!t.completed ? `<button class="btn-secondary" onclick="advanceTaskStatus(${t.id})" style="font-size:0.68rem; padding:2px 6px;" title="Avanzar de estado">▶️ Avanzar</button>` : ''}
                <button class="btn-secondary" onclick="openTaskExpenseModal(${t.id})" style="font-size:0.68rem; padding:2px 6px;" title="Registrar como gasto en Finanzas">💰 Gasto</button>
              </div>
            </div>
          </div>
        </div>
        <button class="btn-danger" onclick="deleteTask(${t.id})" style="padding: 2px 6px; font-size: 0.75rem;">✕</button>
      </div>`;
  }

  function renderTasksList() {
    const contactSelect = document.getElementById('taskContactInput');
    if (contactSelect) {
      const currentVal = contactSelect.value;
      contactSelect.innerHTML = '<option value="">Sin contacto relacionado</option>' + contacts.map(c => `<option value="${c.id}">${c.name}</option>`).join('');
      contactSelect.value = currentVal;
    }
    buildColorSwatchPicker('taskColorPicker', selectedTaskColor, 'selectTaskColor');

    // Proyectos: sugerencias del datalist y opciones del filtro
    const projects = [...new Set(tasks.map(t => t.project).filter(Boolean))].sort((a, b) => a.localeCompare(b));
    document.getElementById('taskProjectSuggestions').innerHTML = projects.map(p => `<option value="${p}">`).join('');
    const projectFilterSelect = document.getElementById('taskProjectFilter');
    const currentProjectFilter = projectFilterSelect.value;
    projectFilterSelect.innerHTML = '<option value="">Todos los proyectos</option>' + projects.map(p => `<option value="${p}">#${p}</option>`).join('');
    projectFilterSelect.value = currentProjectFilter;

    let workingTasks = getFilteredTasksForSmartFilter();
    if (currentProjectFilter) workingTasks = workingTasks.filter(t => t.project === currentProjectFilter);

    const sortMode = document.getElementById('taskSortSelect') ? document.getElementById('taskSortSelect').value : 'default';
    let orderedTasks = workingTasks;
    if (sortMode === 'dueDate') {
      orderedTasks = [...workingTasks].sort((a, b) => {
        if (!a.dueDate && !b.dueDate) return 0;
        if (!a.dueDate) return 1;
        if (!b.dueDate) return -1;
        return a.dueDate.localeCompare(b.dueDate);
      });
    }

    if (activeTasksViewMode === 'kanban') {
      renderTasksKanbanView(orderedTasks);
    } else if (activeTasksViewMode === 'matrix') {
      renderTasksMatrixView(orderedTasks);
    } else {
      renderTasksListView(orderedTasks);
    }

    renderTaskStats();
    renderTaskGamificationBar();
  }

  function renderTasksListView(orderedTasks) {
    const colUrgenteList = document.getElementById('colUrgenteList');
    const colMedioList = document.getElementById('colMedioList');
    const colNoUrgenteList = document.getElementById('colNoUrgenteList');
    colUrgenteList.innerHTML = '';
    colMedioList.innerHTML = '';
    colNoUrgenteList.innerHTML = '';

    let countUrgente = 0, countMedio = 0, countNoUrgente = 0;

    orderedTasks.forEach(t => {
      let targetList = colNoUrgenteList;
      if (t.priority === 'urgente') { targetList = colUrgenteList; countUrgente++; }
      else if (t.priority === 'medio') { targetList = colMedioList; countMedio++; }
      else { countNoUrgente++; }
      targetList.innerHTML += buildTaskCardHTML(t);
    });

    document.getElementById('colUrgenteCount').innerText = `(${countUrgente})`;
    document.getElementById('colMedioCount').innerText = `(${countMedio})`;
    document.getElementById('colNoUrgenteCount').innerText = `(${countNoUrgente})`;
  }

  function renderTasksKanbanView(orderedTasks) {
    const todoList = document.getElementById('kanbanTodoList');
    const inProgressList = document.getElementById('kanbanInProgressList');
    const doneList = document.getElementById('kanbanDoneList');
    todoList.innerHTML = '';
    inProgressList.innerHTML = '';
    doneList.innerHTML = '';

    let countTodo = 0, countInProgress = 0, countDone = 0;

    orderedTasks.forEach(t => {
      const status = t.status || (t.completed ? 'done' : 'todo');
      if (status === 'in_progress') { inProgressList.innerHTML += buildTaskCardHTML(t); countInProgress++; }
      else if (status === 'done') { doneList.innerHTML += buildTaskCardHTML(t); countDone++; }
      else { todoList.innerHTML += buildTaskCardHTML(t); countTodo++; }
    });

    document.getElementById('kanbanTodoCount').innerText = `(${countTodo})`;
    document.getElementById('kanbanInProgressCount').innerText = `(${countInProgress})`;
    document.getElementById('kanbanDoneCount').innerText = `(${countDone})`;
  }

  function renderTasksMatrixView(orderedTasks) {
    const q1 = document.getElementById('matrixQ1List');
    const q2 = document.getElementById('matrixQ2List');
    const q3 = document.getElementById('matrixQ3List');
    const q4 = document.getElementById('matrixQ4List');
    q1.innerHTML = ''; q2.innerHTML = ''; q3.innerHTML = ''; q4.innerHTML = '';

    orderedTasks.forEach(t => {
      const info = getTaskDateInfo(t);
      const isUrgent = t.priority === 'urgente' || info.isOverdue || info.isToday;
      const isImportant = !!t.important;

      if (isUrgent && isImportant) q1.innerHTML += buildTaskCardHTML(t);
      else if (!isUrgent && isImportant) q2.innerHTML += buildTaskCardHTML(t);
      else if (isUrgent && !isImportant) q3.innerHTML += buildTaskCardHTML(t);
      else q4.innerHTML += buildTaskCardHTML(t);
    });
  }

  function addSubtask(taskId) {
    const input = document.getElementById('subtaskInput-' + taskId);
    const text = input.value.trim();
    if (!text) return;
    const t = tasks.find(x => x.id === taskId);
    if (!t) return;
    if (!t.subtasks) t.subtasks = [];
    t.subtasks.push({ id: Date.now(), text, done: false });
    markUnsaved();
    renderTasksList();
  }

  function toggleSubtask(taskId, subId) {
    const t = tasks.find(x => x.id === taskId);
    if (!t || !t.subtasks) return;
    const st = t.subtasks.find(s => s.id === subId);
    if (st) {
      st.done = !st.done;
      markUnsaved();
      renderTasksList();
    }
  }

  function deleteSubtask(taskId, subId) {
    const t = tasks.find(x => x.id === taskId);
    if (!t || !t.subtasks) return;
    t.subtasks = t.subtasks.filter(s => s.id !== subId);
    markUnsaved();
    renderTasksList();
  }

  function renderTaskGamificationBar() {
    const level = Math.floor(taskXpTotal / 100) + 1;
    const xpInLevel = taskXpTotal % 100;
    document.getElementById('taskLevelLabel').innerText = `Nivel ${level}`;
    document.getElementById('taskXpLabel').innerText = `${taskXpTotal} XP total (${xpInLevel}/100 para el siguiente nivel)`;
    document.getElementById('taskXpBarFill').style.width = xpInLevel + '%';

    const completedDays = new Set(
      tasks.filter(t => t.completed && t.completedAt).map(t => t.completedAt.slice(0, 10))
    );
    let streak = 0;
    let cursor = new Date();
    cursor.setHours(0, 0, 0, 0);
    while (completedDays.has(cursor.toISOString().slice(0, 10))) {
      streak++;
      cursor.setDate(cursor.getDate() - 1);
    }
    document.getElementById('taskStreakLabel').innerText = streak;
  }

  function renderTaskStats() {
    const box = document.getElementById('taskStatsBox');
    if (!box) return;

    const total = tasks.length;
    const completed = tasks.filter(t => t.completed).length;
    const pending = total - completed;

    const now = new Date();
    const weekAgo = new Date(now.getTime() - 7 * 86400000);
    const completedThisWeek = tasks.filter(t => t.completed && t.completedAt && new Date(t.completedAt) >= weekAgo).length;

    if (total === 0) {
      box.innerHTML = '<p style="color:var(--subtext); font-size:0.85rem; text-align:center;">Añade tareas para ver tus estadísticas de productividad.</p>';
      return;
    }

    box.innerHTML = `
      <div style="display:flex; gap:20px; flex-wrap:wrap; justify-content:space-around; text-align:center;">
        <div><div style="font-size:1.3rem; font-weight:700;">${completed}/${total}</div><div style="font-size:0.75rem; color:var(--subtext);">Completadas</div></div>
        <div><div style="font-size:1.3rem; font-weight:700;">${pending}</div><div style="font-size:0.75rem; color:var(--subtext);">Pendientes</div></div>
        <div><div style="font-size:1.3rem; font-weight:700;">${completedThisWeek}</div><div style="font-size:0.75rem; color:var(--subtext);">Esta semana</div></div>
      </div>`;
  }

  function exportTasksToIcs() {
    const withDates = tasks.filter(t => t.dueDate && !t.completed);
    if (withDates.length === 0) { alert('No tienes tareas pendientes con fecha límite.'); return; }
    const vevents = withDates.map(t => [
      'BEGIN:VEVENT',
      `UID:task-${t.id}@dashboard-personal`,
      `DTSTAMP:${toIcsDate(new Date().toISOString().slice(0, 10))}T000000Z`,
      `DTSTART;VALUE=DATE:${toIcsDate(t.dueDate)}`,
      `SUMMARY:${icsEscape(t.text)}`,
      'END:VEVENT'
    ].join('\r\n'));
    downloadIcsFile('tareas.ics', vevents);
  }

  // Registra el gasto en Finanzas manualmente (el usuario confirma importe y categoría; nada se añade solo)
  function openTaskExpenseModal(id) {
    pendingTaskExpenseId = id;
    const t = tasks.find(x => x.id === id);
    if (!t) return;
    document.getElementById('taskExpenseDescInput').value = t.text;
    document.getElementById('taskExpenseAmountInput').value = '';
    const catSelect = document.getElementById('taskExpenseCategoryInput');
    catSelect.innerHTML = categories.map(c => `<option value="${c}">${c}</option>`).join('');
    document.getElementById('taskExpenseModalBackdrop').style.display = 'flex';
  }
  function closeTaskExpenseModal() {
    document.getElementById('taskExpenseModalBackdrop').style.display = 'none';
    pendingTaskExpenseId = null;
  }
  function confirmTaskExpense() {
    const desc = document.getElementById('taskExpenseDescInput').value.trim();
    const category = document.getElementById('taskExpenseCategoryInput').value;
    const amount = parseFloat(document.getElementById('taskExpenseAmountInput').value);
    if (!desc || isNaN(amount) || amount <= 0) return;

    const today = new Date();
    const todayKey = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, '0')}-${String(today.getDate()).padStart(2, '0')}`;
    if (!financeData[todayKey]) financeData[todayKey] = [];
    financeData[todayKey].push({ id: Date.now(), type: 'expense', category, desc, amount, note: 'Añadido desde una tarea', tags: '', ticket: '' });

    markUnsaved();
    if (typeof renderMovements === 'function') renderMovements();
    closeTaskExpenseModal();
    showCopyToast('💰 Gasto añadido a Finanzas');
  }


