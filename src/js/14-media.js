  /* Funciones de Reseñas Multimedia */
  let activeMediaViewMode = 'list';
  let mediaRatingChartInstance = null;
  let mediaGenreChartInstance = null;

  const mediaCategoryEpisodeMinutes = {
    animes: 24, series: 45, series_animadas: 22, peliculas: 115, peliculas_animadas: 95, peliculas_anime: 100, libros: 0, manga: 0
  };
  // Categorías "tipo película" (se marcan como vistas, sin temporadas/capítulos que seguir)
  const mediaMovieLikeCategories = ['peliculas', 'peliculas_animadas', 'peliculas_anime'];
  // Las películas no tienen temporadas/capítulos que seguir (se marcan como vistas y punto).
  const mediaSeasonsHiddenCategories = mediaMovieLikeCategories;
  // Libros y manga llevan un único progreso de lectura, no una lista de "temporadas".
  const mediaSingleProgressCategories = ['libros', 'manga'];

  const mediaSeasonsLabelByCategory = {
    animes: 'Temporadas y Capítulos Vistos:', series: 'Temporadas y Capítulos Vistos:',
    series_animadas: 'Temporadas y Capítulos Vistos:',
    libros: 'Progreso de lectura:', manga: 'Progreso de lectura:'
  };
  const mediaSeasonsPlaceholderByCategory = {
    libros: { eps: 'ej. 230/450 páginas' },
    manga: { eps: 'ej. Tomo 3 · Cap. 24' }
  };

  // Muestra, oculta o adapta la caja de temporadas/progreso según la categoría elegida
  function updateMediaSeasonsSection() {
    const category = document.getElementById('mediaCategoryInput').value;
    const box = document.getElementById('mediaSeasonsBox');
    const addBtn = document.getElementById('mediaAddSeasonBtn');

    if (mediaSeasonsHiddenCategories.includes(category)) {
      box.style.display = 'none';
      return;
    }
    box.style.display = 'block';
    document.getElementById('mediaSeasonsLabel').innerText = mediaSeasonsLabelByCategory[category] || 'Temporadas y Capítulos Vistos:';

    const isSingleProgress = mediaSingleProgressCategories.includes(category);
    addBtn.style.display = isSingleProgress ? 'none' : 'inline-block';

    // Libros/Manga solo llevan una fila de progreso: si hay varias (ej. al cambiar de
    // categoría dentro del mismo formulario), nos quedamos solo con la primera.
    if (isSingleProgress) {
      const rows = document.querySelectorAll('#modalSeasonsContainer .season-input-row');
      rows.forEach((row, idx) => { if (idx > 0) row.remove(); });
      if (rows.length === 0) addSeasonRowInModal();
    }
  }

  function setMediaViewMode(mode) {
    activeMediaViewMode = mode;
    document.getElementById('mediaViewListBtn').classList.toggle('active', mode === 'list');
    document.getElementById('mediaViewGridBtn').classList.toggle('active', mode === 'grid');
    document.getElementById('mediaGrid').classList.toggle('hidden', mode !== 'list');
    document.getElementById('mediaPosterGrid').classList.toggle('hidden', mode !== 'grid');
    renderMediaList();
  }

  function toggleMediaStatsPanel() {
    const panel = document.getElementById('mediaStatsPanel');
    const isHidden = panel.classList.contains('hidden');
    panel.classList.toggle('hidden', !isHidden);
    if (isHidden) renderMediaStats();
  }

  // Convierte una nota 1-10 en estrellas visuales de 5 (ej. 8/10 -> ⭐⭐⭐⭐☆)
  function renderStarRating(rating) {
    const fullStars = Math.round(rating / 2);
    return '⭐'.repeat(fullStars) + '☆'.repeat(5 - fullStars);
  }

  // Interpreta un pequeño subconjunto de Markdown (negrita, cursiva, saltos de línea) sin dependencias externas
  function renderMiniMarkdown(text) {
    if (!text) return '';
    let escaped = text.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
    escaped = escaped.replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>');
    escaped = escaped.replace(/\*(.+?)\*/g, '<em>$1</em>');
    return escaped.replace(/\n/g, '<br>');
  }

  // Suma episodios/capítulos vistos a partir de textos tipo "12/12", "5" o "12"
  function parseWatchedUnits(epsStr) {
    if (!epsStr) return 0;
    const match = epsStr.match(/(\d+)/);
    return match ? parseInt(match[1]) : 0;
  }

  function openMediaModal(id = null) {
    document.getElementById('mediaEditId').value = '';
    document.getElementById('modalSeasonsContainer').innerHTML = '';

    if (id) {
      const m = mediaReviews.find(x => x.id === id);
      if (m) {
        document.getElementById('mediaEditId').value = m.id;
        document.getElementById('mediaCategoryInput').value = m.category;
        document.getElementById('mediaTitleInput').value = m.title;
        document.getElementById('mediaPosterInput').value = m.posterUrl || '';
        document.getElementById('mediaReviewInput').value = m.review || '';
        document.getElementById('mediaRatingInput').value = m.rating;
        document.getElementById('mediaStatusInput').value = m.status;
        document.getElementById('mediaYearInput').value = m.year || '';
        document.getElementById('mediaRewatchInput').value = m.rewatchCount || 0;
        document.getElementById('mediaTagsInput').value = (m.tags || []).join(', ');
        document.getElementById('mediaDateStartInput').value = m.dateStart || '';
        document.getElementById('mediaDateEndInput').value = m.dateEnd || '';
        document.getElementById('mediaDateSingleInput').value = m.dateStart || '';
        document.getElementById('mediaSeenInCinemaInput').checked = !!m.seenInCinema;

        if (!mediaSeasonsHiddenCategories.includes(m.category)) {
          if (m.seasons && m.seasons.length > 0) {
            m.seasons.forEach(s => addSeasonRowInModal(s.name, s.eps));
          } else {
            addSeasonRowInModal('Temporada 1', '');
          }
        }

        updateMediaSeasonsSection();
        updateMediaDateFieldsSection();
        document.getElementById('mediaModalTitle').innerText = '✏️ Editar Reseña';
        document.getElementById('mediaModalBackdrop').style.display = 'flex';
        return;
      }
    }

    document.getElementById('mediaTitleInput').value = '';
    document.getElementById('mediaPosterInput').value = '';
    document.getElementById('mediaReviewInput').value = '';
    document.getElementById('mediaRatingInput').value = '10';
    document.getElementById('mediaStatusInput').value = activeMediaStatusTab;
    document.getElementById('mediaCategoryInput').value = activeMediaTypeTab;
    document.getElementById('mediaYearInput').value = '';
    document.getElementById('mediaRewatchInput').value = 0;
    document.getElementById('mediaTagsInput').value = '';
    document.getElementById('mediaDateStartInput').value = '';
    document.getElementById('mediaDateEndInput').value = '';
    document.getElementById('mediaDateSingleInput').value = '';
    document.getElementById('mediaSeenInCinemaInput').checked = false;
    if (!mediaSeasonsHiddenCategories.includes(activeMediaTypeTab)) {
      addSeasonRowInModal('Temporada 1', '');
    }
    updateMediaSeasonsSection();
    updateMediaDateFieldsSection();
    document.getElementById('mediaModalTitle').innerText = 'Nueva Reseña Multimedia';
    document.getElementById('mediaModalBackdrop').style.display = 'flex';
  }

  function closeMediaModal() {
    document.getElementById('mediaModalBackdrop').style.display = 'none';
  }

  // Las películas se ven de seguido, así que solo piden una fecha; el resto de categorías
  // (series, anime, libros, manga) pueden alargarse en el tiempo y llevan inicio/fin.
  function updateMediaDateFieldsSection() {
    const category = document.getElementById('mediaCategoryInput').value;
    const isMovie = mediaMovieLikeCategories.includes(category);
    document.getElementById('mediaDateRangeBox').style.display = isMovie ? 'none' : 'grid';
    document.getElementById('mediaDateSingleBox').style.display = isMovie ? 'block' : 'none';
  }

  function addSeasonRowInModal(seasonName = '', episodesWatched = '') {
    const category = document.getElementById('mediaCategoryInput').value;
    const isSingleProgress = mediaSingleProgressCategories.includes(category);
    const container = document.getElementById('modalSeasonsContainer');

    // Libros/Manga: una única fila de progreso, sin nombre de temporada ni botón de quitar
    if (isSingleProgress) {
      if (container.querySelector('.season-input-row')) return;
      const placeholders = mediaSeasonsPlaceholderByCategory[category] || { eps: 'Progreso' };
      const rowDiv = document.createElement('div');
      rowDiv.className = 'season-input-row';
      rowDiv.innerHTML = `
        <input type="hidden" class="season-name-input" value="Progreso">
        <input type="text" class="season-eps-input" placeholder="${placeholders.eps}" value="${episodesWatched}" style="width: 100%;">
      `;
      container.appendChild(rowDiv);
      return;
    }

    const placeholders = mediaSeasonsPlaceholderByCategory[category] || { name: 'Nombre Temp (ej. T1)', eps: 'Vistos (ej. 12/12 o 5)' };
    const rowDiv = document.createElement('div');
    rowDiv.className = 'season-input-row';
    rowDiv.style.cssText = 'display: flex; gap: 6px; align-items: center; margin-bottom: 4px;';
    rowDiv.innerHTML = `
      <input type="text" class="season-name-input" placeholder="${placeholders.name || 'Nombre Temp (ej. T1)'}" value="${seasonName}" style="flex: 2;">
      <input type="text" class="season-eps-input" placeholder="${placeholders.eps}" value="${episodesWatched}" style="flex: 2;">
      <button type="button" onclick="this.parentElement.remove()" class="btn-danger" style="padding: 4px 8px;">✕</button>
    `;
    container.appendChild(rowDiv);
  }

  function saveMediaReview() {
    const editId = document.getElementById('mediaEditId').value;
    const category = document.getElementById('mediaCategoryInput').value;
    const title = document.getElementById('mediaTitleInput').value.trim();
    const posterUrl = document.getElementById('mediaPosterInput').value.trim();
    let rating = parseInt(document.getElementById('mediaRatingInput').value);
    if (isNaN(rating)) rating = 10;
    if (rating < 1) rating = 1;
    if (rating > 10) rating = 10;

    const status = document.getElementById('mediaStatusInput').value;
    const review = document.getElementById('mediaReviewInput').value.trim();
    let year = parseInt(document.getElementById('mediaYearInput').value);
    if (isNaN(year)) year = null;
    let rewatchCount = parseInt(document.getElementById('mediaRewatchInput').value);
    if (isNaN(rewatchCount) || rewatchCount < 0) rewatchCount = 0;
    const tags = document.getElementById('mediaTagsInput').value.split(',').map(t => t.trim()).filter(Boolean);
    const isMovie = mediaMovieLikeCategories.includes(category);
    const dateStart = isMovie ? document.getElementById('mediaDateSingleInput').value : document.getElementById('mediaDateStartInput').value;
    const dateEnd = isMovie ? '' : document.getElementById('mediaDateEndInput').value;
    const seenInCinema = isMovie ? document.getElementById('mediaSeenInCinemaInput').checked : false;

    const seasons = [];
    if (!mediaSeasonsHiddenCategories.includes(category)) {
      const seasonRows = document.querySelectorAll('#modalSeasonsContainer .season-input-row');
      seasonRows.forEach(row => {
        const sName = row.querySelector('.season-name-input').value.trim();
        const sEps = row.querySelector('.season-eps-input').value.trim();
        if (sName || sEps) {
          seasons.push({ name: sName || 'Temporada', eps: sEps || '-' });
        }
      });
    }

    if (!title) return;

    if (editId) {
      const m = mediaReviews.find(x => x.id == editId);
      if (m) {
        m.category = category;
        m.title = title;
        m.posterUrl = posterUrl;
        m.rating = rating;
        m.status = status;
        m.seasons = seasons;
        m.review = review;
        m.year = year;
        m.rewatchCount = rewatchCount;
        m.tags = tags;
        m.dateStart = dateStart;
        m.dateEnd = dateEnd;
        m.seenInCinema = seenInCinema;
      }
    } else {
      mediaReviews.push({ id: Date.now(), category, title, posterUrl, rating, status, seasons, review, year, rewatchCount, tags, dateStart, dateEnd, seenInCinema });
    }

    markUnsaved();
    closeMediaModal();
    renderMediaList();
  }

  function deleteMediaReview(id) {
    const item = mediaReviews.find(m => m.id === id);
    if (item) moveToTrash('reseña', item.title || 'Reseña', item);
    mediaReviews = mediaReviews.filter(m => m.id !== id);
    markUnsaved();
    renderMediaList();
  }

  function updateSeasonProgressDirect(mediaId, seasonIndex, newValue) {
    const m = mediaReviews.find(x => x.id === mediaId);
    if (m && m.seasons[seasonIndex]) {
      m.seasons[seasonIndex].eps = newValue.trim() || '-';
      markUnsaved();
    }
  }

  function switchMediaTypeTab(categoryKey) {
    activeMediaTypeTab = categoryKey;
    document.querySelectorAll('.media-viewport .media-type-btn').forEach(btn => {
      btn.classList.remove('active');
    });
    event.target.classList.add('active');
    renderMediaList();
  }

  function switchMediaStatusTab(statusKey) {
    activeMediaStatusTab = statusKey;
    document.querySelectorAll('.media-status-tabs .media-status-btn').forEach(btn => {
      btn.classList.remove('active');
    });
    event.target.classList.add('active');
    renderMediaList();
  }

  // Recalcula las opciones del filtro de etiquetas/géneros a partir de todas las reseñas guardadas
  function updateMediaTagFilterOptions() {
    const select = document.getElementById('filterMediaTag');
    const selected = select.value;
    const allTags = new Set();
    mediaReviews.forEach(m => (m.tags || []).forEach(t => allTags.add(t)));
    select.innerHTML = '<option value="">Todos los géneros/etiquetas</option>' +
      Array.from(allTags).sort((a, b) => a.localeCompare(b)).map(t => `<option value="${t}">${t}</option>`).join('');
    select.value = selected;
  }

  function getFilteredSortedMedia() {
    const searchFilter = document.getElementById('searchMediaInput').value.toLowerCase().trim();
    const ratingFilter = document.getElementById('filterMediaRating').value;
    const tagFilter = document.getElementById('filterMediaTag').value;

    let filtered = mediaReviews.filter(m => m.category === activeMediaTypeTab && m.status === activeMediaStatusTab);

    if (searchFilter) {
      filtered = filtered.filter(m => m.title.toLowerCase().includes(searchFilter) || (m.review && m.review.toLowerCase().includes(searchFilter)));
    }
    if (ratingFilter) {
      const rNum = parseInt(ratingFilter);
      if (rNum === 4) {
        filtered = filtered.filter(m => m.rating <= 4);
      } else {
        filtered = filtered.filter(m => m.rating === rNum);
      }
    }
    if (tagFilter) {
      filtered = filtered.filter(m => (m.tags || []).includes(tagFilter));
    }

    const sortMode = document.getElementById('sortMediaSelect') ? document.getElementById('sortMediaSelect').value : 'recent';
    filtered = [...filtered].sort((a, b) => {
      if (sortMode === 'rating_desc') return b.rating - a.rating;
      if (sortMode === 'rating_asc') return a.rating - b.rating;
      if (sortMode === 'alpha') return a.title.localeCompare(b.title);
      if (sortMode === 'year_desc') return (b.year || 0) - (a.year || 0);
      if (sortMode === 'year_asc') return (a.year || 9999) - (b.year || 9999);
      return b.id - a.id; // recent (default)
    });

    return filtered;
  }

  function renderMediaList() {
    updateMediaTagFilterOptions();
    const filtered = getFilteredSortedMedia();

    if (activeMediaViewMode === 'grid') {
      renderMediaPosterGrid(filtered);
    } else {
      renderMediaListView(filtered);
    }

    if (!document.getElementById('mediaStatsPanel').classList.contains('hidden')) {
      renderMediaStats();
    }
  }

  function renderMediaListView(filtered) {
    const grid = document.getElementById('mediaGrid');
    grid.innerHTML = '';

    if (filtered.length === 0) {
      grid.innerHTML = '<p style="color: var(--subtext); font-size: 0.9rem;">No hay reseñas en este apartado con esos filtros.</p>';
      return;
    }

    filtered.forEach(m => {
      let seasonsHTML = '';
      if (m.seasons && m.seasons.length > 0) {
        let rows = '';
        m.seasons.forEach((s, idx) => {
          rows += `
            <div class="season-row">
              <span><strong>${s.name}:</strong></span>
              <input type="text" value="${s.eps}" onchange="updateSeasonProgressDirect(${m.id}, ${idx}, this.value)" style="width: 90px; text-align: right; font-size: 0.8rem; padding: 2px 6px;">
            </div>`;
        });
        seasonsHTML = `<div class="season-tracker-box">${rows}</div>`;
      }

      let statusLabel = '📌 Pendiente';
      let statusBg = 'rgba(100, 116, 139, 0.15)';
      let statusColor = '#64748b';

      if (m.status === 'siguiendo') {
        statusLabel = '⏳ Siguiendo';
        statusBg = 'rgba(6, 182, 212, 0.15)';
        statusColor = '#0891b2';
      } else if (m.status === 'visto') {
        statusLabel = '👁️ Visto';
        statusBg = 'rgba(16, 185, 129, 0.15)';
        statusColor = '#10b981';
      } else if (m.status === 'favoritos') {
        statusLabel = '⭐ Favoritos';
        statusBg = 'rgba(245, 158, 11, 0.15)';
        statusColor = '#d97706';
      }

      const tagsHTML = (m.tags || []).map(t => `<span class="media-tag-badge">${t}</span>`).join('');
      const metaParts = [];
      if (m.year) metaParts.push(`📅 ${m.year}`);
      if (mediaMovieLikeCategories.includes(m.category)) {
        if (m.dateStart) metaParts.push(`Vista el: ${m.dateStart}`);
        if (m.seenInCinema) metaParts.push(`🎦 Vista en el cine`);
      } else {
        if (m.dateStart) metaParts.push(`Inicio: ${m.dateStart}`);
        if (m.dateEnd) metaParts.push(`Fin: ${m.dateEnd}`);
      }
      if (m.rewatchCount) metaParts.push(`🔁 ${m.rewatchCount} re-visión${m.rewatchCount > 1 ? 'es' : ''}`);
      const metaHTML = metaParts.length > 0 ? `<div class="media-meta-row">${metaParts.map(p => `<span>${p}</span>`).join('')}</div>` : '';

      grid.innerHTML += `
        <div class="media-card">
          <div>
            ${m.posterUrl ? `<img src="${m.posterUrl}" class="media-card-poster" onerror="this.style.display='none'">` : ''}
            <div style="display: flex; justify-content: space-between; align-items: flex-start; gap: 6px; margin-bottom: 6px;">
              <h4>${m.title}</h4>
              <span class="status-pill" style="background: ${statusBg}; color: ${statusColor};">${statusLabel}</span>
            </div>
            <div style="display:flex; align-items:center; gap:8px; margin-bottom: 4px;">
              <span class="media-star-rating">${renderStarRating(m.rating)}</span>
              <span style="font-weight: bold; color: var(--accent); font-size: 0.9rem;">${m.rating} / 10</span>
            </div>
            ${metaHTML}
            ${tagsHTML ? `<div style="margin-top:4px;">${tagsHTML}</div>` : ''}
            ${seasonsHTML}
            ${m.review ? `<p style="margin-top: 8px;">${renderMiniMarkdown(m.review)}</p>` : '<p style="font-style: italic; margin-top: 8px;">Sin reseña escrita.</p>'}
          </div>
          <div style="text-align: right; margin-top: 4px; display: flex; gap: 6px; justify-content: flex-end;">
            <button class="btn-secondary hide-on-readonly" onclick="openMediaModal(${m.id})">✏️ Editar</button>
            <button class="btn-danger" onclick="deleteMediaReview(${m.id})">Eliminar</button>
          </div>
        </div>`;
    });
  }

  function renderMediaPosterGrid(filtered) {
    const grid = document.getElementById('mediaPosterGrid');
    grid.innerHTML = '';

    if (filtered.length === 0) {
      grid.innerHTML = '<p style="color: var(--subtext); font-size: 0.9rem;">No hay reseñas en este apartado con esos filtros.</p>';
      return;
    }

    filtered.forEach(m => {
      const posterHTML = m.posterUrl
        ? `<img src="${m.posterUrl}" class="poster-card-img" onerror="this.outerHTML='<div class=&quot;poster-card-noimg&quot;>🎬</div>'">`
        : `<div class="poster-card-noimg">🎬</div>`;

      grid.innerHTML += `
        <div class="poster-card" onclick="openMediaModal(${m.id})">
          ${posterHTML}
          <div class="poster-card-info">
            <h5>${m.title}</h5>
            <div class="poster-card-rating">${renderStarRating(m.rating)} ${m.rating}/10</div>
          </div>
        </div>`;
    });
  }

  // Calcula el tiempo total invertido y otras métricas globales, y dibuja los gráficos de notas y géneros
  function renderMediaStats() {
    const totalWorks = mediaReviews.length;
    document.getElementById('statTotalWorks').innerText = totalWorks;

    let totalMinutes = 0;
    mediaReviews.forEach(m => {
      const minutesPerUnit = mediaCategoryEpisodeMinutes[m.category] || 0;
      if (mediaMovieLikeCategories.includes(m.category)) {
        if (m.status === 'visto' || m.status === 'favoritos') totalMinutes += minutesPerUnit * (1 + (m.rewatchCount || 0));
      } else if (minutesPerUnit > 0 && m.seasons) {
        const watchedUnits = m.seasons.reduce((sum, s) => sum + parseWatchedUnits(s.eps), 0);
        totalMinutes += watchedUnits * minutesPerUnit;
      }
    });
    const totalHours = Math.round(totalMinutes / 60);
    document.getElementById('statTotalHours').innerText = `${totalHours}h`;

    const avgRating = totalWorks > 0 ? (mediaReviews.reduce((sum, m) => sum + m.rating, 0) / totalWorks).toFixed(1) : '0';
    document.getElementById('statAvgRating').innerText = avgRating;

    const totalRewatch = mediaReviews.reduce((sum, m) => sum + (m.rewatchCount || 0), 0);
    document.getElementById('statTotalRewatch').innerText = totalRewatch;

    // Distribución de notas (1-10)
    const ratingCounts = Array.from({ length: 10 }, (_, i) => i + 1).map(r => mediaReviews.filter(m => m.rating === r).length);
    if (mediaRatingChartInstance) mediaRatingChartInstance.destroy();
    const ctxRating = document.getElementById('mediaRatingChart').getContext('2d');
    mediaRatingChartInstance = new Chart(ctxRating, {
      type: 'bar',
      data: {
        labels: ['1', '2', '3', '4', '5', '6', '7', '8', '9', '10'],
        datasets: [{ label: 'Obras', data: ratingCounts, backgroundColor: '#6366f1' }]
      },
      options: { responsive: true, maintainAspectRatio: false, plugins: { legend: { display: false } }, scales: { y: { beginAtZero: true, ticks: { stepSize: 1 } } } }
    });

    // Géneros/etiquetas más usadas (top 8)
    const tagCounts = {};
    mediaReviews.forEach(m => (m.tags || []).forEach(t => { tagCounts[t] = (tagCounts[t] || 0) + 1; }));
    const sortedTags = Object.entries(tagCounts).sort((a, b) => b[1] - a[1]).slice(0, 8);

    if (mediaGenreChartInstance) mediaGenreChartInstance.destroy();
    const ctxGenre = document.getElementById('mediaGenreChart').getContext('2d');
    mediaGenreChartInstance = new Chart(ctxGenre, {
      type: 'doughnut',
      data: {
        labels: sortedTags.length ? sortedTags.map(t => t[0]) : ['Sin etiquetas'],
        datasets: [{
          data: sortedTags.length ? sortedTags.map(t => t[1]) : [1],
          backgroundColor: sortedTags.length ? ['#ef4444', '#f59e0b', '#3b82f6', '#8b5cf6', '#ec4899', '#10b981', '#6366f1', '#64748b'] : ['#e2e8f0']
        }]
      },
      options: { responsive: true, maintainAspectRatio: false, plugins: { legend: { position: 'bottom' } } }
    });
  }

