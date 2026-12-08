  /* Funciones del Gestor de Contactos con Edición */
  let activeContactsViewMode = 'cards';
  let activeContactsAzLetter = '';
  const contactAvatarPalette = ['#ef4444', '#f59e0b', '#10b981', '#3b82f6', '#8b5cf6', '#ec4899', '#06b6d4', '#6366f1'];
  const socialPlatformIcons = { linkedin: '🔗 LinkedIn', telegram: '✈️ Telegram', instagram: '📸 Instagram', tiktok: '🎵 TikTok', otro: '🌐 Otro' };

  // Genera un color determinista a partir del nombre, para que el mismo contacto
  // tenga siempre el mismo color de avatar (sin necesidad de guardarlo aparte)
  function getContactAvatarColor(name) {
    let hash = 0;
    for (let i = 0; i < name.length; i++) hash = name.charCodeAt(i) + ((hash << 5) - hash);
    return contactAvatarPalette[Math.abs(hash) % contactAvatarPalette.length];
  }

  function getContactInitials(name) {
    const parts = name.trim().split(/\s+/);
    if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
    return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
  }

  function renderContactAvatarHTML(c, size = 44) {
    if (c.avatarUrl) {
      return `<img src="${c.avatarUrl}" class="contact-avatar" style="width:${size}px; height:${size}px; min-width:${size}px;" onerror="this.outerHTML='${renderContactAvatarHTML({ ...c, avatarUrl: '' }, size).replace(/'/g, "\\'")}'">`;
    }
    return `<div class="contact-avatar" style="width:${size}px; height:${size}px; min-width:${size}px; background:${getContactAvatarColor(c.name)};">${getContactInitials(c.name)}</div>`;
  }

  function setContactsViewMode(mode) {
    activeContactsViewMode = mode;
    document.getElementById('contactsViewCardsBtn').classList.toggle('active', mode === 'cards');
    document.getElementById('contactsViewTableBtn').classList.toggle('active', mode === 'table');
    document.getElementById('contactsGrid').classList.toggle('hidden', mode !== 'cards');
    document.getElementById('contactsAzBar').classList.toggle('hidden', mode !== 'cards');
    document.getElementById('contactsTableWrap').classList.toggle('hidden', mode !== 'table');
    renderContactsList();
  }

  function openContactModal(id = null) {
    document.getElementById('contactEditId').value = '';
    document.getElementById('contactNameInput').value = '';
    document.getElementById('contactAvatarInput').value = '';
    document.getElementById('contactVipInput').checked = false;
    document.getElementById('modalPhonesContainer').innerHTML = '';
    document.getElementById('modalEmailsContainer').innerHTML = '';
    document.getElementById('modalSocialsContainer').innerHTML = '';
    document.getElementById('contactNoteInput').value = '';
    document.getElementById('contactGroupInput').value = '';
    document.getElementById('contactTagsInput').value = '';
    document.getElementById('contactBirthdayInput').value = '';

    if (id) {
      const c = contacts.find(x => x.id === id);
      if (c) {
        document.getElementById('contactEditId').value = c.id;
        document.getElementById('contactNameInput').value = c.name;
        document.getElementById('contactAvatarInput').value = c.avatarUrl || '';
        document.getElementById('contactVipInput').checked = !!c.isVip;
        const phones = c.phones || (c.phone ? [c.phone] : []);
        const emails = c.emails || (c.email ? [c.email] : []);
        if (phones.length > 0) phones.forEach(p => addPhoneRowInModal(p)); else addPhoneRowInModal();
        if (emails.length > 0) emails.forEach(e => addEmailRowInModal(e)); else addEmailRowInModal();
        (c.socials || []).forEach(s => addSocialRowInModal(s.platform, s.value));
        document.getElementById('contactNoteInput').value = c.note || '';
        document.getElementById('contactGroupInput').value = c.group || '';
        document.getElementById('contactTagsInput').value = (c.tags || []).join(', ');
        document.getElementById('contactBirthdayInput').value = c.birthdayDate || '';
        document.getElementById('contactModalTitle').innerText = 'Editar Contacto';
      }
    } else {
      addPhoneRowInModal();
      addEmailRowInModal();
      document.getElementById('contactModalTitle').innerText = 'Nuevo Contacto';
    }

    document.getElementById('contactModalBackdrop').style.display = 'flex';
  }

  function addPhoneRowInModal(value = '') {
    const container = document.getElementById('modalPhonesContainer');
    const rowDiv = document.createElement('div');
    rowDiv.className = 'phone-input-row';
    rowDiv.style.cssText = 'display: flex; gap: 6px; align-items: center;';
    rowDiv.innerHTML = `
      <input type="text" class="phone-value-input" placeholder="Teléfono" value="${value}" style="flex: 1;">
      <button type="button" onclick="this.parentElement.remove()" class="btn-danger" style="padding: 4px 8px;">✕</button>
    `;
    container.appendChild(rowDiv);
  }

  function addEmailRowInModal(value = '') {
    const container = document.getElementById('modalEmailsContainer');
    const rowDiv = document.createElement('div');
    rowDiv.className = 'email-input-row';
    rowDiv.style.cssText = 'display: flex; gap: 6px; align-items: center;';
    rowDiv.innerHTML = `
      <input type="email" class="email-value-input" placeholder="Correo electrónico" value="${value}" style="flex: 1;">
      <button type="button" onclick="this.parentElement.remove()" class="btn-danger" style="padding: 4px 8px;">✕</button>
    `;
    container.appendChild(rowDiv);
  }

  function addSocialRowInModal(platform = 'linkedin', value = '') {
    const container = document.getElementById('modalSocialsContainer');
    const rowDiv = document.createElement('div');
    rowDiv.className = 'social-input-row';
    rowDiv.style.cssText = 'display: flex; gap: 6px; align-items: center;';
    rowDiv.innerHTML = `
      <select class="social-platform-input" style="flex: 1;">
        <option value="linkedin" ${platform === 'linkedin' ? 'selected' : ''}>🔗 LinkedIn</option>
        <option value="telegram" ${platform === 'telegram' ? 'selected' : ''}>✈️ Telegram</option>
        <option value="instagram" ${platform === 'instagram' ? 'selected' : ''}>📸 Instagram</option>
        <option value="tiktok" ${platform === 'tiktok' ? 'selected' : ''}>🎵 TikTok</option>
        <option value="otro" ${platform === 'otro' ? 'selected' : ''}>🌐 Otro</option>
      </select>
      <input type="text" class="social-value-input" placeholder="Usuario o enlace" value="${value}" style="flex: 2;">
      <button type="button" onclick="this.parentElement.remove()" class="btn-danger" style="padding: 4px 8px;">✕</button>
    `;
    container.appendChild(rowDiv);
  }

  function closeContactModal() {
    document.getElementById('contactModalBackdrop').style.display = 'none';
  }
  function saveContact() {
    const editId = document.getElementById('contactEditId').value;
    const name = document.getElementById('contactNameInput').value.trim();
    const avatarUrl = document.getElementById('contactAvatarInput').value.trim();
    const isVip = document.getElementById('contactVipInput').checked;
    const phones = Array.from(document.querySelectorAll('#modalPhonesContainer .phone-value-input'))
      .map(i => i.value.trim()).filter(Boolean);
    const emails = Array.from(document.querySelectorAll('#modalEmailsContainer .email-value-input'))
      .map(i => i.value.trim()).filter(Boolean);
    const socials = Array.from(document.querySelectorAll('#modalSocialsContainer .social-input-row')).map(row => ({
      platform: row.querySelector('.social-platform-input').value,
      value: row.querySelector('.social-value-input').value.trim()
    })).filter(s => s.value);
    const note = document.getElementById('contactNoteInput').value.trim();
    const group = document.getElementById('contactGroupInput').value;
    const tags = document.getElementById('contactTagsInput').value.split(',').map(t => t.trim()).filter(Boolean);
    const birthdayDate = document.getElementById('contactBirthdayInput').value;
    if (!name) return;

    let contact;
    if (editId) {
      contact = contacts.find(x => x.id == editId);
      if (contact) {
        contact.name = name;
        contact.avatarUrl = avatarUrl;
        contact.isVip = isVip;
        contact.phones = phones;
        contact.emails = emails;
        contact.socials = socials;
        delete contact.phone;
        delete contact.email;
        contact.note = note;
        contact.group = group;
        contact.tags = tags;
      }
    } else {
      contact = { id: Date.now(), name, avatarUrl, isVip, phones, emails, socials, note, group, tags, linkedBirthdayId: null };
      contacts.push(contact);
    }

    if (contact) syncContactBirthday(contact, birthdayDate);

    markUnsaved();
    closeContactModal();
    renderContactsList();
    renderBirthdaysCalendar();
    renderHomeBirthdaysBanner();
  }

  // Mantiene sincronizado el evento de "Cumpleaños" del apartado Cumpleaños con la
  // fecha de nacimiento indicada en la ficha del contacto (crear/actualizar/borrar).
  function syncContactBirthday(contact, birthdayDate) {
    if (birthdayDate) {
      if (contact.linkedBirthdayId) {
        const existing = birthdays.find(b => b.id === contact.linkedBirthdayId);
        if (existing) {
          existing.name = contact.name;
          existing.date = birthdayDate;
        } else {
          const newEvent = { id: Date.now() + 1, name: contact.name, type: 'cumpleanos', date: birthdayDate, note: 'Vinculado al contacto' };
          birthdays.push(newEvent);
          contact.linkedBirthdayId = newEvent.id;
        }
      } else {
        const newEvent = { id: Date.now() + 1, name: contact.name, type: 'cumpleanos', date: birthdayDate, note: 'Vinculado al contacto' };
        birthdays.push(newEvent);
        contact.linkedBirthdayId = newEvent.id;
      }
    } else if (contact.linkedBirthdayId) {
      birthdays = birthdays.filter(b => b.id !== contact.linkedBirthdayId);
      contact.linkedBirthdayId = null;
    }
  }

  function toggleContactVip(id) {
    const c = contacts.find(x => x.id === id);
    if (c) {
      c.isVip = !c.isVip;
      markUnsaved();
      renderContactsList();
      if (currentContactDetailId === id) renderContactDetail();
    }
  }

  function deleteContact(id) {
    const item = contacts.find(c => c.id === id);
    if (item) {
      if (item.linkedBirthdayId) birthdays = birthdays.filter(b => b.id !== item.linkedBirthdayId);
      moveToTrash('contacto', item.name || 'Contacto', item);
    }
    contacts = contacts.filter(c => c.id !== id);
    markUnsaved();
    renderContactsList();
    renderBirthdaysCalendar();
    renderHomeBirthdaysBanner();
  }
  const contactGroupLabels = { familia: '👨‍👩‍👧 Familia', amigos: '🧑‍🤝‍🧑 Amigos', trabajo: '💼 Trabajo', otro: '📌 Otro' };

  function updateContactTagFilterOptions() {
    const select = document.getElementById('contactTagFilter');
    const selected = select.value;
    const allTags = new Set();
    contacts.forEach(c => (c.tags || []).forEach(t => allTags.add(t)));
    select.innerHTML = '<option value="">Todas las etiquetas</option>' +
      Array.from(allTags).sort((a, b) => a.localeCompare(b)).map(t => `<option value="${t}">${t}</option>`).join('');
    select.value = selected;
  }

  function getFilteredSortedContacts() {
    const searchFilter = document.getElementById('searchContactInput').value.toLowerCase().trim();
    const groupFilter = document.getElementById('contactGroupFilter').value;
    const tagFilter = document.getElementById('contactTagFilter').value;

    let filtered = contacts;
    if (searchFilter) {
      filtered = filtered.filter(c => {
        const phones = c.phones || (c.phone ? [c.phone] : []);
        const emails = c.emails || (c.email ? [c.email] : []);
        return c.name.toLowerCase().includes(searchFilter) ||
          phones.some(p => p.toLowerCase().includes(searchFilter)) ||
          emails.some(e => e.toLowerCase().includes(searchFilter));
      });
    }
    if (groupFilter) filtered = filtered.filter(c => c.group === groupFilter);
    if (tagFilter) filtered = filtered.filter(c => (c.tags || []).includes(tagFilter));
    if (activeContactsAzLetter) {
      filtered = filtered.filter(c => c.name.trim()[0].toUpperCase() === activeContactsAzLetter);
    }

    // VIP primero, luego alfabético
    return [...filtered].sort((a, b) => {
      if (!!b.isVip !== !!a.isVip) return (b.isVip ? 1 : 0) - (a.isVip ? 1 : 0);
      return a.name.localeCompare(b.name);
    });
  }

  function renderContactsAzBar() {
    const bar = document.getElementById('contactsAzBar');
    const availableLetters = new Set(contacts.map(c => c.name.trim()[0]?.toUpperCase()).filter(Boolean));
    const alphabet = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ'.split('');
    bar.innerHTML = `<button class="contacts-az-btn ${activeContactsAzLetter === '' ? 'active' : ''}" onclick="setContactsAzLetter('')">Todos</button>` +
      alphabet.map(letter => {
        const has = availableLetters.has(letter);
        return `<button class="contacts-az-btn ${activeContactsAzLetter === letter ? 'active' : ''}" ${has ? '' : 'disabled'} onclick="setContactsAzLetter('${letter}')">${letter}</button>`;
      }).join('');
  }

  function setContactsAzLetter(letter) {
    activeContactsAzLetter = letter;
    renderContactsList();
  }

  function renderContactsList() {
    updateContactTagFilterOptions();
    renderContactsAzBar();
    const filtered = getFilteredSortedContacts();

    if (activeContactsViewMode === 'table') {
      renderContactsTableView(filtered);
    } else {
      renderContactsCardsView(filtered);
    }
  }

  function renderContactsCardsView(filtered) {
    const grid = document.getElementById('contactsGrid');
    grid.innerHTML = '';

    if (filtered.length === 0) {
      grid.innerHTML = '<p style="color: var(--subtext); font-size: 0.9rem;">No hay contactos guardados.</p>';
      return;
    }
    // Tarjeta compacta y de tamaño fijo: solo nombre y teléfono. El resto de datos
    // (correos, redes, cumpleaños, etiquetas, nota...) están en la ficha que se abre al pulsarla.
    filtered.forEach(c => {
      const phones = c.phones || (c.phone ? [c.phone] : []);
      const phoneLabel = phones.length > 0 ? `📞 ${escapeHtml(phones[0])}` : 'Sin teléfono';
      grid.innerHTML += `
        <div class="contact-card contact-card-compact" role="button" tabindex="0" title="Ver ficha completa"
             onclick="openContactDetail(${c.id})" onkeydown="if(event.key === 'Enter') openContactDetail(${c.id})">
          ${renderContactAvatarHTML(c)}
          <div class="contact-card-main">
            <div class="contact-card-name">${escapeHtml(c.name)}${c.isVip ? ' ⭐' : ''}</div>
            <div class="contact-card-phone" style="${phones.length ? '' : 'font-style: italic; opacity: 0.7;'}">${phoneLabel}</div>
          </div>
        </div>`;
    });
  }

  /* Ficha completa del contacto (se abre al pulsar su tarjeta) */
  let currentContactDetailId = null;

  function openContactDetail(id) {
    currentContactDetailId = id;
    renderContactDetail();
    if (currentContactDetailId !== null) document.getElementById('contactDetailModalBackdrop').style.display = 'flex';
  }

  function closeContactDetail() {
    document.getElementById('contactDetailModalBackdrop').style.display = 'none';
    currentContactDetailId = null;
  }

  function renderContactDetail() {
    const c = contacts.find(x => x.id === currentContactDetailId);
    if (!c) { closeContactDetail(); return; }

    const phones = c.phones || (c.phone ? [c.phone] : []);
    const emails = c.emails || (c.email ? [c.email] : []);
    let birthdayInfo = '';
    if (c.birthdayDate || c.linkedBirthdayId) {
      const linkedEvent = c.linkedBirthdayId ? birthdays.find(b => b.id === c.linkedBirthdayId) : null;
      if (linkedEvent) {
        const occ = getNextOccurrence(linkedEvent.date);
        const diffLabel = occ.diffDays === 0 ? '¡Es hoy!' : (occ.diffDays === 1 ? 'Mañana' : `En ${occ.diffDays} días`);
        birthdayInfo = `<p>🎂 Cumple ${occ.age} años · ${diffLabel}</p>`;
      }
    }

    const sections = [
      phones.map(p => `<p>📞 ${escapeHtml(p)}</p>`).join(''),
      emails.map(e => `<p>✉️ ${escapeHtml(e)}</p>`).join(''),
      (c.socials || []).map(s => `<p>${socialPlatformIcons[s.platform] || '🌐'}: ${escapeHtml(s.value)}</p>`).join(''),
      birthdayInfo,
      (c.tags || []).length ? `<div style="margin-top:4px;">${c.tags.map(t => `<span class="contact-tag-badge">${escapeHtml(t)}</span>`).join('')}</div>` : '',
      c.note ? `<p style="font-style: italic;">📌 ${escapeHtml(c.note)}</p>` : ''
    ].filter(Boolean);

    document.getElementById('contactDetailBody').innerHTML = `
      <div class="contact-card-header" style="margin-bottom: 14px;">
        ${renderContactAvatarHTML(c, 56)}
        <div style="flex:1; min-width:0;">
          <h3 style="margin:0; word-break: break-word;">${escapeHtml(c.name)}</h3>
          ${c.group ? `<span class="badge">${contactGroupLabels[c.group] || c.group}</span>` : ''}
        </div>
        <button class="contact-vip-star" onclick="toggleContactVip(${c.id})" title="${c.isVip ? 'Quitar de favoritos' : 'Marcar como favorito'}" style="font-size:1.5rem;">${c.isVip ? '⭐' : '☆'}</button>
      </div>
      <div class="contact-detail-sections">
        ${sections.length ? sections.join('') : '<p style="font-style: italic;">Este contacto no tiene más datos guardados.</p>'}
      </div>`;
  }

  function editContactFromDetail() {
    const id = currentContactDetailId;
    closeContactDetail();
    openContactModal(id);
  }

  function deleteContactFromDetail() {
    const id = currentContactDetailId;
    closeContactDetail();
    deleteContact(id);
  }

  function renderContactsTableView(filtered) {
    const body = document.getElementById('contactsTableBody');
    body.innerHTML = '';

    if (filtered.length === 0) {
      body.innerHTML = '<tr><td colspan="7" style="color: var(--subtext); font-size: 0.9rem;">No hay contactos guardados.</td></tr>';
      return;
    }

    filtered.forEach(c => {
      const phones = c.phones || (c.phone ? [c.phone] : []);
      const emails = c.emails || (c.email ? [c.email] : []);
      const tagsHTML = (c.tags || []).map(t => `<span class="contact-tag-badge">${t}</span>`).join('');
      body.innerHTML += `
        <tr>
          <td>${renderContactAvatarHTML(c, 32)}</td>
          <td>${c.name} ${c.isVip ? '⭐' : ''}</td>
          <td>${phones.join(', ') || '-'}</td>
          <td>${emails.join(', ') || '-'}</td>
          <td>${c.group ? (contactGroupLabels[c.group] || c.group) : '-'}</td>
          <td>${tagsHTML || '-'}</td>
          <td style="white-space:nowrap;">
            <button class="btn-secondary hide-on-readonly" onclick="openContactModal(${c.id})" style="padding: 2px 6px; font-size: 0.7rem;">✏️</button>
            <button class="btn-danger" onclick="deleteContact(${c.id})" style="padding: 2px 6px; font-size: 0.7rem;">✕</button>
          </td>
        </tr>`;
    });
  }

