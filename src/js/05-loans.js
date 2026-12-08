  /* Gestor de Préstamos y Deudas Lateral Externo */
  function addDebt() {
    const type = document.getElementById('debtType').value;
    const person = document.getElementById('debtPerson').value.trim();
    const concept = document.getElementById('debtConcept').value.trim();
    const amount = parseFloat(document.getElementById('debtAmount').value);

    if (!person || !concept || isNaN(amount) || amount <= 0) return;

    debts.push({ id: Date.now(), type, person, concept, amount });
    markUnsaved();
    renderDebtsList();

    document.getElementById('debtPerson').value = '';
    document.getElementById('debtConcept').value = '';
    document.getElementById('debtAmount').value = '';
  }

  function deleteDebt(id) {
    const item = debts.find(x => x.id === id);
    if (item) moveToTrash('deuda', item.person || 'Deuda', item);
    debts = debts.filter(x => x.id !== id);
    markUnsaved();
    renderDebtsList();
  }

  function renderDebtsList() {
    const list = document.getElementById('debtsList');
    if (!list) return;

    const datalist = document.getElementById('debtContactsList');
    if (datalist) {
      datalist.innerHTML = contacts.map(c => `<option value="${c.name}">`).join('');
    }

    list.innerHTML = '';
    if (debts.length === 0) {
      list.innerHTML = '<p style="color:var(--subtext); font-size:0.8rem; text-align:center; padding:10px 0;">No hay deudas registradas.</p>';
      return;
    }
    debts.forEach(d => {
      const isOweMe = d.type === 'owe_me';
      const labelType = isOweMe ? '🟢 Me deben' : '🔴 Debo';
      list.innerHTML += `
        <div class="movement-item" style="padding: 6px 0;">
          <div style="font-size: 0.82rem;">
            <span><strong>${d.person}:</strong> ${d.concept}</span>
            <span class="badge" style="font-size: 0.65rem; padding: 1px 4px;">${labelType}</span>
          </div>
          <div>
            <strong style="font-size: 0.85rem;" class="${isOweMe ? 'text-income' : 'text-expense'}">${formatGenericAmount(d.amount)}</strong>
            <button class="btn-danger" onclick="deleteDebt(${d.id})" style="padding: 2px 6px; font-size: 0.75rem;">✕</button>
          </div>
        </div>`;
    });
  }

  // Avisa si llevas muchos días sin exportar un backup real (recuerda: el
  // autoguardado es solo local, en este navegador — no sustituye al export).
  function renderHomeExportWarning() {
    const box = document.getElementById('homeExportWarning');
    if (!box) return;

    const lastExportIso = localStorage.getItem('dashboard_last_export');
    const daysSince = lastExportIso ? Math.floor((new Date() - new Date(lastExportIso)) / 86400000) : null;

    if (daysSince === null) {
      box.innerHTML = `<div class="home-reminders-banner" style="border-color:var(--danger); background:rgba(239,68,68,0.08);">💾 Todavía no has hecho ninguna copia de seguridad exportada. Recuerda que el autoguardado es solo local en este navegador.</div>`;
    } else if (daysSince >= 7) {
      box.innerHTML = `<div class="home-reminders-banner" style="border-color:var(--danger); background:rgba(239,68,68,0.08);">💾 Llevas ${daysSince} días sin exportar una copia de seguridad real. Pulsa "Guardar Cifrado" para no arriesgarte a perder datos.</div>`;
    } else {
      box.innerHTML = '';
    }

    // A partir de 30 días (o si nunca se ha exportado), añade un aviso más serio en forma de
    // modal, limitado a una vez al día como mucho para no ser intrusivo en cada visita.
    if (daysSince === null || daysSince >= 30) {
      const todayKey = new Date().toISOString().slice(0, 10);
      const dismissedKey = localStorage.getItem('dashboard_urgent_backup_dismissed');
      if (dismissedKey !== todayKey) {
        document.getElementById('urgentBackupModalText').innerText = daysSince === null
          ? 'Nunca has exportado una copia cifrada de tus datos. Si algo le pasa a este navegador (se borra el caché, cambias de PC, se corrompe el perfil...), lo perderías todo.'
          : `Llevan ${daysSince} días guardados solo en este navegador, sin copia de seguridad real. Tómate un minuto para exportarlos.`;
        document.getElementById('urgentBackupModalBackdrop').style.display = 'flex';
      }
    }
  }

  function dismissUrgentBackupModal() {
    document.getElementById('urgentBackupModalBackdrop').style.display = 'none';
    localStorage.setItem('dashboard_urgent_backup_dismissed', new Date().toISOString().slice(0, 10));
  }

  function renderHomeTodaySummary() {
    const box = document.getElementById('homeTodaySummary');
    if (!box) return;

    const today = new Date();
    const todayKey = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, '0')}-${String(today.getDate()).padStart(2, '0')}`;

    // Balance de hoy
    const todayMovements = financeData[todayKey] || [];
    let todayIncome = 0, todayExpense = 0;
    todayMovements.forEach(m => { if (m.type === 'income') todayIncome += m.amount; else todayExpense += m.amount; });
    const todayBalance = todayIncome - todayExpense;

    // Tareas de hoy
    const todayTasks = tasks.filter(t => t.dueDate === todayKey && !t.completed);

    // Cumpleaños/eventos de hoy
    const todayBirthdays = birthdays.filter(b => getNextOccurrence(b.date).diffDays === 0);

    // Pedidos que llegan hoy o en los próximos 3 días (y aún no entregados)
    const soonLimit = new Date(today); soonLimit.setDate(soonLimit.getDate() + 3);
    const arrivingPackages = packages.filter(p => {
      if (p.status === 'entregado' || !p.estimatedDelivery) return false;
      const eta = new Date(p.estimatedDelivery + 'T00:00:00');
      return eta >= new Date(today.getFullYear(), today.getMonth(), today.getDate()) && eta <= soonLimit;
    });

    // Categorías de presupuesto cerca o por encima del límite este mes
    const monthPrefix = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, '0')}`;
    const monthCategoryTotals = {};
    Object.keys(financeData).forEach(dateKey => {
      if (!dateKey.startsWith(monthPrefix)) return;
      (financeData[dateKey] || []).forEach(item => {
        if (item.type !== 'income') monthCategoryTotals[item.category] = (monthCategoryTotals[item.category] || 0) + item.amount;
      });
    });
    const budgetAlerts = Object.keys(budgets).filter(cat => {
      if (!(budgets[cat] > 0)) return false;
      const spent = monthCategoryTotals[cat] || 0;
      return spent / budgets[cat] >= 0.75;
    });

    // Notas del Calendario apuntadas para hoy
    const todayCalNotes = calendarNotes.filter(n => n.date === todayKey);

    // Agua de hoy (solo si ya se ha apuntado algo)
    const todayWater = waterTotal(todayKey);

    const hasAnything = todayWater > 0 || todayMovements.length > 0 || todayTasks.length > 0 || todayBirthdays.length > 0 || arrivingPackages.length > 0 || budgetAlerts.length > 0 || todayCalNotes.length > 0;
    if (!hasAnything) {
      box.innerHTML = '';
      return;
    }

    let rows = '';
    if (todayMovements.length > 0) {
      rows += `<div class="home-today-summary-row"><span>💶 Balance de hoy</span><strong style="color:${todayBalance >= 0 ? 'var(--success)' : 'var(--danger)'}">${isPrivacyMode ? '**** €' : `${todayBalance >= 0 ? '+' : ''}${todayBalance.toFixed(2)} €`}</strong></div>`;
    }
    if (todayWater > 0) {
      const wGoal = waterSettingsSafe().goal;
      rows += `<div class="home-today-summary-row"><span>💧 Agua de hoy</span><strong style="color:${todayWater >= wGoal ? 'var(--success)' : 'inherit'}">${waterFmt(todayWater)} / ${waterFmt(wGoal)}</strong></div>`;
    }
    if (todayCalNotes.length > 0) {
      rows += `<div class="home-today-summary-row"><span>🗓️ Para hoy</span><strong>${todayCalNotes.map(n => n.text).join(', ')}</strong></div>`;
    }
    if (todayTasks.length > 0) {
      rows += `<div class="home-today-summary-row"><span>✅ Tareas pendientes hoy</span><strong>${todayTasks.length}</strong></div>`;
    }
    if (todayBirthdays.length > 0) {
      rows += `<div class="home-today-summary-row"><span>🎂 Hoy es el día de</span><strong>${todayBirthdays.map(b => b.name).join(', ')}</strong></div>`;
    }
    if (arrivingPackages.length > 0) {
      rows += `<div class="home-today-summary-row"><span>📦 Pedidos por llegar</span><strong>${arrivingPackages.map(p => p.product).join(', ')}</strong></div>`;
    }
    if (budgetAlerts.length > 0) {
      rows += `<div class="home-today-summary-row"><span>⚠️ Presupuesto ajustado</span><strong style="color:var(--accent);">${budgetAlerts.join(', ')}</strong></div>`;
    }

    box.innerHTML = `<div class="home-today-summary"><h4>📌 Resumen de hoy</h4>${rows}</div>`;
  }

