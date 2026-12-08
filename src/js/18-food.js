  /* Módulo de Alimentación (sin calorías): diario por día, menú semanal, plantillas
     y paso de ingredientes a la lista de Compras.
     Datos: meals = { 'AAAA-MM-DD': [ { id, type, text, ingredients: [] } ] }
            mealTemplates = [ { id, type, text, ingredients: [] } ] */

  const mealTypes = [
    { key: 'desayuno', label: '🥐 Desayuno' },
    { key: 'comida', label: '🍽️ Comida' },
    { key: 'cena', label: '🌙 Cena' },
    { key: 'snack', label: '🍎 Snack' }
  ];
  // Grupos y mínimos: recomendaciones dietéticas AESAN 2022 (adulto sano). Cada comida marcada con un
  // grupo cuenta como 1 ración. daily = mínimo por día; weeklyMin / weeklyMax = límites por semana.
  const foodGroups = [
    { key: 'verdura', label: '🥦 Verdura', daily: 3 },
    { key: 'fruta', label: '🍎 Fruta', daily: 2 },
    { key: 'cereal', label: '🍞 Cereal', daily: 3 },
    { key: 'lacteo', label: '🥛 Lácteo', daily: 2 },
    { key: 'legumbre', label: '🫘 Legumbre', weeklyMin: 4 },
    { key: 'pescado', label: '🐟 Pescado', weeklyMin: 3 },
    { key: 'huevo', label: '🥚 Huevo', weeklyMin: 2, weeklyMax: 4 },
    { key: 'carne', label: '🍗 Carne', weeklyMax: 3 },
    { key: 'frutossecos', label: '🥜 Frutos secos', weeklyMin: 3 }
  ];
  let activeFoodTab = 'diario';
  let foodMonthDate = new Date();
  let selectedFoodDateKey = '';
  let foodWeekStart = foodMondayOf(new Date());
  let editingMealId = null;

  // Escapa también comillas: así es seguro dentro de atributos value="..."
  function foodEsc(str) {
    return String(str == null ? '' : str)
      .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;').replace(/'/g, '&#39;');
  }

  function foodDateKey(d) {
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  }

  function foodMondayOf(d) {
    const x = new Date(d.getFullYear(), d.getMonth(), d.getDate());
    x.setDate(x.getDate() - ((x.getDay() + 6) % 7));
    return x;
  }

  function foodTypeLabel(key) {
    const t = mealTypes.find(m => m.key === key);
    return t ? t.label : foodEsc(key);
  }

  function foodGroupChecks(containerId, selected) {
    const sel = Array.isArray(selected) ? selected : [];
    document.getElementById(containerId).innerHTML = foodGroups.map(g =>
      `<label class="food-group-check"><input type="checkbox" value="${g.key}" ${sel.includes(g.key) ? 'checked' : ''}> ${g.label}</label>`).join('');
  }
  function foodReadGroups(containerId) {
    return [...document.querySelectorAll(`#${containerId} input:checked`)].map(i => i.value);
  }
  function foodGroupBadges(groups) {
    if (!Array.isArray(groups)) return '';
    return groups.filter(k => foodGroups.some(g => g.key === k))
      .map(k => foodGroups.find(g => g.key === k).label.split(' ')[0]).join('');
  }

  function parseIngredients(str) {
    return String(str || '').split(',').map(s => s.trim()).filter(Boolean);
  }

  function goToFood() {
    hideAllViewports();
    document.getElementById('homeScreen').style.display = 'none';
    document.getElementById('backHomeBar').style.display = 'flex';
    document.getElementById('foodViewport').style.display = 'block';
    if (!selectedFoodDateKey) selectedFoodDateKey = foodDateKey(new Date());
    renderFood();
  }

  function switchFoodTab(tab, btn) {
    activeFoodTab = tab;
    document.querySelectorAll('#foodViewport .shopping-tabs .shopping-tab-btn').forEach(b => b.classList.remove('active'));
    if (btn) btn.classList.add('active');
    document.getElementById('foodTabDiario').classList.toggle('hidden', tab !== 'diario');
    document.getElementById('foodTabSemana').classList.toggle('hidden', tab !== 'semana');
    document.getElementById('foodTabPlantillas').classList.toggle('hidden', tab !== 'plantillas');
    renderFood();
  }

  function renderFood() {
    if (!document.getElementById('foodViewport')) return;
    if (activeFoodTab === 'diario') { renderFoodMonth(); renderFoodDayPanel(); }
    else if (activeFoodTab === 'semana') renderFoodWeek();
    else renderFoodTemplates();
  }

  // ---------- DIARIO ----------
  function changeFoodMonth(delta) {
    foodMonthDate = new Date(foodMonthDate.getFullYear(), foodMonthDate.getMonth() + delta, 1);
    renderFoodMonth();
  }

  function renderFoodMonth() {
    const grid = document.getElementById('foodCalendarGrid');
    if (!grid) return;
    const year = foodMonthDate.getFullYear();
    const month = foodMonthDate.getMonth();
    document.getElementById('foodMonthTitle').innerText = `${monthNames[month]} ${year}`;

    let html = weekDays.map(d => `<div class="weekday">${d}</div>`).join('');
    const firstDayIndex = (new Date(year, month, 1).getDay() + 6) % 7;
    const daysInMonth = new Date(year, month + 1, 0).getDate();
    for (let i = 0; i < firstDayIndex; i++) html += '<div class="day empty"></div>';

    const todayKey = foodDateKey(new Date());
    for (let d = 1; d <= daysInMonth; d++) {
      const key = `${year}-${String(month + 1).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
      const list = meals[key] || [];
      const preview = list.slice(0, 3).map(m => `<div class="food-day-line">${foodEsc(m.text)}</div>`).join('');
      const wt = waterTotal(key);
      const waterLine = wt > 0 ? `<div class="food-day-line" style="color:#3b82f6;">💧 ${waterFmt(wt)}</div>` : '';
      const more = list.length > 3 ? `<div class="food-day-line" style="color:var(--subtext);">+${list.length - 3} más</div>` : '';
      const border = key === selectedFoodDateKey ? 'border-color:var(--primary); border-width:2px;' : (key === todayKey ? 'border-color:var(--primary);' : '');
      html += `<div class="day" style="${border}" onclick="selectFoodDay('${key}')">
        <span class="day-number">${d}</span>
        <div style="flex:1; min-width:0;">${preview}${more}${waterLine}</div>
      </div>`;
    }
    grid.innerHTML = html;
  }

  function selectFoodDay(key) {
    selectedFoodDateKey = key;
    renderFoodMonth();
    renderFoodDayPanel();
  }

  function renderFoodDayPanel() {
    const panel = document.getElementById('foodDayPanel');
    if (!panel) return;
    if (!selectedFoodDateKey) { panel.innerHTML = ''; return; }
    const [y, m, d] = selectedFoodDateKey.split('-').map(Number);
    const title = `${d} de ${monthNames[m - 1]} de ${y}`;
    const list = meals[selectedFoodDateKey] || [];

    let body = '';
    mealTypes.forEach(t => {
      const items = list.filter(x => x.type === t.key);
      if (items.length === 0) return;
      body += `<div style="margin-top:8px; font-weight:600; font-size:0.85rem;">${t.label}</div>` +
        items.map(x => foodEntryRow(x, selectedFoodDateKey)).join('');
    });
    if (!body) body = '<p style="color:var(--subtext); font-size:0.9rem; margin-top:8px;">Nada apuntado este día.</p>';

    panel.innerHTML = `
      <div class="food-day-panel">
        <div style="display:flex; justify-content:space-between; align-items:center; gap:8px; flex-wrap:wrap;">
          <h3 style="font-size:1.05rem;">📔 ${title}</h3>
          <button class="hide-on-readonly" onclick="openMealModal('${selectedFoodDateKey}')">+ Añadir comida</button>
        </div>
        ${body}
        ${renderWaterBlock(selectedFoodDateKey)}
      </div>
      ${renderFoodDayGuide(selectedFoodDateKey)}`;
  }

  function foodEntryRow(x, dateKey) {
    const ings = (x.ingredients || []).length > 0
      ? `<div style="font-size:0.75rem; color:var(--subtext);">🧺 ${foodEsc(x.ingredients.join(', '))}</div>` : '';
    return `<div class="shopping-list-item">
      <div style="flex:1; min-width:0;">
        <div>${foodEsc(x.text)} <span title="Grupos">${foodGroupBadges(x.groups)}</span></div>${ings}
      </div>
      <button class="btn-secondary hide-on-readonly" onclick="openMealModal('${dateKey}', null, ${Number(x.id)})" style="padding:2px 6px; font-size:0.7rem;">✏️</button>
      <button class="btn-danger hide-on-readonly" onclick="deleteMeal('${dateKey}', ${Number(x.id)})" style="padding:2px 6px; font-size:0.7rem;">✕</button>
    </div>`;
  }

  // ---------- GUÍA ----------
  function foodCountGroups(dateKeys) {
    const c = {};
    foodGroups.forEach(g => { c[g.key] = 0; });
    dateKeys.forEach(k => (meals[k] || []).forEach(m => {
      (Array.isArray(m.groups) ? m.groups : []).forEach(g => {
        if (Object.prototype.hasOwnProperty.call(c, g)) c[g]++;
      });
    }));
    return c;
  }

  // Estado de un día: 'none' (sin apuntes), 'ok', 'pending' (hoy/futuro) o 'bad' (día pasado incompleto)
  function foodDayStatus(dateKey) {
    if (!(meals[dateKey] || []).length) return 'none';
    const counts = foodCountGroups([dateKey]);
    const missing = foodGroups.filter(g => g.daily && counts[g.key] < g.daily);
    if (missing.length === 0) return 'ok';
    return dateKey < foodDateKey(new Date()) ? 'bad' : 'pending';
  }

  function foodWeekKeys(monday) {
    return Array.from({ length: 7 }, (_, i) =>
      foodDateKey(new Date(monday.getFullYear(), monday.getMonth(), monday.getDate() + i)));
  }

  function foodWeekIssues(monday) {
    const keys = foodWeekKeys(monday);
    const counts = foodCountGroups(keys);
    const over = foodGroups.filter(g => g.weeklyMax !== undefined && counts[g.key] > g.weeklyMax)
      .map(g => `${g.label}: llevas ${counts[g.key]} esta semana (máximo ${g.weeklyMax})`);
    return { keys, counts, over };
  }

  function renderFoodDayGuide(dateKey) {
    const list = meals[dateKey] || [];
    if (list.length === 0) return '';
    const counts = foodCountGroups([dateKey]);
    const tagged = list.some(m => Array.isArray(m.groups) && m.groups.length > 0);
    const isPast = dateKey < foodDateKey(new Date());
    const daily = foodGroups.filter(g => g.daily);
    const missing = daily.filter(g => counts[g.key] < g.daily);

    const rows = daily.map(g => {
      const ok = counts[g.key] >= g.daily;
      return `<div class="food-guide-row">${ok ? '✅' : (isPast ? '⚠️' : '⏳')} ${g.label}: ${counts[g.key]}/${g.daily}</div>`;
    }).join('');

    let verdict;
    if (!tagged) verdict = 'ℹ️ Marca los grupos de cada comida (al editarla) para que la guía pueda valorar el día.';
    else if (missing.length === 0) verdict = '✅ Día correcto: cumples el mínimo de cada grupo.';
    else if (isPast) verdict = `⚠️ Día incompleto. Faltó: ${missing.map(g => g.label).join(', ')}.`;
    else verdict = `⏳ Vas bien, pero aún te falta: ${missing.map(g => g.label).join(', ')}.`;

    const monday = foodMondayOf(new Date(...dateKey.split('-').map((v, i) => i === 1 ? Number(v) - 1 : Number(v))));
    const over = foodWeekIssues(monday).over;
    const overHtml = over.map(t => `<div class="food-guide-row" style="color:#b45309;">⚠️ ${t}</div>`).join('');

    return `<div class="food-guide">
      <div style="font-weight:700; margin-bottom:6px;">🧭 Guía del día</div>
      <div class="food-guide-grid">${rows}</div>
      <div style="margin-top:8px; font-weight:600;">${verdict}</div>
      ${overHtml}
      <div style="margin-top:8px; font-size:0.7rem; color:var(--subtext);">Guía general para adultos sanos (recomendaciones AESAN 2022). Cada comida marcada con un grupo cuenta 1 ración. No sustituye el consejo de un profesional.</div>
    </div>`;
  }

  function renderFoodWeekGuide() {
    const box = document.getElementById('foodWeekGuide');
    if (!box) return;
    const { keys, counts, over } = foodWeekIssues(foodWeekStart);
    const weekEnded = keys[6] < foodDateKey(new Date());
    const icons = { ok: '✅', bad: '⚠️', pending: '⏳', none: '·' };
    const dayRow = keys.map((k, i) => `<span class="food-guide-day" title="${weekDays[i]}">${weekDays[i]} ${icons[foodDayStatus(k)]}</span>`).join('');

    const weekly = foodGroups.filter(g => g.weeklyMin !== undefined || g.weeklyMax !== undefined).map(g => {
      const n = counts[g.key];
      let icon, target;
      if (g.weeklyMin !== undefined && g.weeklyMax !== undefined) target = `${g.weeklyMin}-${g.weeklyMax}`;
      else if (g.weeklyMin !== undefined) target = `mín. ${g.weeklyMin}`;
      else target = `máx. ${g.weeklyMax}`;
      if (g.weeklyMax !== undefined && n > g.weeklyMax) icon = '⚠️';
      else if (g.weeklyMin !== undefined && n < g.weeklyMin) icon = weekEnded ? '⚠️' : '⏳';
      else icon = '✅';
      return `<div class="food-guide-row">${icon} ${g.label}: ${n} (${target})</div>`;
    }).join('');

    box.innerHTML = `<div class="food-guide">
      <div style="font-weight:700; margin-bottom:6px;">🧭 Guía de la semana</div>
      <div style="margin-bottom:8px;">${dayRow}</div>
      <div class="food-guide-grid">${weekly}</div>
      ${over.length ? '<div style="margin-top:8px; font-weight:600; color:#b45309;">Ojo: ' + over.map(t => foodEsc(t)).join(' · ') + '</div>' : ''}
      <div style="margin-top:8px; font-size:0.7rem; color:var(--subtext);">⏳ = aún a tiempo esta semana. Guía general para adultos sanos (AESAN 2022); no sustituye el consejo de un profesional.</div>
    </div>`;
  }

  // ---------- ALTA / EDICIÓN ----------
  function openMealModal(dateKey, type, id) {
    editingMealId = id || null;
    let entry = null;
    if (id) entry = (meals[dateKey] || []).find(x => Number(x.id) === Number(id)) || null;

    document.getElementById('mealModalTitle').innerText = entry ? '✏️ Editar comida' : '🍽️ Añadir comida';
    document.getElementById('mealDateInput').value = dateKey;
    document.getElementById('mealDateInput').dataset.original = dateKey;
    document.getElementById('mealTypeInput').innerHTML = mealTypes.map(t => `<option value="${t.key}">${t.label}</option>`).join('');
    document.getElementById('mealTypeInput').value = entry ? entry.type : (type || 'comida');
    document.getElementById('mealTextInput').value = entry ? entry.text : '';
    document.getElementById('mealIngredientsInput').value = entry ? (entry.ingredients || []).join(', ') : '';
    document.getElementById('mealSaveTemplateInput').checked = false;
    foodGroupChecks('mealGroupsInput', entry ? entry.groups : []);

    const sel = document.getElementById('mealTemplateSelect');
    sel.innerHTML = '<option value="">— Usar una plantilla —</option>' +
      mealTemplates.map(t => `<option value="${Number(t.id)}">${foodEsc(t.text)}</option>`).join('');
    sel.style.display = entry || mealTemplates.length === 0 ? 'none' : '';

    document.getElementById('mealModalBackdrop').style.display = 'flex';
    document.getElementById('mealTextInput').focus();
  }

  function closeMealModal() {
    document.getElementById('mealModalBackdrop').style.display = 'none';
    editingMealId = null;
  }

  function applyMealTemplateToModal() {
    const id = Number(document.getElementById('mealTemplateSelect').value);
    const t = mealTemplates.find(x => Number(x.id) === id);
    if (!t) return;
    document.getElementById('mealTypeInput').value = t.type;
    document.getElementById('mealTextInput').value = t.text;
    document.getElementById('mealIngredientsInput').value = (t.ingredients || []).join(', ');
    foodGroupChecks('mealGroupsInput', t.groups);
  }

  function saveMeal() {
    const dateKey = document.getElementById('mealDateInput').value;
    const originalKey = document.getElementById('mealDateInput').dataset.original;
    const type = document.getElementById('mealTypeInput').value;
    const text = document.getElementById('mealTextInput').value.trim();
    const ingredients = parseIngredients(document.getElementById('mealIngredientsInput').value);
    const groups = foodReadGroups('mealGroupsInput');
    if (!dateKey) { alert('Elige una fecha.'); return; }
    if (!text) { alert('Escribe qué se come.'); return; }

    if (editingMealId) {
      const oldList = meals[originalKey] || [];
      const entry = oldList.find(x => Number(x.id) === Number(editingMealId));
      if (entry) {
        entry.type = type; entry.text = text; entry.ingredients = ingredients; entry.groups = groups;
        if (dateKey !== originalKey) {
          meals[originalKey] = oldList.filter(x => x !== entry);
          if (meals[originalKey].length === 0) delete meals[originalKey];
          if (!meals[dateKey]) meals[dateKey] = [];
          meals[dateKey].push(entry);
        }
      }
    } else {
      if (!meals[dateKey]) meals[dateKey] = [];
      meals[dateKey].push({ id: Date.now(), type, text, ingredients, groups });
    }

    if (document.getElementById('mealSaveTemplateInput').checked &&
        !mealTemplates.some(t => t.type === type && t.text.toLowerCase() === text.toLowerCase())) {
      mealTemplates.push({ id: Date.now() + 1, type, text, ingredients, groups });
    }

    selectedFoodDateKey = dateKey;
    markUnsaved();
    closeMealModal();
    renderFood();
  }

  function deleteMeal(dateKey, id) {
    const list = meals[dateKey] || [];
    const item = list.find(x => Number(x.id) === Number(id));
    if (!item) return;
    moveToTrash('comida', item.text || 'Comida', item, { dateKey });
    meals[dateKey] = list.filter(x => x !== item);
    if (meals[dateKey].length === 0) delete meals[dateKey];
    markUnsaved();
    renderFood();
  }

  // ---------- MENÚ SEMANAL ----------
  function changeFoodWeek(delta) {
    foodWeekStart = new Date(foodWeekStart.getFullYear(), foodWeekStart.getMonth(), foodWeekStart.getDate() + delta * 7);
    renderFoodWeek();
  }

  function goFoodThisWeek() {
    foodWeekStart = foodMondayOf(new Date());
    renderFoodWeek();
  }

  function foodWeekDays() {
    return Array.from({ length: 7 }, (_, i) =>
      new Date(foodWeekStart.getFullYear(), foodWeekStart.getMonth(), foodWeekStart.getDate() + i));
  }

  function renderFoodWeek() {
    const grid = document.getElementById('foodWeekGrid');
    if (!grid) return;
    const days = foodWeekDays();
    const first = days[0], last = days[6];
    document.getElementById('foodWeekTitle').innerText =
      `${first.getDate()} ${monthNames[first.getMonth()].slice(0, 3)} – ${last.getDate()} ${monthNames[last.getMonth()].slice(0, 3)} ${last.getFullYear()}`;

    const todayKey = foodDateKey(new Date());
    let html = '<div></div>' + days.map((d, i) =>
      `<div class="weekday" style="${foodDateKey(d) === todayKey ? 'background:var(--primary); color:white;' : ''}">${weekDays[i]} ${d.getDate()}</div>`).join('');

    mealTypes.forEach(t => {
      html += `<div class="food-week-rowlabel">${t.label}</div>`;
      days.forEach(d => {
        const key = foodDateKey(d);
        const items = (meals[key] || []).filter(x => x.type === t.key);
        html += `<div class="food-week-cell">` +
          items.map(x => `<div class="food-week-item" title="Editar" onclick="openMealModal('${key}', null, ${Number(x.id)})">${foodEsc(x.text)}</div>`).join('') +
          `<button class="btn-secondary hide-on-readonly food-week-add" onclick="openMealModal('${key}', '${t.key}')">+</button></div>`;
      });
    });
    grid.innerHTML = html;
    renderFoodWeekGuide();
  }

  // Reúne los ingredientes de la semana mostrada, quita repetidos y los que ya están
  // sin comprar en la lista. Pide confirmación antes de añadir nada.
  function sendWeekToShopping() {
    const wanted = new Map();
    foodWeekDays().forEach(d => {
      (meals[foodDateKey(d)] || []).forEach(m => {
        (m.ingredients || []).forEach(ing => {
          const k = String(ing).trim().toLowerCase();
          if (k && !wanted.has(k)) wanted.set(k, String(ing).trim());
        });
      });
    });
    const pending = new Set(shoppingList.filter(i => !i.checked).map(i => String(i.name).trim().toLowerCase()));
    const toAdd = [...wanted.entries()].filter(([k]) => !pending.has(k)).map(([, v]) => v);

    if (wanted.size === 0) { alert('Esta semana no tiene ingredientes apuntados.'); return; }
    if (toAdd.length === 0) { alert('Todos los ingredientes de la semana ya están en tu lista de Compras.'); return; }
    if (!confirm(`Se añadirán ${toAdd.length} producto(s) a la lista de Compras:\n\n${toAdd.join(', ')}\n\n¿Continuar?`)) return;

    const base = Date.now();
    toAdd.forEach((name, i) => shoppingList.push({ id: base + i, name, aisle: 'Otros', price: 0, checked: false }));
    markUnsaved();
    if (typeof renderShoppingList === 'function') renderShoppingList();
    showCopyToast(`🛒 ${toAdd.length} producto(s) añadidos a Compras`);
  }

  // ---------- PLANTILLAS ----------
  function renderFoodTemplates() {
    const box = document.getElementById('foodTemplatesList');
    if (!box) return;
    document.getElementById('foodTplTypeInput').innerHTML = mealTypes.map(t => `<option value="${t.key}">${t.label}</option>`).join('');
    if (!document.getElementById('foodTplGroups').firstChild) foodGroupChecks('foodTplGroups', []);
    if (mealTemplates.length === 0) {
      box.innerHTML = '<p style="color:var(--subtext); font-size:0.9rem;">Aún no hay plantillas. Crea una arriba o marca "Guardar como plantilla" al añadir una comida.</p>';
      return;
    }
    box.innerHTML = mealTemplates.map(t => `
      <div class="shopping-list-item">
        <span class="shopping-aisle-badge">${foodTypeLabel(t.type)}</span>
        <div style="flex:1; min-width:0;">
          <div>${foodEsc(t.text)} ${foodGroupBadges(t.groups)}</div>
          ${(t.ingredients || []).length ? `<div style="font-size:0.75rem; color:var(--subtext);">🧺 ${foodEsc(t.ingredients.join(', '))}</div>` : ''}
        </div>
        <button class="btn-danger hide-on-readonly" onclick="deleteFoodTemplate(${Number(t.id)})" style="padding:2px 6px; font-size:0.7rem;">✕</button>
      </div>`).join('');
  }

  function addFoodTemplate() {
    const type = document.getElementById('foodTplTypeInput').value;
    const text = document.getElementById('foodTplTextInput').value.trim();
    const ingredients = parseIngredients(document.getElementById('foodTplIngInput').value);
    const groups = foodReadGroups('foodTplGroups');
    if (!text) { alert('Escribe el nombre de la plantilla.'); return; }
    mealTemplates.push({ id: Date.now(), type, text, ingredients, groups });
    foodGroupChecks('foodTplGroups', []);
    document.getElementById('foodTplTextInput').value = '';
    document.getElementById('foodTplIngInput').value = '';
    markUnsaved();
    renderFoodTemplates();
  }

  function deleteFoodTemplate(id) {
    if (!confirm('¿Borrar esta plantilla?')) return;
    mealTemplates = mealTemplates.filter(t => Number(t.id) !== Number(id));
    markUnsaved();
    renderFoodTemplates();
  }
