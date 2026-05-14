const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;

if (!SpeechRecognition) {
    alert('Web Speech API no soportado. Usa Chrome, Edge o Safari.');
}

// ELEMENTS
const modeSelector = document.getElementById('modeSelector');
const captionArea = document.getElementById('captionArea');
const modeButtons = document.querySelectorAll('.mode-button');
const micButton = document.getElementById('micButton');
const settingsBtn = document.getElementById('settingsBtn');
const accPanel = document.getElementById('accPanel');
const accClose = document.getElementById('accClose');
const captionViewport = document.querySelector('.caption-viewport');

// TIMER
const timerToggle = document.getElementById('timerToggle');
const timerPanel = document.getElementById('timerPanel');
const timerMenuWrap = document.getElementById('timerMenuWrap');
const timerBigDisplay = document.getElementById('timerBigDisplay');
const timerStatus = document.getElementById('timerStatus');
const timerStartBtn = document.getElementById('timerStartBtn');
const timerPauseBtn = document.getElementById('timerPauseBtn');
const timerResetBtn = document.getElementById('timerResetBtn');
const timerInputH = document.getElementById('timerInputH');
const timerInputM = document.getElementById('timerInputM');
const timerInputS = document.getElementById('timerInputS');
const presetBtns = document.querySelectorAll('.preset-btn');

// ACCESSIBILITY
const fontSizeInput = document.getElementById('fontSizeInput');
const updateSpeedInput = document.getElementById('updateSpeedInput');

// STATE
let isListening = false;
let recognition = new SpeechRecognition();
let currentLang = 'en-US';
let translationDebounceMs = 1800;
let translationTimeout = null;

recognition.continuous = true;
recognition.interimResults = true;

// MODE SWITCHING
modeButtons.forEach(btn => {
    btn.addEventListener('click', () => {
        const mode = btn.dataset.mode;
        modeButtons.forEach(b => b.classList.remove('active'));
        btn.classList.add('active');

        if (mode === 'captions') {
            captionArea.classList.add('show');
            modeSelector.classList.add('hide');
            setTimeout(() => { modeSelector.style.display = 'none'; }, 500);
            startListening();
        } else if (mode === 'landing') {
            stopListening();
            captionArea.classList.remove('show');
            setTimeout(() => {
                modeSelector.style.display = 'flex';
                modeSelector.classList.remove('hide');
            }, 200);
        }
    });
});

// MICROPHONE
function startListening() {
    if (isListening) return;
    isListening = true;
    micButton.classList.add('listening');
    recognition.lang = currentLang;
    recognition.start();
}

function stopListening() {
    if (!isListening) return;
    isListening = false;
    micButton.classList.remove('listening');
    recognition.abort();
}

micButton.addEventListener('click', () => {
    if (isListening) stopListening();
    else startListening();
});

// SPEECH RECOGNITION
recognition.onstart = () => {
    isListening = true;
    micButton.classList.add('listening');
};

recognition.onend = () => {
    isListening = false;
    micButton.classList.remove('listening');
    if (captionArea.classList.contains('show')) {
        setTimeout(() => startListening(), 500);
    }
};

recognition.onerror = (e) => {
    console.error('Error:', e.error);
    if (isListening && captionArea.classList.contains('show')) {
        setTimeout(() => startListening(), 1000);
    }
};

recognition.onresult = (e) => {
    let isFinal = false;
    let transcript = '';
    
    for (let i = e.resultIndex; i < e.results.length; i++) {
        transcript += e.results[i][0].transcript + ' ';
        if (e.results[i].isFinal) isFinal = true;
    }
    
    transcript = transcript.trim();
    if (!transcript) return;

    const isSpanish = detectLanguage(transcript);
    const enCol = captionViewport.querySelector('.caption-col.en .caption-text');
    const esCol = captionViewport.querySelector('.caption-col.es .caption-text');
    
    if (isSpanish) {
        if (esCol) esCol.textContent = transcript;
        if (isFinal) debouncedTranslate(transcript, 'es', 'en');
    } else {
        if (enCol) enCol.textContent = transcript;
        if (isFinal) debouncedTranslate(transcript, 'en', 'es');
    }
};

