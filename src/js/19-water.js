  /* Agua dentro de Alimentación (Diario): una anotación más por día.
     Datos: water = { 'AAAA-MM-DD': [ { id, ml } ] }
            waterSettings = { goal: 2000 } */

  const waterQuickAmounts = [250, 500, 1000];

  function waterSettingsSafe() {
    if (!waterSettings || typeof waterSettings !== 'object' || Array.isArray(waterSettings)) waterSettings = {};
    const g = Number(waterSettings.goal);
    waterSettings.goal = (g >= 500 && g <= 10000) ? Math.round(g) : 2000;
    return waterSettings;
  }

  function waterKey(d) {
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  }

  function waterTotal(key) {
    const list = Array.isArray(water[key]) ? water[key] : [];
    return list.reduce((s, e) => s + (Number(e.ml) || 0), 0);
  }

  function waterFmt(ml) {
    const l = ml / 1000;
    return (Number.isInteger(l) ? String(l) : l.toFixed(2).replace(/0$/, '').replace('.', ',')) + ' L';
  }

  // Bloque HTML de agua para el panel de un día del Diario
  function renderWaterBlock(key) {
    const goal = waterSettingsSafe().goal;
    const total = waterTotal(key);
    const pct = Math.min(100, Math.round(total / goal * 100));
    const entries = (Array.isArray(water[key]) ? water[key] : []).map(e => `${Number(e.ml)} ml`).join(' · ');
    return `<div style="margin-top:10px; padding-top:10px; border-top:1px dashed var(--border);">
      <div style="display:flex; justify-content:space-between; align-items:center; gap:8px; flex-wrap:wrap;">
        <div style="font-weight:600; font-size:0.85rem;">💧 Agua: ${waterFmt(total)} <span style="font-weight:400; color:var(--subtext);">de ${waterFmt(goal)} (${pct}%)</span></div>
        <div class="hide-on-readonly" style="display:flex; gap:6px; flex-wrap:wrap; align-items:center;">
          ${waterQuickAmounts.map(ml => `<button style="padding:2px 8px; font-size:0.75rem;" onclick="addWater('${key}', ${ml})">+${ml >= 1000 ? (ml / 1000) + ' L' : ml + ' ml'}</button>`).join('')}
          <input type="number" id="waterCustomInput" min="1" max="5000" placeholder="ml" style="width:70px; padding:2px 6px;" onkeypress="if(event.key==='Enter') addWaterCustom('${key}')">
          <button class="btn-secondary" style="padding:2px 8px; font-size:0.75rem;" onclick="addWaterCustom('${key}')">Añadir</button>
          <button class="btn-secondary" style="padding:2px 8px; font-size:0.75rem;" title="Deshacer el último" onclick="undoWater('${key}')">↩️</button>
          <button class="btn-danger" style="padding:2px 8px; font-size:0.75rem;" title="Vaciar el agua del día" onclick="clearWaterDay('${key}')">✕</button>
        </div>
      </div>
      <div style="height:8px; border-radius:4px; background:rgba(59,130,246,0.15); margin-top:6px; overflow:hidden;">
        <div style="height:100%; width:${pct}%; background:${total >= goal ? 'var(--success)' : '#3b82f6'};"></div>
      </div>
      ${entries ? `<div style="font-size:0.75rem; color:var(--subtext); margin-top:4px;">${entries}</div>` : ''}
      <div class="hide-on-readonly" style="margin-top:6px; font-size:0.75rem; color:var(--subtext); display:flex; gap:6px; align-items:center; flex-wrap:wrap;">
        Meta diaria (ml): <input type="number" id="waterGoalInput" min="500" max="10000" step="50" value="${goal}" style="width:80px; padding:2px 6px;">
        <button class="btn-secondary" style="padding:2px 8px; font-size:0.75rem;" onclick="saveWaterGoal()">Guardar</button>
      </div>
    </div>`;
  }

  function addWater(key, ml) {
    ml = Math.round(Number(ml));
    if (!(ml > 0 && ml <= 5000)) { alert('Cantidad no válida (1 a 5000 ml).'); return; }
    if (!Array.isArray(water[key])) water[key] = [];
    water[key].push({ id: Date.now() + Math.random(), ml });
    markUnsaved();
    renderFood();
  }

  function addWaterCustom(key) {
    addWater(key, document.getElementById('waterCustomInput').value);
  }

  function undoWater(key) {
    if (!Array.isArray(water[key]) || water[key].length === 0) return;
    water[key].pop();
    if (water[key].length === 0) delete water[key];
    markUnsaved();
    renderFood();
  }

  function clearWaterDay(key) {
    const list = water[key];
    if (!Array.isArray(list) || list.length === 0) return;
    if (!confirm('¿Vaciar el agua de este día? Podrás recuperarla desde la Papelera.')) return;
    moveToTrash('agua', `Agua ${key} (${waterFmt(waterTotal(key))})`, list, { dateKey: key });
    delete water[key];
    markUnsaved();
    renderFood();
  }

  function saveWaterGoal() {
    const v = Number(document.getElementById('waterGoalInput').value);
    if (!(v >= 500 && v <= 10000)) { alert('La meta debe estar entre 500 y 10000 ml.'); return; }
    waterSettingsSafe().goal = Math.round(v);
    markUnsaved();
    renderFood();
  }
