  /* Gestor de Huchas / Metas de Ahorro Lateral Izquierdo */
  function addGoal() {
    const name = document.getElementById('goalName').value.trim();
    const target = parseFloat(document.getElementById('goalTarget').value);
    if (name && target > 0) {
      goals.push({ id: Date.now(), name, target, current: 0 });
      markUnsaved();
      renderGoalsList();
      document.getElementById('goalName').value = '';
      document.getElementById('goalTarget').value = '';
    }
  }

  function depositGoal(id) {
    const amount = parseFloat(prompt("¿Cuánto dinero quieres aportar?"));
    if (amount > 0) {
      const g = goals.find(x => x.id === id);
      if (g) {
        g.current += amount;
        markUnsaved();
        renderGoalsList();
      }
    }
  }

  function deleteGoal(id) {
    const item = goals.find(x => x.id === id);
    if (item) moveToTrash('meta', item.name || 'Hucha', item);
    goals = goals.filter(x => x.id !== id);
    markUnsaved();
    renderGoalsList();
  }

  function renderGoalsList() {
    const list = document.getElementById('goalsList');
    if (!list) return;
    list.innerHTML = '';
    if (goals.length === 0) {
      list.innerHTML = '<p style="color:var(--subtext); font-size:0.8rem; text-align:center; padding:10px 0;">No tienes metas activas.</p>';
      return;
    }
    goals.forEach(g => {
      const pct = Math.min(100, (g.current / g.target) * 100);
      list.innerHTML += `
        <div style="margin-bottom: 12px; border-bottom: 1px solid var(--border); padding-bottom: 8px;">
          <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 4px; font-size: 0.82rem;">
            <span><strong>${g.name}:</strong> ${formatGenericAmount(g.current)} / ${formatGenericAmount(g.target)}</span>
            <div>
              <button onclick="depositGoal(${g.id})" class="btn-cyan" style="padding: 2px 6px; font-size: 0.75rem;">+ Aportar</button>
              <button class="btn-danger" onclick="deleteGoal(${g.id})" style="padding: 2px 6px; font-size: 0.75rem;">✕</button>
            </div>
          </div>
          <div class="goal-progress"><div class="goal-bar" style="width: ${pct}%;"></div></div>
        </div>`;
    });
  }

  function openBudgetsModal() {
    const list = document.getElementById('budgetsConfigList');
    list.innerHTML = '';
    categories.forEach(cat => {
      const current = budgets[cat] || '';
      list.innerHTML += `
        <div class="budget-config-row">
          <span>${cat}</span>
          <input type="number" min="0" step="1" placeholder="Sin límite" value="${current}" onchange="setBudgetValue('${cat}', this.value)">
        </div>`;
    });
    document.getElementById('budgetsModalBackdrop').style.display = 'flex';
  }

  function closeBudgetsModal() {
    document.getElementById('budgetsModalBackdrop').style.display = 'none';
    renderCalendar();
  }

  function setBudgetValue(cat, value) {
    const num = parseFloat(value);
    if (!num || num <= 0) {
      delete budgets[cat];
    } else {
      budgets[cat] = num;
    }
    markUnsaved();
  }

  function renderBudgetBox(categoryTotals) {
    const box = document.getElementById('budgetBox');
    const content = document.getElementById('budgetBoxContent');
    if (!box || !content) return;

    const activeBudgets = Object.keys(budgets).filter(c => budgets[c] > 0);
    if (activeBudgets.length === 0) {
      box.style.display = 'none';
      return;
    }

    box.style.display = 'block';
    content.innerHTML = '';
    activeBudgets.forEach(cat => {
      const limit = budgets[cat];
      const spent = categoryTotals[cat] || 0;
      const pct = Math.min(100, (spent / limit) * 100);
      let color = 'var(--success)';
      if (pct >= 100) color = 'var(--danger)';
      else if (pct >= 75) color = 'var(--accent)';

      content.innerHTML += `
        <div class="budget-row">
          <div class="budget-row-labels">
            <span>${cat}</span>
            <span>${isPrivacyMode ? '**** €' : `${spent.toFixed(2)} € / ${limit.toFixed(2)} €`}</span>
          </div>
          <div class="budget-bar-track">
            <div class="budget-bar-fill" style="width: ${pct}%; background: ${color};"></div>
          </div>
        </div>`;
    });
  }

  function openCategoriesModal() {
    renderCategoriesList();
    document.getElementById('categoriesModalBackdrop').style.display = 'flex';
  }
  function closeCategoriesModal() {
    document.getElementById('categoriesModalBackdrop').style.display = 'none';
    renderApp();
  }
  function addCategory() {
    const val = document.getElementById('newCatInput').value.trim();
    if (val && !categories.includes(val)) {
      categories.push(val);
      markUnsaved();
      renderCategoriesList();
      document.getElementById('newCatInput').value = '';
    }
  }
  function deleteCategory(cat) {
    categories = categories.filter(c => c !== cat);
    markUnsaved();
    renderCategoriesList();
  }
  function resetCategories() {
    categories = ["Comida", "Vivienda", "Transporte", "Ocio", "Servicios", "Salario", "Bizum", "Otros"];
    markUnsaved();
    renderCategoriesList();
  }
  function renderCategoriesList() {
    const list = document.getElementById('categoriesList');
    list.innerHTML = '';
    categories.forEach(cat => {
      list.innerHTML += `
        <div class="movement-item">
          <span>${cat}</span>
          <button class="btn-danger" onclick="deleteCategory('${cat}')">✕</button>
        </div>`;
    });
  }

  function openTemplatesModal() {
    renderTemplatesList();
    document.getElementById('templatesModalBackdrop').style.display = 'flex';
  }
  function closeTemplatesModal() {
    document.getElementById('templatesModalBackdrop').style.display = 'none';
    renderApp();
  }
  function addTemplate() {
    const type = document.getElementById('tplType').value;
    const category = document.getElementById('tplCategory').value;
    const desc = document.getElementById('tplDesc').value.trim();
    const amount = parseFloat(document.getElementById('tplAmount').value);
    const recurring = document.getElementById('tplRecurring').checked;
    const recurrentDay = Math.min(28, Math.max(1, parseInt(document.getElementById('tplRecurrentDay').value) || 1));

    if (!desc || isNaN(amount) || amount <= 0) return;

    templates.push({ id: Date.now(), type, category, desc, amount, recurring, recurrentDay, lastAppliedMonth: null });
    markUnsaved();
    renderTemplatesList();

    document.getElementById('tplDesc').value = '';
    document.getElementById('tplAmount').value = '';
    document.getElementById('tplRecurring').checked = false;
    document.getElementById('tplRecurrentDayWrap').style.display = 'none';
  }
  function deleteTemplate(id) {
    templates = templates.filter(item => item.id !== id);
    markUnsaved();
    renderTemplatesList();
  }
  function renderTemplatesList() {
    const listEl = document.getElementById('templatesList');
    listEl.innerHTML = '';
    if (templates.length === 0) {
      listEl.innerHTML = '<p style="color: var(--subtext); font-size: 0.85rem;">No tienes plantillas creadas.</p>';
      return;
    }
    templates.forEach(item => {
      const itemEl = document.createElement('div');
      itemEl.className = 'movement-item';
      const isIncome = item.type === 'income';
      itemEl.innerHTML = `
        <div>
          <span>${item.desc}</span>
          <span class="badge">${item.category}</span>
          ${item.recurring ? `<span class="badge" style="background:rgba(6,182,212,0.15); color:#06b6d4;">🔁 Día ${item.recurrentDay}</span>` : ''}
        </div>
        <div>
          <strong class="${isIncome ? 'text-income' : 'text-expense'}">${formatAmount(item.amount, isIncome)}</strong>
          <button class="btn-danger" onclick="deleteTemplate(${item.id})">✕</button>
        </div>`;
      listEl.appendChild(itemEl);
    });
  }

  // Aplica automáticamente, una vez al mes, las plantillas marcadas como recurrentes.
  // Solo se ejecuta cuando abres el dashboard (no hay servidor en segundo plano).
  function applyRecurringTemplates() {
    const today = new Date();
    const currentMonthKey = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, '0')}`;
    let appliedAny = false;

    templates.forEach(tpl => {
      if (!tpl.recurring) return;
      if (tpl.lastAppliedMonth === currentMonthKey) return;

      const day = Math.min(tpl.recurrentDay || 1, 28);
      const dateKey = `${currentMonthKey}-${String(day).padStart(2, '0')}`;

      if (!financeData[dateKey]) financeData[dateKey] = [];
      financeData[dateKey].push({
        id: Date.now() + Math.random(),
        type: tpl.type,
        category: tpl.category,
        desc: tpl.desc,
        amount: tpl.amount,
        note: 'Plantilla automática',
        tags: '',
        ticket: ''
      });

      tpl.lastAppliedMonth = currentMonthKey;
      appliedAny = true;
    });

    if (appliedAny) {
      markUnsaved();
      renderApp();
      showCopyToast('🔁 Plantillas recurrentes de este mes aplicadas automáticamente');
    }
  }