// LANGUAGE DETECTION
function detectLanguage(text) {
    const spanishWords = ['el', 'la', 'de', 'que', 'y', 'a', 'en', 'es', 'por', 'para', 'una', 'con'];
    const words = text.toLowerCase().split(/\s+/);
    let spanishCount = 0;
    words.forEach(word => {
        if (spanishWords.includes(word)) spanishCount++;
    });
    return spanishCount > words.length * 0.2 ? 'es' : 'en';
}

// TRANSLATION
function debouncedTranslate(text, fromLang, toLang) {
    clearTimeout(translationTimeout);
    translationTimeout = setTimeout(() => {
        translate(text, fromLang, toLang);
    }, translationDebounceMs);
}

async function translate(text, fromLang, toLang) {
    try {
        const url = `https://api.mymemory.translated.net/get?q=${encodeURIComponent(text)}&langpair=${fromLang}|${toLang}`;
        const resp = await fetch(url);
        const data = await resp.json();
        
        if (data.responseData.translatedText) {
            const translated = data.responseData.translatedText;
            const col = toLang === 'es' ? '.caption-col.es' : '.caption-col.en';
            const textEl = captionViewport.querySelector(`${col} .caption-text`);
            if (textEl) textEl.textContent = translated;
        }
    } catch (err) {
        console.error('Translation error:', err);
    }
}

// ACCESSIBILITY PANEL
accClose.addEventListener('click', () => {
    accPanel.classList.remove('open');
});

settingsBtn.addEventListener('click', () => {
    const isOpen = accPanel.classList.contains('open');
    if (isOpen) {
        accPanel.classList.remove('open');
    } else {
        accPanel.classList.add('open');
        timerMenuWrap.classList.remove('show');
    }
});

document.addEventListener('click', e => {
    const isClickInside = accPanel.contains(e.target) || settingsBtn.contains(e.target);
    if (!isClickInside && accPanel.classList.contains('open')) {
        accPanel.classList.remove('open');
    }
});

// FONT SIZE
fontSizeInput.addEventListener('input', (e) => {
    const val = e.target.value;
    const captions = captionViewport.querySelectorAll('.caption-text');
    captions.forEach(cap => {
        cap.style.fontSize = `clamp(${val}px, 2vw, ${parseInt(val) + 10}px)`;
    });
});

// UPDATE SPEED
updateSpeedInput.addEventListener('input', (e) => {
    translationDebounceMs = parseInt(e.target.value);
});

// ═══════════════════════════════════════════════════════════════════════════════════
// TIMER MODULE
// ═══════════════════════════════════════════════════════════════════════════════════

let timerSeconds = 0;
let totalSeconds = 0;
let isRunning = false;
let timerInterval = null;

