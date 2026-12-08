  /* Cifrado real: AES-256-GCM con clave derivada por PBKDF2 (Web Crypto API) */
  function bufToBase64(buf) {
    let binary = '';
    const bytes = new Uint8Array(buf);
    for (let i = 0; i < bytes.byteLength; i++) binary += String.fromCharCode(bytes[i]);
    return btoa(binary);
  }
  function base64ToBuf(b64) {
    const binary = atob(b64);
    const bytes = new Uint8Array(binary.length);
    for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i);
    return bytes.buffer;
  }
  const BACKUP_DEFAULT_PBKDF2_ITERATIONS = 150000; // formato AES-GCM-v1 (el que genera esta versión)
  async function deriveAesKey(password, saltBytes, iterations = BACKUP_DEFAULT_PBKDF2_ITERATIONS) {
    const enc = new TextEncoder();
    const keyMaterial = await crypto.subtle.importKey('raw', enc.encode(password), { name: 'PBKDF2' }, false, ['deriveKey']);
    return crypto.subtle.deriveKey(
      { name: 'PBKDF2', salt: saltBytes, iterations: iterations, hash: 'SHA-256' },
      keyMaterial,
      { name: 'AES-GCM', length: 256 },
      false,
      ['encrypt', 'decrypt']
    );
  }
  async function encryptStringAES(plainText, password) {
    const salt = crypto.getRandomValues(new Uint8Array(16));
    const iv = crypto.getRandomValues(new Uint8Array(12));
    const key = await deriveAesKey(password, salt);
    const cipherBuf = await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, key, new TextEncoder().encode(plainText));
    return { salt: bufToBase64(salt), iv: bufToBase64(iv), data: bufToBase64(cipherBuf) };
  }
  async function decryptStringAES(payload, password) {
    // Los backups AES-GCM-v2 declaran sus parámetros en "kdf"; los v1 no llevan ese campo.
    const kdf = payload.kdf || {};
    if ((kdf.name && kdf.name !== 'PBKDF2') || (kdf.hash && kdf.hash !== 'SHA-256')) throw new Error('UNSUPPORTED_KDF');
    const iterations = kdf.iterations !== undefined ? Number(kdf.iterations) : BACKUP_DEFAULT_PBKDF2_ITERATIONS;
    // Tope de seguridad: un archivo manipulado no debe poder dejar el navegador colgado
    if (!Number.isInteger(iterations) || iterations < 1000 || iterations > 5000000) throw new Error('UNSUPPORTED_KDF');

    const salt = new Uint8Array(base64ToBuf(payload.salt));
    const iv = new Uint8Array(base64ToBuf(payload.iv));
    const key = await deriveAesKey(password, salt, iterations);
    const plainBuf = await crypto.subtle.decrypt({ name: 'AES-GCM', iv }, key, base64ToBuf(payload.data));
    return new TextDecoder().decode(plainBuf);
  }

  // Descifrado del formato antiguo (XOR), solo para poder seguir abriendo backups
  // exportados con versiones anteriores del dashboard.
  function legacyXorDecrypt(base64Data, password) {
    const decoded = atob(base64Data);
    let decrypted = "";
    for (let i = 0; i < decoded.length; i++) {
      decrypted += String.fromCharCode(decoded.charCodeAt(i) ^ password.charCodeAt(i % password.length));
    }
    return decrypted;
  }

  async function confirmEncryptedExport() {
    const password = document.getElementById('exportPasswordInput').value.trim();
    if (!password) {
      alert("Introduce una contraseña para cifrar el archivo.");
      return;
    }
    if (password.length < 4) {
      alert("Usa una contraseña de al menos 4 caracteres.");
      return;
    }

    const backupData = {
      finances: financeData,
      templates: templates,
      goals: goals,
      debts: debts,
      notes: notes,
      tasks: tasks,
      taskXpTotal: taskXpTotal,
      contacts: contacts,
      mediaReviews: mediaReviews,
      budgets: budgets,
      birthdays: birthdays,
      shoppingList: shoppingList,
      shoppingAisles: shoppingAisles,
      wishlist: wishlist,
      packages: packages,
      calendarNotes: calendarNotes,
      trashBin: trashBin,
      meals: meals,
      mealTemplates: mealTemplates,
      water: water,
      waterSettings: waterSettings,
      categories: categories,
      version: 44
    };

    const jsonString = JSON.stringify(backupData);
    const payload = await encryptStringAES(jsonString, password);

    const exportObject = {
      encrypted: true,
      algo: 'AES-GCM-v1',
      salt: payload.salt,
      iv: payload.iv,
      data: payload.data
    };

    const dataStr = "data:text/json;charset=utf-8," + encodeURIComponent(JSON.stringify(exportObject, null, 2));
    const downloadAnchor = document.createElement('a');
    downloadAnchor.setAttribute("href", dataStr);
    downloadAnchor.setAttribute("download", `dashboard_cifrado_${new Date().toISOString().split('T')[0]}.json`);
    document.body.appendChild(downloadAnchor);
    downloadAnchor.click();
    downloadAnchor.remove();

    closeEncryptedExportModal();
    markSaved();
    localStorage.setItem('dashboard_last_export', new Date().toISOString());
    renderHomeExportWarning();
    alert("¡Archivo cifrado con AES-256 exportado correctamente!");
  }

  let pendingEncryptedImport = null;

  function importJSONFile(event) {
    const file = event.target.files[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = function(e) {
      try {
        const rawImport = JSON.parse(e.target.result);

        if (rawImport.encrypted) {
          pendingEncryptedImport = rawImport;
          document.getElementById('decryptPasswordInput').value = '';
          document.getElementById('decryptPasswordModalBackdrop').style.display = 'flex';
          return;
        }

        applyImportedData(rawImport);
      } catch (err) {
        alert("Error al procesar el archivo JSON.");
      }
    };
    reader.readAsText(file);
    event.target.value = '';
  }

  function cancelDecryptPassword() {
    pendingEncryptedImport = null;
    document.getElementById('decryptPasswordModalBackdrop').style.display = 'none';
  }

  const AES_BACKUP_ALGOS = ['AES-GCM-v1', 'AES-GCM-v2'];

  function isAesBackup(payload) {
    return !!payload.algo && /^AES-GCM/i.test(payload.algo);
  }

  async function decryptBackupPayload(payload, password) {
    if (isAesBackup(payload)) {
      if (!AES_BACKUP_ALGOS.includes(payload.algo)) throw new Error('UNSUPPORTED_ALGO');
      return decryptStringAES(payload, password);
    }
    // Backups antiguos cifrados con XOR (no llevaban campo "algo")
    return legacyXorDecrypt(payload.data, password);
  }

  async function confirmDecryptPassword() {
    const password = document.getElementById('decryptPasswordInput').value;
    if (!password || !pendingEncryptedImport) return;

    const payload = pendingEncryptedImport;
    const aes = isAesBackup(payload);
    // Si la contraseña se copió con espacios sobrantes, probamos también sin ellos
    const candidates = [password];
    if (password.trim() && password.trim() !== password) candidates.push(password.trim());

    let importedData = null;
    let failure = 'password';
    for (const pw of candidates) {
      try {
        const decryptedJson = await decryptBackupPayload(payload, pw);
        try {
          importedData = JSON.parse(decryptedJson);
          failure = null;
          break;
        } catch (parseErr) {
          // En AES-GCM el descifrado solo "tiene éxito" con la contraseña correcta, así que si
          // no es JSON el problema es el contenido; en XOR significa casi siempre contraseña errónea.
          failure = aes ? 'content' : 'password';
        }
      } catch (err) {
        if (err && (err.message === 'UNSUPPORTED_ALGO' || err.message === 'UNSUPPORTED_KDF')) { failure = err.message; break; }
        failure = 'password';
      }
    }

    if (failure) {
      const messages = {
        password: 'Contraseña incorrecta o archivo dañado.',
        content: 'La contraseña es correcta, pero el contenido descifrado no tiene el formato esperado (¿copia generada por otra versión del dashboard?).',
        UNSUPPORTED_ALGO: `Este archivo usa un formato de cifrado que esta versión no reconoce (${payload.algo}).`,
        UNSUPPORTED_KDF: 'Este archivo usa una derivación de clave que esta versión no admite.'
      };
      alert(messages[failure] || messages.password);
      return;
    }

    document.getElementById('decryptPasswordModalBackdrop').style.display = 'none';
    pendingEncryptedImport = null;
    applyImportedData(importedData);
  }

  // Claves de una copia que esta versión sabe cargar ("recurring" es un nombre antiguo de "templates")
  const KNOWN_BACKUP_KEYS = [
    'finances', 'templates', 'recurring', 'goals', 'debts', 'notes', 'tasks', 'taskXpTotal', 'contacts',
    'mediaReviews', 'budgets', 'birthdays', 'shoppingList', 'shoppingAisles', 'wishlist', 'packages',
    'calendarNotes', 'trashBin', 'meals', 'mealTemplates', 'water', 'waterSettings', 'categories', 'version'
  ];

  function applyImportedData(importedData) {
    if (importedData.finances || importedData.notes || importedData.tasks || importedData.contacts || importedData.mediaReviews) {
      financeData = importedData.finances || {};
      templates = importedData.templates || importedData.recurring || [];
      goals = importedData.goals || [];
      debts = importedData.debts || [];
      notes = importedData.notes || [];
      tasks = importedData.tasks || [];
      taskXpTotal = importedData.taskXpTotal || 0;
      contacts = importedData.contacts || [];
      mediaReviews = importedData.mediaReviews || [];
      budgets = importedData.budgets || {};
      birthdays = importedData.birthdays || [];
      shoppingList = importedData.shoppingList || [];
      shoppingAisles = importedData.shoppingAisles || ['Frutas/Verduras', 'Carnicería/Pescadería', 'Lácteos', 'Limpieza', 'Bebidas', 'Panadería', 'Otros'];
      wishlist = importedData.wishlist || [];
      packages = importedData.packages || [];
      calendarNotes = importedData.calendarNotes || [];
      trashBin = importedData.trashBin || [];
      meals = (importedData.meals && typeof importedData.meals === 'object' && !Array.isArray(importedData.meals)) ? importedData.meals : {};
      mealTemplates = Array.isArray(importedData.mealTemplates) ? importedData.mealTemplates : [];
      water = (importedData.water && typeof importedData.water === 'object' && !Array.isArray(importedData.water)) ? importedData.water : {};
      waterSettings = (importedData.waterSettings && typeof importedData.waterSettings === 'object' && !Array.isArray(importedData.waterSettings)) ? importedData.waterSettings : { goal: 2000 };
      categories = importedData.categories || categories;

      markSaved();
      autoSaveToLocalStorage();
      // Si la copia viene de otra versión (o de apartados ya eliminados, como el Vault), avisamos
      // de qué datos NO se han cargado en vez de perderlos en silencio.
      const ignoredKeys = Object.keys(importedData).filter(k => !KNOWN_BACKUP_KEYS.includes(k));
      alert("¡Datos cargados correctamente!" + (ignoredKeys.length > 0
        ? `\n\nAviso: la copia contiene datos que esta versión no tiene y no se han cargado: ${ignoredKeys.join(', ')}. Siguen dentro del archivo original.`
        : ''));
      renderApp();
      renderNotesList();
      renderTasksList();
      renderContactsList();
      renderMediaList();
      renderBirthdaysCalendar();
      renderHomeBirthdaysBanner();
      renderHomeTodayBirthdayBanner();
      renderShoppingAisleSelect();
      renderShoppingList();
      renderWishlistGrid();
      renderPackagesList();
      renderCalNotesYearGrid();
      renderFood();
      renderTrashList();
      applyRecurringTemplates();
    } else {
      alert("El archivo JSON no contiene una estructura válida.");
    }
  }

  function exportToCSV() {
    const year = currentDate.getFullYear();
    const monthStr = String(currentDate.getMonth() + 1).padStart(2, '0');
    const prefix = `${year}-${monthStr}`;
    let csvContent = "data:text/csv;charset=utf-8,Fecha,Tipo,Categoria,Concepto,Etiquetas,Notas,Importe (€)\n";
    let monthIncome = 0, monthExpense = 0;

    Object.keys(financeData).filter(key => key.startsWith(prefix)).sort().forEach(date => {
      financeData[date].forEach(item => {
        const typeLabel = item.type === 'income' ? 'Ingreso' : 'Gasto';
        const noteText = item.note ? item.note.replace(/"/g, '""') : '';
        const tagsText = item.tags ? item.tags.replace(/"/g, '""') : '';
        csvContent += `"${date}","${typeLabel}","${item.category || 'General'}","${item.desc.replace(/"/g, '""')}","${tagsText}","${noteText}",${item.amount.toFixed(2)}\n`;
        if (item.type === 'income') monthIncome += item.amount; else monthExpense += item.amount;
      });
    });

    csvContent += `\n,TOTAL INGRESOS,,,,,,${monthIncome.toFixed(2)}\n,TOTAL GASTOS,,,,,,${monthExpense.toFixed(2)}\n,BALANCE MES,,,,,,${(monthIncome - monthExpense).toFixed(2)}\n`;
    downloadCSV(csvContent, `finanzas_${prefix}.csv`);
  }

  function exportYearToCSV() {
    const year = currentDate.getFullYear().toString();
    let csvContent = "data:text/csv;charset=utf-8,Fecha,Tipo,Categoria,Concepto,Etiquetas,Notas,Importe (€)\n";
    let yearIncome = 0, yearExpense = 0;

    Object.keys(financeData).filter(key => key.startsWith(year)).sort().forEach(date => {
      financeData[date].forEach(item => {
        const typeLabel = item.type === 'income' ? 'Ingreso' : 'Gasto';
        const noteText = item.note ? item.note.replace(/"/g, '""') : '';
        const tagsText = item.tags ? item.tags.replace(/"/g, '""') : '';
        csvContent += `"${date}","${typeLabel}","${item.category || 'General'}","${item.desc.replace(/"/g, '""')}","${tagsText}","${noteText}",${item.amount.toFixed(2)}\n`;
        if (item.type === 'income') yearIncome += item.amount; else yearExpense += item.amount;
      });
    });

    csvContent += `\n,TOTAL INGRESOS AÑO,,,,,,${yearIncome.toFixed(2)}\n,TOTAL GASTOS AÑO,,,,,,${yearExpense.toFixed(2)}\n,BALANCE AÑO,,,,,,${(yearIncome - yearExpense).toFixed(2)}\n`;
    downloadCSV(csvContent, `finanzas_anual_${year}.csv`);
  }

  function downloadCSV(csvContent, fileName) {
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement("a");
    link.setAttribute("href", encodedUri);
    link.setAttribute("download", fileName);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  }
