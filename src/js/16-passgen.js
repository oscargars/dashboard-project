  /* Funciones del Generador de Contraseñas */
  let currentPassMode = 'random';

  const passWordList = [
    "arbol", "barco", "cielo", "danza", "estrella", "fuego", "gato", "hielo",
    "isla", "jardin", "luna", "mar", "nube", "orca", "puente", "queso", "rio",
    "sol", "torre", "valle", "viento", "zapato", "camino", "playa", "selva",
    "monte", "roca", "lluvia", "sombra", "trueno", "vuelo", "cascada", "brisa",
    "bosque", "planeta", "cometa", "cristal", "espejo", "origen",
    "diamante", "volcan", "galaxia", "universo", "tesoro", "eco", "faro"
  ];

  function setPassMode(mode) {
    currentPassMode = mode;
    document.getElementById('btnModeRandom').classList.toggle('active', mode === 'random');
    document.getElementById('btnModeMemorable').classList.toggle('active', mode === 'memorable');
    document.getElementById('optionsRandom').classList.toggle('hidden', mode !== 'random');
    document.getElementById('optionsMemorable').classList.toggle('hidden', mode !== 'memorable');
    generatePassword();
  }

  function generatePassword() {
    if (currentPassMode === 'random') {
      generateRandomPassword();
    } else {
      generateMemorablePassword();
    }
  }

  function generateRandomPassword() {
    const length = parseInt(document.getElementById('passLengthInput').value);
    const hasUpper = document.getElementById('passUpper').checked;
    const hasLower = document.getElementById('passLower').checked;
    const hasNumbers = document.getElementById('passNumbers').checked;
    const hasSymbols = document.getElementById('passSymbols').checked;
    const excludeSimilar = document.getElementById('passExcludeSimilar').checked;

    let upperChars = "ABCDEFGHIJKLMNOPQRSTUVWXYZ";
    let lowerChars = "abcdefghijklmnopqrstuvwxyz";
    let numberChars = "0123456789";
    let symbolChars = "!@#$%^&*()_+-=[]{}|;:,.<>?";

    if (excludeSimilar) {
      upperChars = upperChars.replace(/[IO]/g, "");
      lowerChars = lowerChars.replace(/[il]/g, "");
      numberChars = numberChars.replace(/[01]/g, "");
    }

    let validChars = "";
    let selectedTypes = 0;
    if (hasUpper) { validChars += upperChars; selectedTypes++; }
    if (hasLower) { validChars += lowerChars; selectedTypes++; }
    if (hasNumbers) { validChars += numberChars; selectedTypes++; }
    if (hasSymbols) { validChars += symbolChars; selectedTypes++; }

    if (validChars === "") {
      document.getElementById('generatedPassword').value = "Selecciona al menos una opción";
      updatePassStrengthMeter(0, 0);
      return;
    }

    // Usa el generador criptográfico del navegador en vez de Math.random()
    // para que la contraseña generada sea realmente impredecible.
    let password = "";
    const randomValues = new Uint32Array(length);
    crypto.getRandomValues(randomValues);
    for (let i = 0; i < length; i++) {
      password += validChars[randomValues[i] % validChars.length];
    }

    document.getElementById('generatedPassword').value = password;
    updatePassStrengthMeter(length, selectedTypes);
  }

  function generateMemorablePassword() {
    const count = parseInt(document.getElementById('wordCountInput').value);
    const separator = document.getElementById('wordSeparator').value;
    const capitalize = document.getElementById('wordCapitalize').checked;
    const includeNumber = document.getElementById('wordIncludeNumber').checked;

    let chosenWords = [];
    const randomValues = new Uint32Array(count);
    crypto.getRandomValues(randomValues);

    for (let i = 0; i < count; i++) {
      let word = passWordList[randomValues[i] % passWordList.length];
      if (capitalize) {
        word = word.charAt(0).toUpperCase() + word.slice(1);
      }
      chosenWords.push(word);
    }

    if (includeNumber) {
      const numRand = new Uint32Array(1);
      crypto.getRandomValues(numRand);
      const randomNum = (numRand[0] % 90) + 10;
      const insertIdx = Math.floor(count / 2);
      chosenWords.splice(insertIdx, 0, randomNum.toString());
    }

    const password = chosenWords.join(separator);
    document.getElementById('generatedPassword').value = password;

    let score = count >= 4 ? 4 : (count === 3 ? 3 : 2);
    if (includeNumber) score += 1;
    renderPassStrengthBar(score);
  }

  function updatePassStrengthMeter(length, selectedTypes) {
    if (length === 0 || selectedTypes === 0) {
      renderPassStrengthBar(0);
      return;
    }

    let score = 0;
    if (length >= 8) score += 1;
    if (length >= 12) score += 1;
    if (length >= 16) score += 1;
    if (selectedTypes >= 3) score += 1;
    if (selectedTypes === 4) score += 1;

    renderPassStrengthBar(score);
  }

  function renderPassStrengthBar(score) {
    const bar = document.getElementById('passStrengthBar');
    const text = document.getElementById('passStrengthText');
    if (!bar || !text) return;

    if (score <= 1) {
      bar.style.width = "25%";
      bar.style.backgroundColor = "#ef4444";
      text.innerText = "Débil";
      text.style.color = "#ef4444";
    } else if (score === 2 || score === 3) {
      bar.style.width = "50%";
      bar.style.backgroundColor = "#f59e0b";
      text.innerText = "Media";
      text.style.color = "#f59e0b";
    } else if (score === 4) {
      bar.style.width = "75%";
      bar.style.backgroundColor = "#10b981";
      text.innerText = "Fuerte";
      text.style.color = "#10b981";
    } else {
      bar.style.width = "100%";
      bar.style.backgroundColor = "#06b6d4";
      text.innerText = "Muy Fuerte";
      text.style.color = "#06b6d4";
    }
  }

  function showPassQRCode() {
    const pass = document.getElementById('generatedPassword').value;
    if (!pass || pass.includes("Selecciona")) return;

    const qrContainer = document.getElementById('passQrcode');
    qrContainer.innerHTML = '';

    new QRCode(qrContainer, {
      text: pass,
      width: 180,
      height: 180,
      colorDark: "#000000",
      colorLight: "#ffffff",
      correctLevel: QRCode.CorrectLevel.H
    });

    document.getElementById('passQrModalBackdrop').style.display = 'flex';
  }

  function closePassQRModal() {
    document.getElementById('passQrModalBackdrop').style.display = 'none';
  }

  function copyGeneratedPassword() {
    const passField = document.getElementById('generatedPassword');
    if (!passField.value || passField.value.includes("Selecciona")) return;
    copyToClipboard(passField.value);
  }

  function openEncryptedExportModal() {
    document.getElementById('exportPasswordInput').value = '';
    document.getElementById('encryptedExportModalBackdrop').style.display = 'flex';
  }
  function closeEncryptedExportModal() {
    document.getElementById('encryptedExportModalBackdrop').style.display = 'none';
  }

