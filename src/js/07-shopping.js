  /* Módulo de Compras: Lista Rápida, Wishlist y Seguimiento de Pedidos */
  function goToShopping() {
    hideAllViewports();
    document.getElementById('homeScreen').style.display = 'none';
    document.getElementById('backHomeBar').style.display = 'flex';
    document.getElementById('shoppingViewport').style.display = 'block';
    renderShoppingAisleSelect();
    renderShoppingList();
    renderWishlistGrid();
    renderPackagesList();
  }

  function switchShoppingTab(tab) {
    activeShoppingTab = tab;
    document.querySelectorAll('.shopping-tabs .shopping-tab-btn').forEach(btn => btn.classList.remove('active'));
    event.target.classList.add('active');
    document.getElementById('shoppingTabLista').classList.toggle('hidden', tab !== 'lista');
    document.getElementById('shoppingTabWishlist').classList.toggle('hidden', tab !== 'wishlist');
    document.getElementById('shoppingTabPedidos').classList.toggle('hidden', tab !== 'pedidos');
  }

  // --- Lista de la Compra ---
  const weeklyShoppingTemplate = [
    'Leche', 'Pan', 'Huevos', 'Agua', 'Aceite de oliva', 'Arroz', 'Pasta', 'Tomates',
    'Cebollas', 'Papel higiénico', 'Detergente', 'Fruta variada', 'Pollo', 'Queso', 'Café'
  ];

  function renderShoppingAisleSelect() {
    const select = document.getElementById('shoppingAisleInput');
    const currentVal = select.value;
    select.innerHTML = shoppingAisles.map(a => `<option value="${a}">${a}</option>`).join('');
    if (shoppingAisles.includes(currentVal)) select.value = currentVal;
  }

  function addShoppingAislePrompt() {
    addCategoryToList('Nombre de la nueva categoría/pasillo (ej. Congelados, Charcutería, Mascotas):', shoppingAisles, (name) => {
      renderShoppingAisleSelect();
      document.getElementById('shoppingAisleInput').value = name;
    });
  }

  function addShoppingItem() {
    const input = document.getElementById('shoppingItemInput');
    const name = input.value.trim();
    if (!name) return;
    const aisle = document.getElementById('shoppingAisleInput').value;
    const price = parseFloat(document.getElementById('shoppingPriceInput').value) || 0;
    shoppingList.push({ id: Date.now(), name, aisle, price, checked: false });
    input.value = '';
    document.getElementById('shoppingPriceInput').value = '';
    markUnsaved();
    renderShoppingList();
  }

  function loadWeeklyShoppingTemplate() {
    weeklyShoppingTemplate.forEach((name, i) => {
      shoppingList.push({ id: Date.now() + i, name, aisle: 'Otros', price: 0, checked: false });
    });
    markUnsaved();
    renderShoppingList();
    showCopyToast('🔁 Compra semanal cargada');
  }

  function toggleShoppingItem(id) {
    const item = shoppingList.find(x => x.id === id);
    if (item) {
      item.checked = !item.checked;
      markUnsaved();
      renderShoppingList();
    }
  }

  function deleteShoppingItem(id) {
    const item = shoppingList.find(x => x.id === id);
    if (item) moveToTrash('compra', item.name || 'Producto', item);
    shoppingList = shoppingList.filter(x => x.id !== id);
    markUnsaved();
    renderShoppingList();
  }

  function renderShoppingList() {
    const container = document.getElementById('shoppingListContainer');
    if (!container) return;

    if (shoppingList.length === 0) {
      container.innerHTML = '<p style="color:var(--subtext); font-size:0.9rem;">Tu lista de la compra está vacía.</p>';
      document.getElementById('shoppingTotalBox').innerHTML = '';
      return;
    }

    const sorted = [...shoppingList].sort((a, b) => (a.checked ? 1 : 0) - (b.checked ? 1 : 0));
    container.innerHTML = sorted.map(item => `
      <div class="shopping-list-item ${item.checked ? 'checked' : ''}">
        <input type="checkbox" ${item.checked ? 'checked' : ''} onchange="toggleShoppingItem(${item.id})" style="width:16px; height:16px; cursor:pointer;">
        <span class="item-name" style="flex:1;">${item.name}</span>
        <span class="shopping-aisle-badge">${item.aisle}</span>
        ${item.price > 0 ? `<span style="font-size:0.8rem; color:var(--subtext);">${item.price.toFixed(2)}€</span>` : ''}
        <button class="btn-danger" onclick="deleteShoppingItem(${item.id})" style="padding:2px 6px; font-size:0.7rem;">✕</button>
      </div>`).join('');

    const total = shoppingList.reduce((sum, i) => sum + (i.price || 0), 0);
    document.getElementById('shoppingTotalBox').innerHTML = `🧾 Total estimado de la cesta: ${total.toFixed(2)}€`;
  }

  function checkoutShoppingList() {
    if (shoppingList.length === 0) { alert('Tu lista de la compra está vacía.'); return; }
    const total = shoppingList.reduce((sum, i) => sum + (i.price || 0), 0);
    const defaultCategory = categories.includes('Comida') ? 'Comida' : categories[0];
    openGenericExpenseModal('Compra de supermercado', defaultCategory, total, () => {
      shoppingList = [];
      markUnsaved();
      renderShoppingList();
    });
  }

  // --- Wishlist ---
  function addWishlistItem() {
    const name = document.getElementById('wishlistNameInput').value.trim();
    if (!name) return;
    const priority = document.getElementById('wishlistPriorityInput').value;
    const link = document.getElementById('wishlistLinkInput').value.trim();
    const photoUrl = document.getElementById('wishlistPhotoInput').value.trim();
    const price = parseFloat(document.getElementById('wishlistPriceInput').value) || 0;

    wishlist.push({ id: Date.now(), name, priority, link, photoUrl, price, addedDate: new Date().toISOString().slice(0, 10) });

    document.getElementById('wishlistNameInput').value = '';
    document.getElementById('wishlistLinkInput').value = '';
    document.getElementById('wishlistPhotoInput').value = '';
    document.getElementById('wishlistPriceInput').value = '';
    markUnsaved();
    renderWishlistGrid();
  }

  function deleteWishlistItem(id) {
    const item = wishlist.find(x => x.id === id);
    if (item) moveToTrash('deseo', item.name || 'Deseo', item);
    wishlist = wishlist.filter(x => x.id !== id);
    markUnsaved();
    renderWishlistGrid();
  }

  // Compra un artículo de la wishlist: registra el gasto (opcional) y lo quita de la lista
  function buyWishlistItem(id) {
    const item = wishlist.find(x => x.id === id);
    if (!item) return;
    const defaultCategory = categories.includes('Ocio') ? 'Ocio' : categories[0];
    openGenericExpenseModal(item.name, defaultCategory, item.price || 0, () => {
      wishlist = wishlist.filter(x => x.id !== id);
      markUnsaved();
      renderWishlistGrid();
    });
  }

  const wishlistPriorityLabels = { imprescindible: '🔥 Imprescindible', deseado: '🟡 Deseado', capricho: '🟢 Capricho secundario' };
  const wishlistPriorityOrder = { imprescindible: 0, deseado: 1, capricho: 2 };

  function renderWishlistGrid() {
    const grid = document.getElementById('wishlistGrid');
    if (!grid) return;

    if (wishlist.length === 0) {
      grid.innerHTML = '<p style="color:var(--subtext); font-size:0.9rem;">Tu wishlist está vacía.</p>';
      return;
    }

    const sorted = [...wishlist].sort((a, b) => wishlistPriorityOrder[a.priority] - wishlistPriorityOrder[b.priority]);

    grid.innerHTML = sorted.map(item => {
      const daysSince = Math.floor((new Date() - new Date(item.addedDate + 'T00:00:00')) / 86400000);
      const cooldownPct = Math.min(100, Math.round((daysSince / 30) * 100));
      const cooldownReady = daysSince >= 30;
      const imgHtml = item.photoUrl ? `<img src="${item.photoUrl}" onerror="this.style.display='none'">` : '';

      return `
        <div class="wishlist-card">
          ${imgHtml}
          <span class="wishlist-priority-badge wishlist-priority-${item.priority}">${wishlistPriorityLabels[item.priority]}</span>
          <h4 style="font-size:1rem;">${item.name}</h4>
          ${item.price > 0 ? `<p style="font-size:0.85rem; color:var(--subtext);">${item.price.toFixed(2)}€</p>` : ''}
          ${item.link ? `<a href="${item.link}" target="_blank" rel="noopener" style="font-size:0.8rem;">🔗 Ver en la tienda</a>` : ''}
          <div>
            <small style="color:var(--subtext);">${cooldownReady ? '🟢 Han pasado 30 días: ¡luz verde para comprar!' : `Enfriamiento: ${daysSince}/30 días`}</small>
            <div class="wishlist-cooldown-bar-bg"><div class="wishlist-cooldown-bar-fill" style="width:${cooldownPct}%;"></div></div>
          </div>
          <div style="display:flex; gap:6px; margin-top:6px;">
            <button class="btn-cyan hide-on-readonly" onclick="buyWishlistItem(${item.id})" style="flex:1; font-size:0.78rem; padding:4px 8px;">🛒 Comprar</button>
            <button class="btn-danger" onclick="deleteWishlistItem(${item.id})" style="font-size:0.78rem; padding:4px 8px;">✕</button>
          </div>
        </div>`;
    }).join('');
  }

  // --- Seguimiento de Pedidos Online ---
  const packageStatusSteps = [
    { key: 'pedido', label: '🟡 Pedido' }, { key: 'enviado', label: '🔵 Enviado' },
    { key: 'reparto', label: '🚚 En reparto' }, { key: 'entregado', label: '🟢 Entregado' }
  ];

  function addPackage() {
    const product = document.getElementById('packageProductInput').value.trim();
    if (!product) return;
    const store = document.getElementById('packageStoreInput').value.trim();
    const trackingId = document.getElementById('packageTrackingInput').value.trim();
    const courierLink = document.getElementById('packageCourierLinkInput').value.trim();
    const price = parseFloat(document.getElementById('packagePriceInput').value) || 0;
    const estimatedDelivery = document.getElementById('packageDeliveryDateInput').value;

    packages.push({ id: Date.now(), product, store, trackingId, courierLink, price, estimatedDelivery, status: 'pedido' });

    document.getElementById('packageProductInput').value = '';
    document.getElementById('packageStoreInput').value = '';
    document.getElementById('packageTrackingInput').value = '';
    document.getElementById('packageCourierLinkInput').value = '';
    document.getElementById('packagePriceInput').value = '';
    document.getElementById('packageDeliveryDateInput').value = '';
    markUnsaved();
    renderPackagesList();
  }

  function deletePackage(id) {
    const item = packages.find(x => x.id === id);
    if (item) moveToTrash('paquete', item.product || 'Pedido', item);
    packages = packages.filter(x => x.id !== id);
    markUnsaved();
    renderPackagesList();
  }

  function setPackageStatus(id, status) {
    const pkg = packages.find(x => x.id === id);
    if (!pkg) return;
    const wasDelivered = pkg.status === 'entregado';
    pkg.status = status;
    markUnsaved();

    if (status === 'entregado' && !wasDelivered && pkg.price > 0) {
      const defaultCategory = categories.includes('Compras') ? 'Compras' : categories[0];
      openGenericExpenseModal(pkg.product, defaultCategory, pkg.price, () => {});
    }
    renderPackagesList();
  }

  function renderPackagesList() {
    const list = document.getElementById('packagesList');
    if (!list) return;

    if (packages.length === 0) {
      list.innerHTML = '<p style="color:var(--subtext); font-size:0.9rem;">No tienes pedidos en seguimiento.</p>';
      return;
    }

    list.innerHTML = packages.map(pkg => {
      const stepsHtml = packageStatusSteps.map(s => {
        const stepIndex = packageStatusSteps.findIndex(x => x.key === s.key);
        const currentIndex = packageStatusSteps.findIndex(x => x.key === pkg.status);
        const isActive = stepIndex <= currentIndex;
        return `<div class="package-status-step ${isActive ? 'active' : ''}" onclick="setPackageStatus(${pkg.id}, '${s.key}')">${s.label}</div>`;
      }).join('');

      return `
        <div class="package-card">
          <div style="display:flex; justify-content:space-between; flex-wrap:wrap; gap:6px;">
            <h4 style="font-size:1rem;">📦 ${pkg.product}</h4>
            <button class="btn-danger" onclick="deletePackage(${pkg.id})" style="font-size:0.72rem; padding:2px 8px;">✕</button>
          </div>
          <p style="font-size:0.8rem; color:var(--subtext);">
            ${pkg.store ? `Tienda: ${pkg.store}` : ''} ${pkg.trackingId ? `· Seguimiento: ${pkg.trackingId}` : ''}
            ${pkg.courierLink ? ` · <a href="${pkg.courierLink}" target="_blank" rel="noopener">Ver mensajería</a>` : ''}
          </p>
          ${pkg.estimatedDelivery ? `<p style="font-size:0.8rem; color:var(--subtext);">📅 Entrega estimada: ${pkg.estimatedDelivery}</p>` : ''}
          <div class="package-status-stepper">${stepsHtml}</div>
        </div>`;
    }).join('');
  }

  // --- Modal genérico de Gasto Rápido (usado por Cumpleaños y Compras) ---
  function openGenericExpenseModal(description, defaultCategory, amount, onConfirmCallback) {
    pendingGenericExpenseCallback = onConfirmCallback || null;
    document.getElementById('genericExpenseDescInput').value = description || '';
    document.getElementById('genericExpenseAmountInput').value = amount > 0 ? amount.toFixed(2) : '';
    const catSelect = document.getElementById('genericExpenseCategoryInput');
    catSelect.innerHTML = categories.map(c => `<option value="${c}" ${c === defaultCategory ? 'selected' : ''}>${c}</option>`).join('');
    document.getElementById('genericExpenseModalBackdrop').style.display = 'flex';
  }

  function closeGenericExpenseModal() {
    document.getElementById('genericExpenseModalBackdrop').style.display = 'none';
    pendingGenericExpenseCallback = null;
  }

  function confirmGenericExpense() {
    const desc = document.getElementById('genericExpenseDescInput').value.trim();
    const category = document.getElementById('genericExpenseCategoryInput').value;
    const amount = parseFloat(document.getElementById('genericExpenseAmountInput').value);
    if (!desc || isNaN(amount) || amount <= 0) return;

    const today = new Date();
    const todayKey = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, '0')}-${String(today.getDate()).padStart(2, '0')}`;
    if (!financeData[todayKey]) financeData[todayKey] = [];
    financeData[todayKey].push({ id: Date.now(), type: 'expense', category, desc, amount, note: 'Añadido rápidamente', tags: '', ticket: '' });

    markUnsaved();
    if (typeof renderMovements === 'function') renderMovements();

    const cb = pendingGenericExpenseCallback;
    closeGenericExpenseModal();
    if (cb) cb();
    showCopyToast('💰 Gasto añadido a Finanzas');
  }