function formatTime(seconds) {
    const h = Math.floor(seconds / 3600);
    const m = Math.floor((seconds % 3600) / 60);
    const s = seconds % 60;
    return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

function readInputSeconds() {
    const h = parseInt(timerInputH.value) || 0;
    const m = parseInt(timerInputM.value) || 0;
    const s = parseInt(timerInputS.value) || 0;
    return h * 3600 + m * 60 + s;
}

function updateDisplay() {
    if (timerBigDisplay) timerBigDisplay.textContent = formatTime(timerSeconds);
}

// PRESET BUTTONS
presetBtns.forEach(btn => {
    btn.addEventListener('click', () => {
        if (isRunning) return;
        const minutes = parseInt(btn.dataset.minutes);
        presetBtns.forEach(b => b.classList.remove('active'));
        btn.classList.add('active');
        timerInputH.value = '00';
        timerInputM.value = String(minutes).padStart(2, '0');
        timerInputS.value = '00';
        timerSeconds = minutes * 60;
        totalSeconds = timerSeconds;
        updateDisplay();
        if (timerStatus) timerStatus.textContent = `${minutes} min`;
        timerStartBtn.disabled = false;
    });
});

// AUTO ADVANCE
function setupAutoAdvance(inp, nextInp, max) {
    inp.addEventListener('focus', () => { inp.select(); });
    inp.addEventListener('input', () => {
        inp.value = inp.value.replace(/\D/g, '');
        presetBtns.forEach(b => b.classList.remove('active'));
        if (inp.value.length === 2) {
            const val = parseInt(inp.value);
            if (val > max) inp.value = String(max).padStart(2, '0');
            if (nextInp) { nextInp.focus(); nextInp.select(); }
        }
        const total = readInputSeconds();
        timerSeconds = total;
        totalSeconds = total;
        updateDisplay();
        timerStartBtn.disabled = total === 0;
    });
    inp.addEventListener('keydown', e => {
        if (e.key === 'Enter') timerStartBtn.click();
    });
}

setupAutoAdvance(timerInputH, timerInputM, 23);
setupAutoAdvance(timerInputM, timerInputS, 59);
setupAutoAdvance(timerInputS, null, 59);

// TIMER TOGGLE
timerToggle.addEventListener('click', () => {
    const isOpen = timerMenuWrap.classList.contains('show');
    if (isOpen) {
        timerMenuWrap.classList.remove('show');
    } else {
        timerMenuWrap.classList.add('show');
        accPanel.classList.remove('open');
    }
});

// START BUTTON
timerStartBtn.addEventListener('click', () => {
    if (isRunning) return;
    const total = readInputSeconds();
    if (total === 0) {
        if (timerStatus) timerStatus.textContent = 'Ingresa un tiempo';
        return;
    }
    timerSeconds = total;
    totalSeconds = total;
    updateDisplay();
    isRunning = true;
    if (timerBigDisplay) {
        timerBigDisplay.classList.add('running');
        timerBigDisplay.classList.remove('finished');
    }
    timerStartBtn.style.display = 'none';
    timerPauseBtn.style.display = 'flex';
    presetBtns.forEach(btn => btn.disabled = true);
    [timerInputH, timerInputM, timerInputS].forEach(i => i.disabled = true);

    timerInterval = setInterval(() => {
        timerSeconds--;
        updateDisplay();
        if (timerSeconds <= 0) {
            clearInterval(timerInterval);
            isRunning = false;
            timerSeconds = 0;
            updateDisplay();
            if (timerBigDisplay) {
                timerBigDisplay.classList.remove('running');
                timerBigDisplay.classList.add('finished');
            }
            timerPauseBtn.style.display = 'none';
            timerStartBtn.style.display = 'flex';
            presetBtns.forEach(btn => btn.disabled = false);
            [timerInputH, timerInputM, timerInputS].forEach(i => i.disabled = false);
            if (timerStatus) timerStatus.textContent = '⏰ ¡TIEMPO!';
        }
    }, 1000);
});

// PAUSE BUTTON
timerPauseBtn.addEventListener('click', () => {
    isRunning = false;
    clearInterval(timerInterval);
    timerPauseBtn.style.display = 'none';
    timerStartBtn.style.display = 'flex';
    if (timerBigDisplay) timerBigDisplay.classList.remove('running');
    if (timerStatus) timerStatus.textContent = 'Pausado';
});

// RESET BUTTON
timerResetBtn.addEventListener('click', () => {
    isRunning = false;
    clearInterval(timerInterval);
    timerSeconds = 0;
    totalSeconds = 0;
    if (timerBigDisplay) timerBigDisplay.classList.remove('running', 'finished');
    updateDisplay();
    timerPauseBtn.style.display = 'none';
    timerStartBtn.style.display = 'flex';
    timerStartBtn.disabled = true;
    presetBtns.forEach(btn => { btn.disabled = false; btn.classList.remove('active'); });
    [timerInputH, timerInputM, timerInputS].forEach(i => { i.disabled = false; i.value = '00'; });
    if (timerStatus) timerStatus.textContent = 'Selecciona un tiempo';
});

// TIMER CLOSE
document.getElementById('timerClose').addEventListener('click', () => {
    timerMenuWrap.classList.remove('show');
});

// SHOW/HIDE TIMER
const observer = new MutationObserver(() => {
    const captionArea = document.getElementById('captionArea');
    if (captionArea && captionArea.classList.contains('show')) {
        timerMenuWrap.classList.add('show');
    } else {
        timerMenuWrap.classList.remove('show');
        if (isRunning) {
            clearInterval(timerInterval);
            isRunning = false;
            timerPauseBtn.style.display = 'none';
            timerStartBtn.style.display = 'flex';
        }
    }
});

if (captionArea) {
    observer.observe(captionArea, { attributes: true, attributeFilter: ['class'] });
}

updateDisplay();
timerStartBtn.disabled = true;
