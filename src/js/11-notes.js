  /* Funciones del Bloc de Notas Enriquecido (Markdown, checklists, protección, etc.) */
  let selectedNoteColor = '';
  let selectedTaskColor = '';
  let temporaryNoteAttachmentBase64 = '';
  let activeNotesViewMode = 'grid';
  let noteEditTab = 'edit';
  let unlockedNoteIds = new Set(); // solo en memoria durante la sesión
  let activeNoteHashtagFilter = '';

  function buildColorSwatchPicker(containerId, selectedColor, onSelectFnName) {
    const container = document.getElementById(containerId);
    container.innerHTML = tagColorPalette.map(c => `
      <div class="color-swatch ${c === selectedColor ? 'selected' : ''}" style="background: ${c};" onclick="${onSelectFnName}('${c}')"></div>
    `).join('') + `<div class="color-swatch ${!selectedColor ? 'selected' : ''}" style="background: var(--border); display:flex; align-items:center; justify-content:center; font-size:0.6rem;" onclick="${onSelectFnName}('')">✕</div>`;
  }

  function selectNoteColor(color) {
    selectedNoteColor = color;
    buildColorSwatchPicker('noteColorPicker', selectedNoteColor, 'selectNoteColor');
  }

  function selectTaskColor(color) {
    selectedTaskColor = color;
    buildColorSwatchPicker('taskColorPicker', selectedTaskColor, 'selectTaskColor');
  }

  function escapeHtml(str) {
    return String(str).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  }
  function escapeRegex(str) {
    return str.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  }

  // Patrón genérico de "+ Añadir Categoría" reutilizado por Videojuegos (consolas),
  // Libros (géneros) y Compras (pasillos): pide un nombre, lo añade a la lista indicada
  // si no existe ya, y deja que cada módulo actualice su propia UI vía el callback.
  function addCategoryToList(promptText, categoryArray, onAdded) {
    const name = prompt(promptText);
    if (!name || !name.trim()) return;
    const trimmed = name.trim();
    if (!categoryArray.includes(trimmed)) {
      categoryArray.push(trimmed);
      markUnsaved();
    }
    if (onAdded) onAdded(trimmed);
  }

  // Da formato en línea (negrita, cursiva, código, hashtags) y resalta coincidencias de búsqueda,
  // todo antes de escapar HTML para que no se rompa ni se pueda inyectar código
  function applyInlineMarkdown(text, searchQuery) {
    let working = text;
    if (searchQuery) {
      const regex = new RegExp('(' + escapeRegex(searchQuery) + ')', 'gi');
      working = working.replace(regex, '§§M§§$1§§/M§§');
    }
    let escaped = escapeHtml(working);
    escaped = escaped.replace(/§§M§§/g, '<mark>').replace(/§§\/M§§/g, '</mark>');
    escaped = escaped.replace(/`([^`]+)`/g, '<code>$1</code>');
    escaped = escaped.replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>');
    escaped = escaped.replace(/\*(.+?)\*/g, '<em>$1</em>');
    escaped = escaped.replace(/#(\w[\w-]*)/g, (m, tag) => `<span class="note-hashtag-badge" onclick="filterNotesByHashtag('${tag}')">#${tag}</span>`);
    return escaped;
  }

  // Convierte el Markdown ligero de una nota (títulos, checklists, código, citas, listas) a HTML
  function renderNoteMarkdown(content, noteId, searchQuery) {
    if (!content) return '';
    const lines = content.split('\n');
    let html = '';
    let inCodeBlock = false;
    let codeBuffer = [];

    lines.forEach((rawLine, idx) => {
      if (rawLine.trim().startsWith('```')) {
        if (!inCodeBlock) { inCodeBlock = true; codeBuffer = []; }
        else { inCodeBlock = false; html += `<div class="note-code-block">${escapeHtml(codeBuffer.join('\n'))}</div>`; }
        return;
      }
      if (inCodeBlock) { codeBuffer.push(rawLine); return; }

      const checklistMatch = rawLine.match(/^\s*-\s\[( |x|X)\]\s(.*)$/);
      if (checklistMatch) {
        const checked = checklistMatch[1].toLowerCase() === 'x';
        html += `<div class="note-checklist-item ${checked ? 'done' : ''}"><input type="checkbox" ${checked ? 'checked' : ''} onchange="toggleNoteChecklistLine(${noteId}, ${idx})" onclick="event.stopPropagation()"><span>${applyInlineMarkdown(checklistMatch[2], searchQuery)}</span></div>`;
        return;
      }
      const quoteMatch = rawLine.match(/^>\s?(.*)$/);
      if (quoteMatch) {
        html += `<div class="note-blockquote">${applyInlineMarkdown(quoteMatch[1], searchQuery)}</div>`;
        return;
      }
      const headerMatch = rawLine.match(/^(#{1,3})\s(.*)$/);
      if (headerMatch) {
        const level = headerMatch[1].length + 3;
        html += `<h${level} style="margin: 6px 0;">${applyInlineMarkdown(headerMatch[2], searchQuery)}</h${level}>`;
        return;
      }
      const bulletMatch = rawLine.match(/^\s*-\s(.*)$/);
      if (bulletMatch) {
        html += `<div style="margin-left: 12px;">• ${applyInlineMarkdown(bulletMatch[1], searchQuery)}</div>`;
        return;
      }
      if (rawLine.trim() === '') { html += '<br>'; return; }
      html += `<div>${applyInlineMarkdown(rawLine, searchQuery)}</div>`;
    });

    if (inCodeBlock && codeBuffer.length > 0) html += `<div class="note-code-block">${escapeHtml(codeBuffer.join('\n'))}</div>`;
    return html;
  }

  function getNoteHashtags(content) {
    if (!content) return [];
    const matches = content.match(/#(\w[\w-]*)/g) || [];
    return Array.from(new Set(matches.map(h => h.slice(1))));
  }

  function setNotesViewMode(mode) {
    activeNotesViewMode = mode;
    document.getElementById('notesViewGridBtn').classList.toggle('active', mode === 'grid');
    document.getElementById('notesViewListBtn').classList.toggle('active', mode === 'list');
    document.getElementById('notesGrid').classList.toggle('list-mode', mode === 'list');
    renderNotesList();
  }

  function setNoteEditTab(tab) {
    noteEditTab = tab;
    document.getElementById('noteTabEditBtn').classList.toggle('active', tab === 'edit');
    document.getElementById('noteTabPreviewBtn').classList.toggle('active', tab === 'preview');
    document.getElementById('noteContentInput').classList.toggle('hidden', tab !== 'edit');
    document.getElementById('noteModalPreview').classList.toggle('hidden', tab !== 'preview');
    if (tab === 'preview') renderNoteModalPreview();
  }

  function renderNoteModalPreview() {
    const content = document.getElementById('noteContentInput').value;
    document.getElementById('noteModalPreview').innerHTML = renderNoteMarkdown(content, 'preview') || '<p style="color:var(--subtext);">Nada que previsualizar todavía.</p>';
  }

  function openNoteModal(id = null) {
    document.getElementById('noteEditId').value = '';
    document.getElementById('noteTitleInput').value = '';
    document.getElementById('noteContentInput').value = '';
    document.getElementById('noteProtectedInput').checked = false;
    document.getElementById('notePinInput').value = '';
    document.getElementById('notePinInputRow').classList.add('hidden');
    setNoteEditTab('edit');

    const catSelect = document.getElementById('noteCategoryInput');
    catSelect.innerHTML = '<option value="">Sin categoría</option>' + categories.map(c => `<option value="${c}">${c}</option>`).join('');

    const contactSelect = document.getElementById('noteLinkedContactInput');
    contactSelect.innerHTML = '<option value="">Sin vincular a ningún contacto</option>' + contacts.map(c => `<option value="${c.id}">${c.name}</option>`).join('');

    selectedNoteColor = '';
    temporaryNoteAttachmentBase64 = '';
    const attachLabel = document.getElementById('noteAttachmentLabel');
    attachLabel.innerText = '📎 Adjuntar imagen (opcional)';
    attachLabel.style.borderColor = '';
    attachLabel.style.color = '';

    if (id) {
      const n = notes.find(x => x.id === id);
      if (n) {
        document.getElementById('noteEditId').value = n.id;
        document.getElementById('noteTitleInput').value = n.title;
        document.getElementById('noteContentInput').value = n.content;
        catSelect.value = n.category || '';
        contactSelect.value = n.linkedContactId || '';
        selectedNoteColor = n.color || '';
        temporaryNoteAttachmentBase64 = n.attachment || '';
        if (n.attachment) {
          attachLabel.innerText = '✅ Imagen adjuntada';
          attachLabel.style.borderColor = 'var(--success)';
          attachLabel.style.color = 'var(--success)';
        }
        document.getElementById('noteProtectedInput').checked = !!n.isProtected;
        document.getElementById('notePinInputRow').classList.toggle('hidden', !n.isProtected);
        document.getElementById('notePinInput').value = n.notePin || '';
        document.getElementById('noteModalTitleH').innerText = 'Editar Nota';
      }
    } else {
      catSelect.value = '';
      contactSelect.value = '';
      document.getElementById('noteModalTitleH').innerText = 'Nueva Nota';
    }

    buildColorSwatchPicker('noteColorPicker', selectedNoteColor, 'selectNoteColor');
    document.getElementById('noteModalBackdrop').style.display = 'flex';
  }
  function closeNoteModal() {
    document.getElementById('noteModalBackdrop').style.display = 'none';
  }
  function handleNoteAttachmentUpload(event) {
    const file = event.target.files[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = function (e) {
      temporaryNoteAttachmentBase64 = e.target.result;
      const label = document.getElementById('noteAttachmentLabel');
      label.innerText = '✅ Imagen adjuntada';
      label.style.borderColor = 'var(--success)';
      label.style.color = 'var(--success)';
    };
    reader.readAsDataURL(file);
  }
  function saveNote() {
    const editId = document.getElementById('noteEditId').value;
    const title = document.getElementById('noteTitleInput').value.trim();
    const content = document.getElementById('noteContentInput').value.trim();
    const category = document.getElementById('noteCategoryInput').value;
    const linkedContactId = document.getElementById('noteLinkedContactInput').value;
    const isProtected = document.getElementById('noteProtectedInput').checked;
    const notePin = document.getElementById('notePinInput').value.trim();
    if (!title && !content) return;
    if (isProtected && !notePin) { alert('Introduce un PIN para proteger la nota.'); return; }

    if (editId) {
      const n = notes.find(x => x.id == editId);
      if (n) {
        n.title = title || 'Sin título';
        n.content = content;
        n.category = category;
        n.color = selectedNoteColor;
        n.attachment = temporaryNoteAttachmentBase64;
        n.linkedContactId = linkedContactId || null;
        n.isProtected = isProtected;
        n.notePin = isProtected ? notePin : '';
        if (!isProtected) unlockedNoteIds.delete(n.id);
      }
    } else {
      notes.push({
        id: Date.now(), title: title || 'Sin título', content, category, color: selectedNoteColor,
        attachment: temporaryNoteAttachmentBase64, linkedContactId: linkedContactId || null,
        isProtected, notePin: isProtected ? notePin : ''
      });
    }

    temporaryNoteAttachmentBase64 = '';
    markUnsaved();
    closeNoteModal();
    renderNotesList();
  }
  function deleteNote(id) {
    const item = notes.find(n => n.id === id);
    if (item) moveToTrash('nota', item.title || 'Nota', item);
    notes = notes.filter(n => n.id !== id);
    unlockedNoteIds.delete(id);
    markUnsaved();
    renderNotesList();
  }
  function togglePinNote(id) {
    const n = notes.find(x => x.id === id);
    if (n) {
      n.pinned = !n.pinned;
      markUnsaved();
      renderNotesList();
    }
  }

  // Alterna una casilla de una checklist directamente sobre el texto Markdown guardado, sin abrir el editor
  function toggleNoteChecklistLine(noteId, lineIndex) {
    const n = notes.find(x => x.id === noteId);
    if (!n) return;
    const lines = n.content.split('\n');
    const line = lines[lineIndex];
    if (!line) return;
    if (/\[ \]/.test(line)) lines[lineIndex] = line.replace('[ ]', '[x]');
    else if (/\[x\]/i.test(line)) lines[lineIndex] = line.replace(/\[x\]/i, '[ ]');
    n.content = lines.join('\n');
    markUnsaved();
    renderNotesList();
  }

  function unlockProtectedNote(id) {
    const n = notes.find(x => x.id === id);
    if (!n) return;
    const attempt = prompt('Introduce el PIN de esta nota:');
    if (attempt === null) return;
    if (attempt === n.notePin) {
      unlockedNoteIds.add(id);
      renderNotesList();
    } else {
      alert('PIN incorrecto.');
    }
  }

  function copyNoteContent(id) {
    const n = notes.find(x => x.id === id);
    if (!n) return;
    copyToClipboard(`${n.title}\n\n${n.content}`, 'Nota');
  }

  function downloadTextFile(filename, content, mimeType) {
    const blob = new Blob([content], { type: mimeType + ';charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
  }

  function exportNote(id, format) {
    const n = notes.find(x => x.id === id);
    if (!n) return;
    const safeName = (n.title || 'nota').replace(/[^\w\-]+/g, '_').slice(0, 40);

    if (format === 'pdf') {
      const printWindow = window.open('', '_blank');
      printWindow.document.write(`
        <html><head><title>${escapeHtml(n.title)}</title>
        <style>body{font-family: sans-serif; padding: 30px; white-space: pre-wrap;} h1{font-size:1.4rem;}</style>
        </head><body><h1>${escapeHtml(n.title)}</h1><div>${renderNoteMarkdown(n.content)}</div></body></html>
      `);
      printWindow.document.close();
      printWindow.focus();
      setTimeout(() => printWindow.print(), 300);
      return;
    }

    const mime = format === 'md' ? 'text/markdown' : 'text/plain';
    const fileContent = format === 'md' ? `# ${n.title}\n\n${n.content}` : `${n.title}\n\n${n.content}`;
    downloadTextFile(`${safeName}.${format}`, fileContent, mime);
  }

  function convertNoteToTask(id) {
    const n = notes.find(x => x.id === id);
    if (!n) return;
    const dueDate = prompt('Fecha límite para la tarea (AAAA-MM-DD), o déjalo vacío:', '') || '';
    tasks.push({ id: Date.now(), text: n.title, completed: false, priority: 'medio', dueDate, contactId: n.linkedContactId || null, color: n.color || '', repeat: '' });
    markUnsaved();
    showCopyToast('✅ Tarea creada a partir de la nota');
    renderTasksList();
  }

  function filterNotesByHashtag(tag) {
    activeNoteHashtagFilter = activeNoteHashtagFilter === tag ? '' : tag;
    renderNotesList();
  }

  function renderNotesHashtagBar() {
    const bar = document.getElementById('notesHashtagBar');
    const allTags = new Set();
    notes.forEach(n => {
      if (n.isProtected && !unlockedNoteIds.has(n.id)) return;
      getNoteHashtags(n.content).forEach(t => allTags.add(t));
    });
    if (allTags.size === 0) { bar.innerHTML = ''; return; }
    bar.innerHTML = Array.from(allTags).sort((a, b) => a.localeCompare(b)).map(t =>
      `<span class="note-hashtag-badge" style="${activeNoteHashtagFilter === t ? 'background: var(--primary); color: white;' : ''}" onclick="filterNotesByHashtag('${t}')">#${t}</span>`
    ).join('');
  }

  function renderNotesList() {
    const grid = document.getElementById('notesGrid');

    const catFilterSelect = document.getElementById('noteCategoryFilter');
    const currentCatFilter = catFilterSelect.value;
    const usedCategories = [...new Set(notes.map(n => n.category).filter(Boolean))];
    catFilterSelect.innerHTML = '<option value="">Todas las categorías</option>' + usedCategories.map(c => `<option value="${c}">${c}</option>`).join('');
    catFilterSelect.value = currentCatFilter;

    const catFilter = catFilterSelect.value;
    const sortMode = document.getElementById('noteSortSelect').value;
    const searchQuery = document.getElementById('searchNoteInput').value.trim();
    const searchLower = searchQuery.toLowerCase();

    renderNotesHashtagBar();

    let filtered = notes;
    if (catFilter) filtered = filtered.filter(n => n.category === catFilter);
    if (activeNoteHashtagFilter) filtered = filtered.filter(n => getNoteHashtags(n.content).includes(activeNoteHashtagFilter));
    if (searchLower) {
      filtered = filtered.filter(n => n.title.toLowerCase().includes(searchLower) || (n.content || '').toLowerCase().includes(searchLower));
    }

    filtered = [...filtered].sort((a, b) => {
      if (sortMode === 'alpha') return a.title.localeCompare(b.title);
      if (sortMode === 'oldest') return a.id - b.id;
      return b.id - a.id; // recent (default)
    });
    // Las notas fijadas siempre van primero, sea cual sea el orden elegido
    filtered.sort((a, b) => (b.pinned ? 1 : 0) - (a.pinned ? 1 : 0));

    grid.innerHTML = '';
    if (filtered.length === 0) {
      grid.innerHTML = '<p style="color: var(--subtext); font-size: 0.9rem;">No hay notas que coincidan con el filtro.</p>';
      return;
    }
    filtered.forEach(n => {
      const borderStyle = n.color ? `border-left: 4px solid ${n.color};` : (n.pinned ? 'border-left: 4px solid var(--accent);' : '');
      const isLocked = n.isProtected && !unlockedNoteIds.has(n.id);

      let bodyHTML;
      if (isLocked) {
        bodyHTML = `<div class="note-locked-box"><div style="font-size:1.6rem;">🔒</div><p>Nota protegida</p><button class="btn-secondary" onclick="unlockProtectedNote(${n.id})">Desbloquear</button></div>`;
      } else {
        const attachmentHtml = n.attachment ? `<img src="${n.attachment}" class="ticket-preview-thumb" style="width:48px; height:48px; margin-top:6px;" onclick="openImageModal('${n.attachment}')" title="Ver imagen adjunta">` : '';
        const linkedContact = n.linkedContactId ? contacts.find(c => c.id == n.linkedContactId) : null;
        const wordCount = (n.content || '').trim().split(/\s+/).filter(Boolean).length;
        const charCount = (n.content || '').length;
        bodyHTML = `
          <div>${renderNoteMarkdown(n.content, n.id, searchQuery)}</div>
          ${attachmentHtml}
          ${linkedContact ? `<p class="note-linked-contact">👤 Vinculada a: ${linkedContact.name}</p>` : ''}
          <p class="note-footer-meta">${wordCount} palabras · ${charCount} caracteres</p>
        `;
      }

      grid.innerHTML += `
        <div class="note-item" style="${borderStyle}">
          <div>
            <h4>${n.pinned ? '📌 ' : ''}${n.isProtected ? '🔒 ' : ''}${applyInlineMarkdown(n.title, searchQuery)}</h4>
            ${n.category ? `<span class="badge">${n.category}</span>` : ''}
            ${bodyHTML}
          </div>
          <div style="text-align: right; margin-top: 10px; display:flex; flex-wrap:wrap; justify-content:flex-end; gap:6px;">
            ${!isLocked ? `
              <button class="btn-secondary" onclick="copyNoteContent(${n.id})" title="Copiar contenido">📋</button>
              <button class="btn-secondary" onclick="exportNote(${n.id}, 'txt')" title="Exportar .txt">⬇️ TXT</button>
              <button class="btn-secondary" onclick="exportNote(${n.id}, 'md')" title="Exportar .md">⬇️ MD</button>
              <button class="btn-secondary" onclick="exportNote(${n.id}, 'pdf')" title="Exportar/Imprimir PDF">🖨️ PDF</button>
              <button class="btn-secondary hide-on-readonly" onclick="convertNoteToTask(${n.id})" title="Convertir en tarea">✅ Tarea</button>
              <button class="btn-secondary hide-on-readonly" onclick="openNoteModal(${n.id})">✏️ Editar</button>
            ` : ''}
            <button class="btn-secondary hide-on-readonly" onclick="togglePinNote(${n.id})">${n.pinned ? 'Desfijar' : '📌 Fijar'}</button>
            <button class="btn-danger" onclick="deleteNote(${n.id})">Eliminar</button>
          </div>
        </div>`;
    });
  }

