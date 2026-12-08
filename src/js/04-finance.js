  function toggleDarkMode() {
    isDarkMode = !isDarkMode;
    document.body.classList.toggle('dark-mode', isDarkMode);
    document.getElementById('darkModeBtn').classList.toggle('floating-side-btn-active', isDarkMode);
  }

  function updateHealthBar(income, expense) {
    const healthBar = document.getElementById('healthBar');
    const healthIcon = document.getElementById('healthIcon');
    const healthText = document.getElementById('healthText');

    const net = income - expense;

    if (income === 0 && expense === 0) {
      healthBar.className = 'health-bar health-warning';
      healthIcon.innerText = '🟡';
      healthText.innerText = 'Salud Financiera: Sin movimientos registrados este mes.';
      return;
    }

    if (net < 0) {
      healthBar.className = 'health-bar health-danger';
      healthIcon.innerText = '🔴';
      healthText.innerText = isPrivacyMode ? 'Salud Financiera: En Alerta (Balance negativo).' : `Salud Financiera: En Alerta (Estás gastando ${Math.abs(net).toFixed(2)}€ más de lo ingresado).`;
    } else if (income > 0) {
      const savingsRatio = (net / income) * 100;
      if (savingsRatio >= 20) {
        healthBar.className = 'health-bar health-good';
        healthIcon.innerText = '🟢';
        healthText.innerText = isPrivacyMode ? 'Salud Financiera: Excelente (Tasa de ahorro alta).' : `Salud Financiera: Excelente (Estás ahorrando un ${savingsRatio.toFixed(0)}% de tus ingresos).`;
      } else {
        healthBar.className = 'health-bar health-warning';
        healthIcon.innerText = '🟡';
        healthText.innerText = isPrivacyMode ? 'Salud Financiera: Aceptable (Tasa de ahorro baja).' : `Salud Financiera: Aceptable (Tasa de ahorro baja: ${savingsRatio.toFixed(0)}% de tus ingresos).`;
      }
    } else {
      healthBar.className = 'health-bar health-warning';
      healthIcon.innerText = '🟡';
      healthText.innerText = 'Salud Financiera: Hay gastos registrados pero aún no se han sumado ingresos.';
    }
  }

  function renderCalendar() {
    const year = currentDate.getFullYear();
    const month = currentDate.getMonth();
    const searchFilter = document.getElementById('searchInput').value.toLowerCase().trim();
    const catFilter = document.getElementById('categoryFilter').value;
    const tagFilter = document.getElementById('tagFilter').value;
    
    document.getElementById('monthTitle').innerText = `${monthNames[month]} ${year}`;
    document.getElementById('pdfReportSubtitle').innerText = `Período: ${monthNames[month]} de ${year}`;

    const calendarEl = document.getElementById('calendar');
    calendarEl.innerHTML = '';

    weekDays.forEach(day => {
      const dayHeader = document.createElement('div');
      dayHeader.className = 'weekday';
      dayHeader.innerText = day;
      calendarEl.appendChild(dayHeader);
    });

    const firstDayIndex = (new Date(year, month, 1).getDay() + 6) % 7;
    const daysInMonth = new Date(year, month + 1, 0).getDate();

    for (let i = 0; i < firstDayIndex; i++) {
      const emptyCell = document.createElement('div');
      emptyCell.className = 'day empty';
      calendarEl.appendChild(emptyCell);
    }

    let totalMonthIncome = 0;
    let totalMonthExpense = 0;
    const categoryTotals = {};

    let peakDayKey = '';
    let peakDayExpense = 0;

    let dayBalances = {};
    for (let d = 1; d <= daysInMonth; d++) {
      const dateKey = `${year}-${String(month + 1).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
      const mvs = financeData[dateKey] || [];
      const exp = mvs.filter(m => m.type === 'expense').reduce((s, x) => s + x.amount, 0);
      const inc = mvs.filter(m => m.type === 'income').reduce((s, x) => s + x.amount, 0);
      dayBalances[dateKey] = inc - exp;
    }

    const maxPositive = Math.max(...Object.values(dayBalances).filter(b => b > 0), 1);
    const maxNegative = Math.abs(Math.min(...Object.values(dayBalances).filter(b => b < 0), -1));

    for (let day = 1; day <= daysInMonth; day++) {
      const dateKey = `${year}-${String(month + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
      let dayMovements = financeData[dateKey] || [];
      
      if (searchFilter || catFilter || tagFilter) {
        dayMovements = dayMovements.filter(m => {
          const matchSearch = m.desc.toLowerCase().includes(searchFilter) || 
                              (m.note && m.note.toLowerCase().includes(searchFilter));
          const matchCat = catFilter ? m.category === catFilter : true;
          const matchTag = tagFilter ? (m.tags && m.tags.includes(tagFilter)) : true;
          return matchSearch && matchCat && matchTag;
        });
      }

      let dayIncome = 0;
      let dayExpense = 0;

      dayMovements.forEach(item => {
        if (item.type === 'income') {
          dayIncome += item.amount;
        } else {
          dayExpense += item.amount;
          categoryTotals[item.category] = (categoryTotals[item.category] || 0) + item.amount;
        }
      });

      if (dayExpense > peakDayExpense) {
        peakDayExpense = dayExpense;
        peakDayKey = dateKey;
      }

      totalMonthIncome += dayIncome;
      totalMonthExpense += dayExpense;

      const dayCell = document.createElement('div');
      dayCell.className = 'day';
      dayCell.onclick = () => openModal(dateKey);

      const net = dayIncome - dayExpense;
      if (net > 0) {
        const intensity = Math.min(0.35, (net / maxPositive) * 0.35);
        dayCell.style.backgroundColor = `rgba(16, 185, 129, ${intensity})`;
      } else if (net < 0) {
        const intensity = Math.min(0.35, (Math.abs(net) / maxNegative) * 0.35);
        dayCell.style.backgroundColor = `rgba(239, 68, 68, ${intensity})`;
      }

      let amountsHTML = '';
      if (dayIncome > 0) amountsHTML += `<span class="text-income">${isPrivacyMode ? '+**** €' : `+${dayIncome.toFixed(2)}€`}</span>`;
      if (dayExpense > 0) amountsHTML += `<span class="text-expense">${isPrivacyMode ? '-**** €' : `-${dayExpense.toFixed(2)}€`}</span>`;

      dayCell.innerHTML = `
        <span class="day-number">${day}</span>
        <div class="day-amounts">${amountsHTML}</div>
      `;
      calendarEl.appendChild(dayCell);
    }

    document.getElementById('monthIncome').innerText = isPrivacyMode ? '+**** €' : `+${totalMonthIncome.toFixed(2)} €`;
    document.getElementById('monthExpense').innerText = isPrivacyMode ? '-**** €' : `-${totalMonthExpense.toFixed(2)} €`;
    const balance = totalMonthIncome - totalMonthExpense;
    const balanceEl = document.getElementById('monthBalance');
    balanceEl.innerText = isPrivacyMode ? '**** €' : `${balance >= 0 ? '+' : ''}${balance.toFixed(2)} €`;
    balanceEl.style.color = balance >= 0 ? 'var(--success)' : 'var(--danger)';

    updateHealthBar(totalMonthIncome, totalMonthExpense);

    document.getElementById('statPeakDay').innerText = peakDayExpense > 0 ? (isPrivacyMode ? `${peakDayKey.split('-')[2]} de ${monthNames[month]} (**** €)` : `${peakDayKey.split('-')[2]} de ${monthNames[month]} (${peakDayExpense.toFixed(2)}€)`) : '-';
    document.getElementById('statAvgExpense').innerText = isPrivacyMode ? '**** € / día' : `${(totalMonthExpense / daysInMonth).toFixed(2)} € / día`;

    let topCat = '-';
    let topCatVal = 0;
    Object.keys(categoryTotals).forEach(c => {
      if (categoryTotals[c] > topCatVal) {
        topCatVal = categoryTotals[c];
        topCat = isPrivacyMode ? `${c} (**** €)` : `${c} (${topCatVal.toFixed(2)}€)`;
      }
    });
    document.getElementById('statTopCategory').innerText = topCat;

    updateCharts(categoryTotals, totalMonthIncome, totalMonthExpense);
    renderBudgetBox(categoryTotals);
  }

  function renderListView() {
    const year = currentDate.getFullYear();
    const month = currentDate.getMonth();
    const prefix = `${year}-${String(month + 1).padStart(2, '0')}`;
    const searchFilter = document.getElementById('searchInput').value.toLowerCase().trim();
    const catFilter = document.getElementById('categoryFilter').value;
    const tagFilter = document.getElementById('tagFilter').value;

    const listEl = document.getElementById('listViewContent');
    listEl.innerHTML = '';

    let movements = [];
    Object.keys(financeData)
      .filter(key => key.startsWith(prefix))
      .forEach(date => {
        financeData[date].forEach(item => movements.push({ ...item, date }));
      });

    if (searchFilter || catFilter || tagFilter) {
      movements = movements.filter(m => {
        const matchSearch = m.desc.toLowerCase().includes(searchFilter) || 
                            (m.note && m.note.toLowerCase().includes(searchFilter));
        const matchCat = catFilter ? m.category === catFilter : true;
        const matchTag = tagFilter ? (m.tags && m.tags.includes(tagFilter)) : true;
        return matchSearch && matchCat && matchTag;
      });
    }

    if (movements.length === 0) {
      listEl.innerHTML = '<p style="color: var(--subtext); font-size: 0.9rem;">No hay movimientos este mes.</p>';
      return;
    }

    movements.sort((a, b) => b.date.localeCompare(a.date)).forEach(item => {
      const itemEl = document.createElement('div');
      itemEl.className = 'movement-item';
      const isIncome = item.type === 'income';
      
      let ticketThumbHtml = '';
      if (item.ticket) {
        ticketThumbHtml = `<img src="${item.ticket}" class="ticket-preview-thumb" onclick="openImageModal('${item.ticket}')" title="Ver ticket">`;
      }

      let tagsHtml = '';
      if (item.tags) {
        const tagsArr = item.tags.split(' ').filter(t => t.startsWith('#'));
        tagsArr.forEach(t => {
          tagsHtml += `<span class="tag-badge" onclick="filterTag('${t}')">${t}</span>`;
        });
      }

      itemEl.innerHTML = `
        <div>
          <span><strong>${item.date}:</strong> ${item.desc}</span>
          <span class="badge">${item.category}</span>
          ${tagsHtml}
          ${item.note ? `<br><small style="color:var(--subtext);">${item.note}</small>` : ''}
          ${ticketThumbHtml}
        </div>
        <div>
          <strong class="${isIncome ? 'text-income' : 'text-expense'}">
            ${formatAmount(item.amount, isIncome)}
          </strong>
        </div>
      `;
      listEl.appendChild(itemEl);
    });
  }

  function renderYearView() {
    const year = currentDate.getFullYear();
    document.getElementById('yearTitle').innerText = `Matriz Resumen de ${year}`;
    const yearGrid = document.getElementById('yearGrid');
    yearGrid.innerHTML = '';

    let totalYearIncome = 0;
    let totalYearExpense = 0;

    for (let m = 0; m < 12; m++) {
      const monthPrefix = `${year}-${String(m + 1).padStart(2, '0')}`;
      let monthInc = 0;
      let monthExp = 0;

      Object.keys(financeData)
        .filter(k => k.startsWith(monthPrefix))
        .forEach(k => {
          financeData[k].forEach(item => {
            if (item.type === 'income') monthInc += item.amount;
            else monthExp += item.amount;
          });
        });

      totalYearIncome += monthInc;
      totalYearExpense += monthExp;

      const balance = monthInc - monthExp;
      const monthCard = document.createElement('div');
      monthCard.className = 'month-card';
      monthCard.onclick = () => {
        currentDate.setMonth(m);
        activeView = 'calendar';
        document.getElementById('yearBtn').innerText = '📅 Vista Anual';
        document.getElementById('viewBtn').innerText = '📋 Lista';
        renderApp();
      };

      monthCard.innerHTML = `
        <h4>${monthNames[m]}</h4>
        <div class="month-card-stats">
          <span class="text-income">Ingresos: ${isPrivacyMode ? '+**** €' : `+${monthInc.toFixed(2)}€`}</span>
          <span class="text-expense">Gastos: ${isPrivacyMode ? '-**** €' : `-${monthExp.toFixed(2)}€`}</span>
          <hr style="border: none; border-top: 1px solid var(--border); margin: 4px 0;">
          <strong style="color: ${balance >= 0 ? 'var(--success)' : 'var(--danger)'}">
            Balance: ${isPrivacyMode ? '**** €' : `${balance >= 0 ? '+' : ''}${balance.toFixed(2)}€`}
          </strong>
        </div>
      `;
      yearGrid.appendChild(monthCard);
    }

    document.getElementById('monthIncome').innerText = isPrivacyMode ? '+**** € (Año)' : `+${totalYearIncome.toFixed(2)} € (Año)`;
    document.getElementById('monthExpense').innerText = isPrivacyMode ? '-**** € (Año)' : `-${totalYearExpense.toFixed(2)} € (Año)`;
    const yearBalance = totalYearIncome - totalYearExpense;
    const balanceEl = document.getElementById('monthBalance');
    balanceEl.innerText = isPrivacyMode ? '**** € (Año)' : `${yearBalance >= 0 ? '+' : ''}${yearBalance.toFixed(2)} € (Año)`;
    balanceEl.style.color = yearBalance >= 0 ? 'var(--success)' : 'var(--danger)';

    updateHealthBar(totalYearIncome, totalYearExpense);

    renderYearComparisonChart();
    renderAvgCategoryTable();
  }

  function renderYearComparisonChart() {
    const yearTotals = {};
    Object.keys(financeData).forEach(dateKey => {
      const y = dateKey.substring(0, 4);
      if (!yearTotals[y]) yearTotals[y] = { income: 0, expense: 0 };
      financeData[dateKey].forEach(item => {
        if (item.type === 'income') yearTotals[y].income += item.amount;
        else yearTotals[y].expense += item.amount;
      });
    });

    const years = Object.keys(yearTotals).sort();
    const ctx = document.getElementById('yearComparisonChart');
    if (!ctx) return;
    if (yearComparisonChartInstance) yearComparisonChartInstance.destroy();

    if (years.length === 0) return;

    yearComparisonChartInstance = new Chart(ctx, {
      type: 'bar',
      data: {
        labels: years,
        datasets: [
          { label: 'Ingresos', data: years.map(y => yearTotals[y].income), backgroundColor: '#10b981' },
          { label: 'Gastos', data: years.map(y => yearTotals[y].expense), backgroundColor: '#ef4444' }
        ]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        plugins: {
          legend: { display: true },
          tooltip: { callbacks: { label: (c) => isPrivacyMode ? '**** €' : `${c.dataset.label}: ${c.parsed.y.toFixed(2)} €` } }
        },
        scales: {
          y: { ticks: { callback: (v) => isPrivacyMode ? '****' : v } }
        }
      }
    });
  }

  function renderAvgCategoryTable() {
    const container = document.getElementById('avgCategoryTable');
    if (!container) return;

    const catTotals = {};
    const monthsWithData = new Set();

    Object.keys(financeData).forEach(dateKey => {
      const monthKey = dateKey.substring(0, 7);
      financeData[dateKey].forEach(item => {
        if (item.type === 'expense') {
          const cat = item.category || 'General';
          catTotals[cat] = (catTotals[cat] || 0) + item.amount;
          monthsWithData.add(monthKey);
        }
      });
    });

    const totalMonths = Math.max(monthsWithData.size, 1);
    const entries = Object.entries(catTotals).sort((a, b) => b[1] - a[1]);

    if (entries.length === 0) {
      container.innerHTML = '<p style="color: var(--subtext); font-size: 0.85rem; text-align:center;">Aún no hay suficientes datos históricos.</p>';
      return;
    }

    container.innerHTML = entries.map(([cat, total]) => {
      const avg = total / totalMonths;
      return `<div class="avg-cat-row"><span>${cat}</span><strong>${isPrivacyMode ? '**** €/mes' : `${avg.toFixed(2)} €/mes`}</strong></div>`;
    }).join('');
  }

  function updateCharts(categoryTotals, totalIncome, totalExpense) {
    const catLabels = Object.keys(categoryTotals);
    const catData = Object.values(categoryTotals);

    if (categoryChartInstance) categoryChartInstance.destroy();
    const ctxCat = document.getElementById('categoryChart').getContext('2d');
    categoryChartInstance = new Chart(ctxCat, {
      type: 'doughnut',
      data: {
        labels: catLabels.length ? catLabels : ['Sin Gastos'],
        datasets: [{
          data: catData.length ? catData : [1],
          backgroundColor: catData.length ? ['#ef4444', '#f59e0b', '#3b82f6', '#8b5cf6', '#ec4899', '#10b981', '#6366f1', '#64748b'] : ['#e2e8f0']
        }]
      },
      options: { responsive: true, maintainAspectRatio: false, plugins: { legend: { position: 'bottom' } } }
    });

    if (comparisonChartInstance) comparisonChartInstance.destroy();
    const ctxComp = document.getElementById('comparisonChart').getContext('2d');
    comparisonChartInstance = new Chart(ctxComp, {
      type: 'bar',
      data: {
        labels: ['Este Mes'],
        datasets: [
          { label: 'Ingresos', data: [totalIncome], backgroundColor: '#10b981' },
          { label: 'Gastos', data: [totalExpense], backgroundColor: '#ef4444' }
        ]
      },
      options: { responsive: true, maintainAspectRatio: false }
    });

    const year = currentDate.getFullYear();
    const monthlyIncomes = [];
    const monthlyExpenses = [];
    const monthlySavings = [];

    for (let m = 0; m < 12; m++) {
      const monthPrefix = `${year}-${String(m + 1).padStart(2, '0')}`;
      let mInc = 0;
      let mExp = 0;

      Object.keys(financeData)
        .filter(k => k.startsWith(monthPrefix))
        .forEach(k => {
          financeData[k].forEach(item => {
            if (item.type === 'income') mInc += item.amount;
            else mExp += item.amount;
          });
        });

      monthlyIncomes.push(mInc);
      monthlyExpenses.push(mExp);
      monthlySavings.push(mInc - mExp);
    }

    const currentMonthIdx = currentDate.getMonth();
    const pastSavings = monthlySavings.slice(0, currentMonthIdx + 1);
    const avgMonthlySaving = pastSavings.length > 0 ? pastSavings.reduce((a, b) => a + b, 0) / pastSavings.length : 0;
    
    let cumulativeCapital = 0;
    for(let i=0; i<=currentMonthIdx; i++) {
      cumulativeCapital += monthlySavings[i];
    }

    const forecastDatasetData = new Array(12).fill(null);
    let runningForecast = cumulativeCapital;
    for(let m = currentMonthIdx; m < 12; m++) {
      if(m === currentMonthIdx) {
        forecastDatasetData[m] = runningForecast;
      } else {
        runningForecast += avgMonthlySaving;
        forecastDatasetData[m] = runningForecast;
      }
    }

    if (trendChartInstance) trendChartInstance.destroy();
    const ctxTrend = document.getElementById('trendChart').getContext('2d');
    trendChartInstance = new Chart(ctxTrend, {
      type: 'line',
      data: {
        labels: monthNames,
        datasets: [
          {
            label: 'Ahorro Real (Neto)',
            data: monthlySavings,
            borderColor: '#4f46e5',
            backgroundColor: 'rgba(79, 70, 229, 0.1)',
            tension: 0.2,
            fill: true
          },
          {
            label: 'Proyección Ahorro (Forecast)',
            data: forecastDatasetData,
            borderColor: '#f59e0b',
            borderDash: [5, 5],
            tension: 0.2,
            fill: false
          }
        ]
      },
      options: { 
        responsive: true, 
        maintainAspectRatio: false,
        plugins: {
          legend: { position: 'bottom' }
        }
      }
    });
  }

  function generateFormalPDFReport() {
    if (activeView === 'year') {
      activeView = 'calendar';
      renderApp();
    }
    window.print();
  }

  function convertCurrency() {
    const val = parseFloat(document.getElementById('foreignAmount').value);
    const rate = parseFloat(document.getElementById('foreignCurrency').value);
    if (!isNaN(val) && val > 0 && !isNaN(rate)) {
      const convertedInEur = val / rate;
      document.getElementById('amountInput').value = convertedInEur.toFixed(2);
      document.getElementById('noteInput').value = `Divisa: ${val.toFixed(2)} (Tasa: ${rate})`;
    }
  }

  function handleTicketUpload(event) {
    const file = event.target.files[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = function(e) {
      temporaryTicketBase64 = e.target.result;
      document.getElementById('ticketLabelFile').innerText = '✅ Ticket adjuntado';
      document.getElementById('ticketLabelFile').style.borderColor = 'var(--success)';
      document.getElementById('ticketLabelFile').style.color = 'var(--success)';
    };
    reader.readAsDataURL(file);
  }

  function openImageModal(imgSrc) {
    const win = window.open("");
    win.document.write(`<img src="${imgSrc}" style="max-width:100%; height:auto;" />`);
  }

  function toggleView() {
    if (activeView === 'list') {
      activeView = 'calendar';
      document.getElementById('viewBtn').innerText = '📋 Lista';
    } else {
      activeView = 'list';
      document.getElementById('viewBtn').innerText = '📅 Calendario';
      document.getElementById('yearBtn').innerText = '📅 Vista Anual';
    }
    renderApp();
  }

  function toggleYearView() {
    if (activeView === 'year') {
      activeView = 'calendar';
      document.getElementById('yearBtn').innerText = '📅 Vista Anual';
    } else {
      activeView = 'year';
      document.getElementById('yearBtn').innerText = '📅 Calendario Mensual';
      document.getElementById('viewBtn').innerText = '📋 Lista';
    }
    renderApp();
  }

  function changeMonth(delta) {
    if (activeView === 'year') {
      currentDate.setFullYear(currentDate.getFullYear() + delta);
    } else {
      currentDate.setMonth(currentDate.getMonth() + delta);
    }
    renderApp();
  }

  function openModal(dateKey) {
    selectedDateKey = dateKey;
    document.getElementById('modalDateTitle').innerText = `Movimientos: ${dateKey}`;
    temporaryTicketBase64 = '';
    document.getElementById('ticketLabelFile').innerText = '📎 Adjuntar ticket';
    document.getElementById('ticketLabelFile').style.borderColor = 'var(--border)';
    document.getElementById('ticketLabelFile').style.color = 'inherit';
    document.getElementById('ticketFileInput').value = '';
    document.getElementById('tagsInput').value = '';
    document.getElementById('foreignAmount').value = '';
    updateDayTemplateSelect();
    renderMovements();
    document.getElementById('modalBackdrop').style.display = 'flex';
  }

  function closeModal() {
    document.getElementById('modalBackdrop').style.display = 'none';
    document.getElementById('descInput').value = '';
    document.getElementById('amountInput').value = '';
    document.getElementById('noteInput').value = '';
    document.getElementById('tagsInput').value = '';
    document.getElementById('foreignAmount').value = '';
    temporaryTicketBase64 = '';
    renderApp();
  }

  function updateDayTemplateSelect() {
    const sel = document.getElementById('dayTemplateSelect');
    sel.innerHTML = '';
    if (templates.length === 0) {
      sel.innerHTML = '<option value="">No hay plantillas guardadas</option>';
      return;
    }
    sel.innerHTML = '<option value="">-- Elegir plantilla rápida --</option>';
    templates.forEach(t => {
      const sign = t.type === 'income' ? '+' : '-';
      sel.innerHTML += `<option value="${t.id}">${t.desc} (${isPrivacyMode ? '**** €' : `${sign}${t.amount.toFixed(2)}€`})</option>`;
    });
  }

  function applySelectedTemplate() {
    const id = parseFloat(document.getElementById('dayTemplateSelect').value);
    if (!id) return;
    const tpl = templates.find(t => t.id === id);
    if (tpl) {
      if (!financeData[selectedDateKey]) financeData[selectedDateKey] = [];
      financeData[selectedDateKey].push({
        id: Date.now(),
        type: tpl.type,
        category: tpl.category,
        desc: tpl.desc,
        amount: tpl.amount,
        note: 'Plantilla',
        tags: '',
        ticket: ''
      });
      markUnsaved();
      renderMovements();
    }
  }

  let pendingDuplicateMovement = null;

  function addMovement() {
    const type = document.getElementById('typeInput').value;
    const category = document.getElementById('categoryInput').value;
    const desc = document.getElementById('descInput').value.trim();
    const amount = parseFloat(document.getElementById('amountInput').value);
    const note = document.getElementById('noteInput').value.trim();
    const tags = document.getElementById('tagsInput').value.trim();
    const ticket = temporaryTicketBase64;

    if (!desc || isNaN(amount) || amount <= 0) return;

    const movementData = { id: Date.now(), type, category, desc, amount, note, tags, ticket };

    const isDuplicate = (financeData[selectedDateKey] || []).some(m =>
      m.type === type && m.desc.trim().toLowerCase() === desc.toLowerCase() && Math.abs(m.amount - amount) < 0.001
    );

    if (isDuplicate) {
      pendingDuplicateMovement = movementData;
      document.getElementById('duplicateWarningText').innerText = `Ya existe un movimiento igual hoy: "${desc}" por ${amount.toFixed(2)} €. ¿Quieres añadirlo de todas formas?`;
      document.getElementById('duplicateWarningModalBackdrop').style.display = 'flex';
      return;
    }

    commitMovement(movementData);
  }

  function confirmAddDuplicateMovement() {
    if (pendingDuplicateMovement) commitMovement(pendingDuplicateMovement);
    pendingDuplicateMovement = null;
    document.getElementById('duplicateWarningModalBackdrop').style.display = 'none';
  }

  function cancelAddDuplicateMovement() {
    pendingDuplicateMovement = null;
    document.getElementById('duplicateWarningModalBackdrop').style.display = 'none';
  }

  function commitMovement(movementData) {
    if (!financeData[selectedDateKey]) financeData[selectedDateKey] = [];
    financeData[selectedDateKey].push(movementData);
    markUnsaved();
    renderMovements();

    document.getElementById('descInput').value = '';
    document.getElementById('amountInput').value = '';
    document.getElementById('noteInput').value = '';
    document.getElementById('tagsInput').value = '';
    document.getElementById('foreignAmount').value = '';
    temporaryTicketBase64 = '';
    document.getElementById('ticketLabelFile').innerText = '📎 Adjuntar ticket';
    document.getElementById('ticketLabelFile').style.borderColor = 'var(--border)';
    document.getElementById('ticketLabelFile').style.color = 'inherit';
    document.getElementById('ticketFileInput').value = '';
  }

  function deleteMovement(id) {
    const item = (financeData[selectedDateKey] || []).find(x => x.id === id);
    if (item) moveToTrash('movimiento', item.desc || 'Movimiento', item, { dateKey: selectedDateKey });
    financeData[selectedDateKey] = financeData[selectedDateKey].filter(item => item.id !== id);
    if (financeData[selectedDateKey].length === 0) delete financeData[selectedDateKey];
    markUnsaved();
    renderMovements();
  }

  function renderMovements() {
    const listEl = document.getElementById('movementList');
    listEl.innerHTML = '';
    const dayMovements = financeData[selectedDateKey] || [];

    if (dayMovements.length === 0) {
      listEl.innerHTML = '<p style="color: var(--subtext); font-size: 0.9rem;">No hay movimientos este día.</p>';
      return;
    }

    dayMovements.forEach(item => {
      const itemEl = document.createElement('div');
      itemEl.className = 'movement-item';
      const isIncome = item.type === 'income';

      let ticketThumbHtml = '';
      if (item.ticket) {
        ticketThumbHtml = `<img src="${item.ticket}" class="ticket-preview-thumb" onclick="openImageModal('${item.ticket}')" title="Ver ticket">`;
      }

      let tagsHtml = '';
      if (item.tags) {
        const tagsArr = item.tags.split(' ').filter(t => t.startsWith('#'));
        tagsArr.forEach(t => {
          tagsHtml += `<span class="tag-badge" onclick="filterTag('${t}')">${t}</span>`;
        });
      }

      itemEl.innerHTML = `
        <div>
          <span>${item.desc}</span>
          <span class="badge">${item.category || 'General'}</span>
          ${tagsHtml}
          ${item.note ? `<br><small style="color:var(--subtext);">${item.note}</small>` : ''}
          ${ticketThumbHtml}
        </div>
        <div>
          <strong class="${isIncome ? 'text-income' : 'text-expense'}">${formatAmount(item.amount, isIncome)}</strong>
          <button class="btn-danger" onclick="deleteMovement(${item.id})">✕</button>
        </div>
      `;
      listEl.appendChild(itemEl);
    });
  }

