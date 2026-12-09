/**
 * MatriQ Application Controller
 * Handles test progression, timers, interactive visual rendering,
 * question scrubber bar, review navigation, and keyboard/touch shortcuts.
 */

// Application Constants & Timing
const TOTAL_ITEMS = (typeof ITEMS !== 'undefined') ? ITEMS.length : 30;
const TIME_LIMIT_SECONDS = 30 * 60; // 30 minutes (60 seconds per item - Standardized Protocol)

// Vector Theme Icons (Zero Emojis)
const SVG_MOON = `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z"></path></svg>`;
const SVG_SUN = `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="5"></circle><line x1="12" y1="1" x2="12" y2="3"></line><line x1="12" y1="21" x2="12" y2="23"></line><line x1="4.22" y1="4.22" x2="5.64" y2="5.64"></line><line x1="18.36" y1="18.36" x2="19.78" y2="19.78"></line><line x1="1" y1="12" x2="3" y2="12"></line><line x1="21" y1="12" x2="23" y2="12"></line><line x1="4.22" y1="19.78" x2="5.64" y2="18.36"></line><line x1="18.36" y1="5.64" x2="19.78" y2="4.22"></line></svg>`;

// State
let currentLang = 'it';
let currentTheme = 'dark';
let currentIndex = 0;
let userAnswers = new Array(TOTAL_ITEMS).fill(null);
let flaggedItems = new Set();
let timeRemaining = TIME_LIMIT_SECONDS;
let timerInterval = null;
let testStartTime = null;
let decodedSolutions = null;
let testSubmitted = false;
let currentReviewIndex = 0;

// DOM Elements
const introScreen = document.getElementById('intro-screen');
const testScreen = document.getElementById('test-screen');
const resultsScreen = document.getElementById('results-screen');
const headerMeta = document.getElementById('header-meta');
const timerDisplay = document.getElementById('timer-display');
const timerText = document.getElementById('timer-text');
const progressIndicator = document.getElementById('progress-indicator');
const testProgressTrack = document.getElementById('test-progress-track');
const testProgressFill = document.getElementById('test-progress-fill');
const questionScrubber = document.getElementById('question-scrubber');
const qCategory = document.getElementById('q-category');
const flagBtn = document.getElementById('flag-btn');
const txtFlagLabel = document.getElementById('txt-flag-label');
const matrixGrid = document.getElementById('matrix-grid');
const optionsGrid = document.getElementById('options-grid');
const prevBtn = document.getElementById('prev-btn');
const nextBtn = document.getElementById('next-btn');
const submitBtn = document.getElementById('submit-btn');
const langSelect = document.getElementById('lang-select');
const themeToggleBtn = document.getElementById('theme-toggle-btn');
const themeIcon = document.getElementById('theme-icon');
const srAnnouncer = document.getElementById('sr-announcer');

// Modals
const mapModal = document.getElementById('map-modal');
const openMapBtn = document.getElementById('open-map-btn');
const mobileMapBtn = document.getElementById('mobile-map-btn');
const mobileMapLabel = document.getElementById('mobile-map-label');
const closeMapBtn = document.getElementById('close-map-btn');
const confirmMapBtn = document.getElementById('confirm-map-btn');
const modalSubmitBtn = document.getElementById('modal-submit-btn');
const questionMapGrid = document.getElementById('question-map-grid');

const confirmModal = document.getElementById('confirm-modal');
const confirmModalText = document.getElementById('confirm-modal-text');
const cancelSubmitBtn = document.getElementById('cancel-submit-btn');
const proceedSubmitBtn = document.getElementById('proceed-submit-btn');

// Review Mode Elements
const startReviewBtn = document.getElementById('start-review-btn');
const reviewContainer = document.getElementById('review-container');
const reviewPills = document.getElementById('review-pills');
const reviewContent = document.getElementById('review-content');

// Helper: Accessible Screen Reader Announcements
function announceSR(text) {
    if (srAnnouncer) srAnnouncer.textContent = text;
}

// Helper: Safe DOM text & html setters
function setTxt(id, val) {
    const el = document.getElementById(id);
    if (el) el.textContent = val;
}
function setHtml(id, val) {
    const el = document.getElementById(id);
    if (el) el.innerHTML = val;
}

// ----------------------------------------------------
// Theme Management
// ----------------------------------------------------
function applyTheme(theme) {
    currentTheme = theme;
    document.documentElement.setAttribute('data-theme', theme);
    if (themeIcon) {
        themeIcon.innerHTML = (theme === 'dark') ? SVG_MOON : SVG_SUN;
    }
    localStorage.setItem('matrix_iq_theme', theme);
}

if (themeToggleBtn) {
    themeToggleBtn.addEventListener('click', () => {
        const newTheme = (currentTheme === 'dark') ? 'light' : 'dark';
        applyTheme(newTheme);
    });
}

// ----------------------------------------------------
// Internationalization (i18n)
// ----------------------------------------------------
function applyLanguage(lang) {
    if (typeof I18N === 'undefined' || !I18N[lang]) return;
    currentLang = lang;
    document.documentElement.setAttribute('lang', lang);
    localStorage.setItem('matrix_iq_lang', lang);

    const t = I18N[lang];

    // Static Strings
    setHtml('txt-brand-title', 'Matri<span style="color: var(--accent-cyan);">Q</span>');
    setTxt('txt-brand-badge', t.brand_badge);
    setTxt('txt-intro-title', t.intro_title);
    setHtml('txt-intro-desc', t.intro_desc);

    setTxt('txt-rule-1-title', t.rule_1_title);
    setHtml('txt-rule-1-desc', t.rule_1_desc);
    setTxt('txt-rule-2-title', t.rule_2_title);
    setHtml('txt-rule-2-desc', t.rule_2_desc);
    setTxt('txt-rule-3-title', t.rule_3_title);
    setHtml('txt-rule-3-desc', t.rule_3_desc);
    setTxt('txt-rule-4-title', t.rule_4_title);
    setHtml('txt-rule-4-desc', t.rule_4_desc);
    setTxt('txt-start-btn', t.start_btn);

    setTxt('txt-missing-figure-title', t.missing_figure_title);
    setTxt('txt-prev-btn', t.prev_btn);
    setTxt('txt-submit-btn', t.submit_btn);
    setTxt('txt-modal-submit-btn', t.submit_btn);
    setTxt('txt-open-map-btn', t.map_btn);

    setTxt('map-modal-title', t.map_title);
    setTxt('txt-map-answered', t.map_answered);
    setTxt('txt-map-flagged', t.map_flagged);
    setTxt('txt-map-unanswered', t.map_unanswered);
    if (confirmMapBtn) confirmMapBtn.textContent = t.close_btn;

    setTxt('confirm-modal-title', t.confirm_title);
    if (cancelSubmitBtn) cancelSubmitBtn.textContent = t.cancel_btn;
    if (proceedSubmitBtn) proceedSubmitBtn.textContent = t.proceed_btn;

    setTxt('txt-res-hero-title', t.res_hero_title);
    setTxt('txt-res-raw-score', t.res_raw_score);
    setTxt('txt-res-time-spent', t.res_time_spent);
    setTxt('txt-res-avg-time', t.res_avg_time);
    setTxt('txt-breakdown-title', t.breakdown_title);

    setTxt('txt-export-pdf-btn', t.export_pdf_btn);
    setTxt('txt-home-btn', t.home_btn);
    setTxt('txt-review-panel-title', t.review_panel_title);
    setTxt('txt-review-panel-desc', t.review_panel_desc);
    setTxt('start-review-btn', t.open_review_btn);

    // Re-render active views
    if (testScreen && testScreen.style.display === 'flex') {
        renderQuestion(currentIndex);
    } else if (resultsScreen && resultsScreen.style.display === 'flex') {
        finishTest(true);
    }
}

if (langSelect) {
    langSelect.addEventListener('change', (e) => {
        applyLanguage(e.target.value);
    });
}

function initThemeAndLang() {
    // Language detection
    const savedLang = localStorage.getItem('matrix_iq_lang');
    if (savedLang && typeof I18N !== 'undefined' && I18N[savedLang]) {
        currentLang = savedLang;
    } else {
        const browserLang = (navigator.language || navigator.userLanguage || 'en').slice(0, 2).toLowerCase();
        if (typeof I18N !== 'undefined' && I18N[browserLang]) {
            currentLang = browserLang;
        } else {
            currentLang = 'en';
        }
    }
    if (langSelect) langSelect.value = currentLang;

    // Theme detection
    const savedTheme = localStorage.getItem('matrix_iq_theme');
    if (savedTheme) {
        currentTheme = savedTheme;
    } else if (window.matchMedia && window.matchMedia('(prefers-color-scheme: light)').matches) {
        currentTheme = 'light';
    } else {
        currentTheme = 'dark';
    }

    applyTheme(currentTheme);
    applyLanguage(currentLang);
}

// ----------------------------------------------------
// Test Progression & Timers
// ----------------------------------------------------
const startBtn = document.getElementById('start-btn');
if (startBtn) {
    startBtn.addEventListener('click', () => {
        if (introScreen) introScreen.style.display = 'none';
        if (testScreen) testScreen.style.display = 'flex';
        if (headerMeta) headerMeta.style.display = 'flex';
        if (testProgressTrack) testProgressTrack.style.display = 'block';
        testStartTime = Date.now();
        renderQuestion(currentIndex);
        startTimer();
        announceSR("Assessment started. Question 1 of 30.");
    });
}

function startTimer() {
    clearInterval(timerInterval);
    timerInterval = setInterval(() => {
        timeRemaining--;
        const mins = Math.floor(timeRemaining / 60);
        const secs = timeRemaining % 60;
        const formatted = `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
        if (timerText) {
            timerText.textContent = formatted;
        } else if (timerDisplay) {
            timerDisplay.textContent = formatted;
        }
        if (timerDisplay && timeRemaining <= 300) {
            timerDisplay.classList.add('warning');
        }

        if (timeRemaining <= 0) {
            clearInterval(timerInterval);
            finishTest();
        }
    }, 1000);
}

// Render Interactive Horizontal Scrubber Strip
function renderScrubber(activeIdx) {
    if (!questionScrubber) return;

    // Build pills once if empty, then update classes for smooth performance
    if (questionScrubber.children.length !== TOTAL_ITEMS) {
        questionScrubber.innerHTML = '';
        for (let i = 0; i < TOTAL_ITEMS; i++) {
            const pill = document.createElement('button');
            pill.type = 'button';
            pill.className = 'scrubber-pill';
            pill.setAttribute('role', 'tab');
            pill.textContent = i + 1;
            pill.addEventListener('click', () => renderQuestion(i));
            questionScrubber.appendChild(pill);
        }
    }

    const pills = questionScrubber.children;
    for (let i = 0; i < TOTAL_ITEMS; i++) {
        const pill = pills[i];
        if (!pill) continue;
        pill.className = 'scrubber-pill';
        if (userAnswers[i] !== null) pill.classList.add('answered');
        if (flaggedItems.has(i)) pill.classList.add('flagged');
        if (i === activeIdx) {
            pill.classList.add('active');
            pill.setAttribute('aria-selected', 'true');
        } else {
            pill.setAttribute('aria-selected', 'false');
        }
    }

    // Center active pill inside horizontal scroll container without scrolling page vertically
    const activePill = pills[activeIdx];
    if (activePill && questionScrubber.scrollWidth > questionScrubber.clientWidth) {
        const pillLeft = activePill.offsetLeft - questionScrubber.offsetLeft;
        const targetScroll = pillLeft - (questionScrubber.clientWidth / 2) + (activePill.offsetWidth / 2);
        questionScrubber.scrollTo({ left: Math.max(0, targetScroll), behavior: 'smooth' });
    }
}

// Helper: Dynamic Pixel-Accurate Mobile Viewport Sizing (Proportional & Coherent Column Layout)
function syncMobileViewportLayout() {
    const vw = (window.visualViewport && window.visualViewport.width) || window.innerWidth || 375;
    const vh = (window.visualViewport && window.visualViewport.height) || window.innerHeight || 667;
    if (vw <= 820) {
        // Fixed vertical chrome: header (44) + scrubber (36) + meta (26) + dock (52) + gaps (28) = 186px
        const fixedChrome = 186;
        const availH = Math.max(310, vh - fixedChrome);
        // Matrix (M) + 2 option rows (2 * 0.22 * M) + gap ≈ 1.45 * M
        const matrixSize = Math.round(Math.max(220, Math.min(vw - 24, 348, (availH - 14) / 1.45)));
        const optionH = Math.round(Math.max(52, Math.min(80, matrixSize * 0.22)));
        const colW = Math.max(matrixSize, Math.min(vw - 24, 290));

        document.documentElement.style.setProperty('--matrix-size', `${matrixSize}px`);
        document.documentElement.style.setProperty('--option-h', `${optionH}px`);
        document.documentElement.style.setProperty('--mobile-col-w', `${colW}px`);
    } else {
        document.documentElement.style.removeProperty('--matrix-size');
        document.documentElement.style.removeProperty('--option-h');
        document.documentElement.style.removeProperty('--mobile-col-w');
    }
}

window.addEventListener('resize', syncMobileViewportLayout);
window.addEventListener('orientationchange', syncMobileViewportLayout);
if (window.visualViewport) {
    window.visualViewport.addEventListener('resize', syncMobileViewportLayout);
}

function renderQuestion(index) {
    syncMobileViewportLayout();
    currentIndex = index;
    if (typeof ITEMS === 'undefined' || !ITEMS[index]) return;
    const item = ITEMS[index];
    const t = (typeof I18N !== 'undefined' && I18N[currentLang]) ? I18N[currentLang] : {};

    // Top Header Progress Pill
    if (progressIndicator) {
        const fullText = (t.q_progress || "Domanda {current} di {total}")
            .replace('{current}', index + 1)
            .replace('{total}', TOTAL_ITEMS);
        const shortText = `${String(index + 1).padStart(2, '0')} / ${TOTAL_ITEMS}`;
        const progFull = progressIndicator.querySelector('.prog-full');
        const progShort = progressIndicator.querySelector('.prog-short');
        if (progFull && progShort) {
            progFull.textContent = fullText;
            progShort.textContent = shortText;
        } else {
            progressIndicator.textContent = fullText;
        }
    }

    // Linear Progress Bar Fill
    if (testProgressFill) {
        const pct = ((index + 1) / TOTAL_ITEMS) * 100;
        testProgressFill.style.width = `${pct.toFixed(2)}%`;
    }

    // Mobile Bottom Bar Map Counter
    if (mobileMapLabel) {
        const answeredCount = userAnswers.filter(a => a !== null).length;
        mobileMapLabel.textContent = `${index + 1} / ${TOTAL_ITEMS}`;
        if (mobileMapBtn) {
            mobileMapBtn.setAttribute('title', `${answeredCount}/${TOTAL_ITEMS}`);
        }
    }

    // Scrubber Bar
    renderScrubber(index);

    // Category
    const translatedCat = (t.categories && t.categories[item.category_key]) || item.category_key;
    if (qCategory) qCategory.textContent = translatedCat;

    // Flagging
    if (flagBtn) {
        if (flaggedItems.has(index)) {
            flagBtn.classList.add('active');
            flagBtn.setAttribute('aria-pressed', 'true');
            if (txtFlagLabel) txtFlagLabel.textContent = t.flagged_btn || "Segnata";
        } else {
            flagBtn.classList.remove('active');
            flagBtn.setAttribute('aria-pressed', 'false');
            if (txtFlagLabel) txtFlagLabel.textContent = t.flag_btn || "Segna per dopo";
        }
    }

    // Render 3x3 Matrix
    if (matrixGrid) {
        matrixGrid.innerHTML = '';
        for (let i = 0; i < 8; i++) {
            const cell = document.createElement('div');
            cell.className = 'matrix-cell';
            cell.setAttribute('aria-label', `Row ${Math.floor(i/3)+1}, Column ${(i%3)+1}`);
            cell.innerHTML = `<svg viewBox="0 0 100 100">${item.grid[i]}</svg>`;
            matrixGrid.appendChild(cell);
        }

        // 9th target cell
        const targetCell = document.createElement('div');
        targetCell.className = 'matrix-cell target';
        targetCell.setAttribute('aria-label', 'Missing target cell');
        if (userAnswers[index] !== null) {
            targetCell.classList.add('filled');
            const chosenSvg = item.options[userAnswers[index]];
            targetCell.innerHTML = `<svg viewBox="0 0 100 100">${chosenSvg}</svg>`;
        } else {
            targetCell.innerHTML = `<span class="target-placeholder">?</span>`;
        }
        matrixGrid.appendChild(targetCell);
    }

    // Render Candidate Options
    if (optionsGrid) {
        optionsGrid.innerHTML = '';
        optionsGrid.setAttribute('data-count', item.options.length);
        item.options.forEach((optSvg, optIdx) => {
            const optCard = document.createElement('div');
            optCard.className = 'option-card';
            optCard.setAttribute('role', 'radio');
            optCard.setAttribute('tabindex', '0');
            const isSelected = (userAnswers[index] === optIdx);
            optCard.setAttribute('aria-checked', isSelected ? 'true' : 'false');

            const letter = String.fromCharCode(65 + optIdx);
            optCard.setAttribute('aria-label', `Option ${letter}`);

            if (isSelected) {
                optCard.classList.add('selected');
            }

            optCard.innerHTML = `
                <div class="option-badge" aria-hidden="true">${letter}</div>
                <svg viewBox="0 0 100 100">${optSvg}</svg>
            `;

            optCard.addEventListener('click', () => selectOption(optIdx));
            optCard.addEventListener('keydown', (e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    selectOption(optIdx);
                }
            });

            optionsGrid.appendChild(optCard);
        });
    }

    // Navigation buttons state
    if (prevBtn) {
        prevBtn.disabled = (index === 0);
        prevBtn.style.opacity = (index === 0) ? '0.38' : '1';
    }
    if (nextBtn) {
        const isLast = (index === TOTAL_ITEMS - 1);
        setTxt('txt-next-btn', isLast ? (t.submit_btn || "Consegna Test") : (t.next_btn || "Successiva"));
        if (userAnswers[index] !== null || isLast) {
            nextBtn.classList.add('has-answer');
        } else {
            nextBtn.classList.remove('has-answer');
        }
    }
}

function selectOption(optIdx) {
    userAnswers[currentIndex] = optIdx;
    renderQuestion(currentIndex);
    const letter = String.fromCharCode(65 + optIdx);
    announceSR(`Selected option ${letter} for item ${currentIndex + 1}`);
}

if (flagBtn) {
    flagBtn.addEventListener('click', () => {
        if (flaggedItems.has(currentIndex)) {
            flaggedItems.delete(currentIndex);
        } else {
            flaggedItems.add(currentIndex);
        }
        renderQuestion(currentIndex);
    });
}

if (prevBtn) {
    prevBtn.addEventListener('click', () => {
        if (currentIndex > 0) renderQuestion(currentIndex - 1);
    });
}

if (nextBtn) {
    nextBtn.addEventListener('click', () => {
        if (currentIndex < TOTAL_ITEMS - 1) {
            renderQuestion(currentIndex + 1);
        } else {
            promptSubmitConfirmation();
        }
    });
}

// ----------------------------------------------------
// Question Map Modal
// ----------------------------------------------------
function openQuestionMap() {
    if (!questionMapGrid || !mapModal) return;
    questionMapGrid.innerHTML = '';
    for (let i = 0; i < TOTAL_ITEMS; i++) {
        const mapBtn = document.createElement('button');
        mapBtn.type = 'button';
        mapBtn.className = 'map-item';
        mapBtn.textContent = i + 1;
        mapBtn.setAttribute('aria-label', `Navigate to item ${i+1}`);

        if (userAnswers[i] !== null) mapBtn.classList.add('answered');
        if (flaggedItems.has(i)) mapBtn.classList.add('flagged');
        if (i === currentIndex) mapBtn.classList.add('current');

        mapBtn.addEventListener('click', () => {
            mapModal.style.display = 'none';
            renderQuestion(i);
        });

        questionMapGrid.appendChild(mapBtn);
    }
    mapModal.style.display = 'flex';
}

if (openMapBtn) openMapBtn.addEventListener('click', openQuestionMap);
if (mobileMapBtn) mobileMapBtn.addEventListener('click', openQuestionMap);
if (closeMapBtn) closeMapBtn.addEventListener('click', () => { if (mapModal) mapModal.style.display = 'none'; });
if (confirmMapBtn) confirmMapBtn.addEventListener('click', () => { if (mapModal) mapModal.style.display = 'none'; });

if (modalSubmitBtn) {
    modalSubmitBtn.addEventListener('click', () => {
        if (mapModal) mapModal.style.display = 'none';
        promptSubmitConfirmation();
    });
}

// ----------------------------------------------------
// Touch Gesture Navigation (Horizontal Swipe for Mobile)
// ----------------------------------------------------
let touchStartX = 0;
let touchStartY = 0;
let touchStartedInScrubber = false;
const testScreenEl = document.getElementById('test-screen');
if (testScreenEl) {
    testScreenEl.addEventListener('touchstart', (e) => {
        if (!e.changedTouches || e.changedTouches.length === 0) return;
        touchStartedInScrubber = Boolean(e.target && e.target.closest('.scrubber-bar'));
        touchStartX = e.changedTouches[0].screenX;
        touchStartY = e.changedTouches[0].screenY;
    }, { passive: true });

    testScreenEl.addEventListener('touchend', (e) => {
        if (touchStartedInScrubber) return;
        if (!e.changedTouches || e.changedTouches.length === 0) return;
        const deltaX = e.changedTouches[0].screenX - touchStartX;
        const deltaY = e.changedTouches[0].screenY - touchStartY;
        // Dominant horizontal swipe (> 50px threshold and dx > 1.6 * dy)
        if (Math.abs(deltaX) > 50 && Math.abs(deltaX) > Math.abs(deltaY) * 1.6) {
            if (deltaX < 0) {
                if (currentIndex < TOTAL_ITEMS - 1) {
                    renderQuestion(currentIndex + 1);
                } else if (currentIndex === TOTAL_ITEMS - 1) {
                    openQuestionMap();
                }
            } else {
                if (currentIndex > 0) {
                    renderQuestion(currentIndex - 1);
                }
            }
        }
    }, { passive: true });
}

// ----------------------------------------------------
// Submission & Scoring Evaluation
// ----------------------------------------------------
function promptSubmitConfirmation() {
    const t = (typeof I18N !== 'undefined' && I18N[currentLang]) ? I18N[currentLang] : {};
    const unanswered = userAnswers.filter(a => a === null).length;
    const flagged = flaggedItems.size;

    let msg = t.confirm_default || "Confermare la consegna?";
    if (unanswered > 0) {
        msg = (t.confirm_unanswered || "Attenzione: {count} quesiti senza risposta.").replace('{count}', unanswered);
    } else if (flagged > 0) {
        msg = (t.confirm_flagged || "Hai {count} quesiti contrassegnati.").replace('{count}', flagged);
    }

    if (confirmModalText) confirmModalText.innerHTML = msg;
    if (confirmModal) confirmModal.style.display = 'flex';
}

if (submitBtn) {
    submitBtn.addEventListener('click', promptSubmitConfirmation);
}

if (cancelSubmitBtn) cancelSubmitBtn.addEventListener('click', () => { if (confirmModal) confirmModal.style.display = 'none'; });
if (proceedSubmitBtn) proceedSubmitBtn.addEventListener('click', () => {
    if (confirmModal) confirmModal.style.display = 'none';
    finishTest();
});

function finishTest(isRecompute = false) {
    if (!isRecompute) {
        testSubmitted = true;
        clearInterval(timerInterval);
    }

    if (typeof ENCODED_SOLUTIONS !== 'undefined') {
        decodedSolutions = JSON.parse(atob(ENCODED_SOLUTIONS));
    }
    const t = (typeof I18N !== 'undefined' && I18N[currentLang]) ? I18N[currentLang] : {};

    const timeSpentSeconds = Math.max(1, Math.round(((testStartTime ? Date.now() : 0) - (testStartTime || 0)) / 1000) || (TIME_LIMIT_SECONDS - timeRemaining));
    const minsSpent = Math.floor(timeSpentSeconds / 60);
    const secsSpent = timeSpentSeconds % 60;
    const avgSecondsPerItem = Math.round(timeSpentSeconds / TOTAL_ITEMS);

    let rawScore = 0;
    const categoryScores = {};

    for (let i = 0; i < TOTAL_ITEMS; i++) {
        if (!ITEMS || !ITEMS[i] || !decodedSolutions) continue;
        const qId = String(ITEMS[i].id);
        const sol = decodedSolutions[qId];
        const catKey = sol.category_key;

        if (!categoryScores[catKey]) {
            categoryScores[catKey] = { correct: 0, total: 0 };
        }
        categoryScores[catKey].total++;

        if (userAnswers[i] !== null && userAnswers[i] === sol.correct_idx) {
            rawScore++;
            categoryScores[catKey].correct++;
        }
    }

    // Call modular scoring engine
    const psych = calculateIQ(rawScore, currentLang);

    // Populate Results Screen
    setTxt('res-iq', psych.iq);
    setTxt('res-ci', (t.res_ci || "95% CI: [{low} - {high}]").replace('{low}', psych.ciLow).replace('{high}', psych.ciHigh));
    setTxt('res-classification', psych.classification);
    setTxt('res-percentile', (t.res_percentile || "{p}° percentile").replace(/\{p\}/g, psych.percentile));

    setTxt('res-raw-score', `${rawScore} / ${TOTAL_ITEMS}`);
    setTxt('res-time-spent', `${minsSpent}m ${secsSpent}s`);
    setTxt('res-avg-time', `${avgSecondsPerItem}s`);

    // Category breakdown bars
    const breakdownContainer = document.getElementById('categories-breakdown');
    if (breakdownContainer) {
        breakdownContainer.innerHTML = '';
        for (const [catKey, score] of Object.entries(categoryScores)) {
            const pct = Math.round((score.correct / score.total) * 100);
            const translatedCat = (t.categories && t.categories[catKey]) || catKey;
            const row = document.createElement('div');
            row.className = 'cat-row';
            row.innerHTML = `
                <div class="cat-header">
                    <span>${translatedCat}</span>
                    <span>${score.correct}/${score.total} (${pct}%)</span>
                </div>
                <div class="cat-bar-bg">
                    <div class="cat-bar-fill" style="width: ${pct}%;"></div>
                </div>
            `;
            breakdownContainer.appendChild(row);
        }
    }

    if (testScreen) testScreen.style.display = 'none';
    if (headerMeta) headerMeta.style.display = 'none';
    if (testProgressTrack) testProgressTrack.style.display = 'none';
    if (resultsScreen) resultsScreen.style.display = 'flex';
    window.scrollTo({ top: 0, behavior: 'smooth' });

    // If review was active, re-render in new language
    if (reviewContainer && reviewContainer.style.display === 'block') {
        renderReviewNavigator();
        renderReviewItem(currentReviewIndex || 0);
    }
}

// ----------------------------------------------------
// PDF Export & Home Reset
// ----------------------------------------------------
const exportPdfBtn = document.getElementById('export-pdf-btn');
if (exportPdfBtn) {
    exportPdfBtn.addEventListener('click', () => window.print());
}

const homeBtn = document.getElementById('home-btn');
if (homeBtn) {
    homeBtn.addEventListener('click', () => {
        const t = (typeof I18N !== 'undefined' && I18N[currentLang]) ? I18N[currentLang] : {};
        if (confirm(t.home_confirm || "Ricominciare il test?")) {
            resetTest();
        }
    });
}

function resetTest() {
    testSubmitted = false;
    clearInterval(timerInterval);
    timeRemaining = TIME_LIMIT_SECONDS;
    if (timerText) {
        timerText.textContent = "30:00";
    }
    if (timerDisplay) {
        timerDisplay.classList.remove('warning');
    }
    currentIndex = 0;
    userAnswers = new Array(TOTAL_ITEMS).fill(null);
    flaggedItems.clear();
    testStartTime = null;

    if (resultsScreen) resultsScreen.style.display = 'none';
    if (testScreen) testScreen.style.display = 'none';
    if (headerMeta) headerMeta.style.display = 'none';
    if (testProgressTrack) testProgressTrack.style.display = 'none';
    if (introScreen) introScreen.style.display = 'block';

    if (reviewContainer) reviewContainer.style.display = 'none';
    if (startReviewBtn) startReviewBtn.style.display = 'inline-flex';
    window.scrollTo({ top: 0, behavior: 'smooth' });
}

// ----------------------------------------------------
// Review Mode & Solutions
// ----------------------------------------------------
if (startReviewBtn) {
    startReviewBtn.addEventListener('click', () => {
        if (reviewContainer) reviewContainer.style.display = 'block';
        startReviewBtn.style.display = 'none';
        renderReviewNavigator();
        renderReviewItem(0);
    });
}

function renderReviewNavigator() {
    if (!reviewPills || !decodedSolutions) return;
    reviewPills.innerHTML = '';
    for (let i = 0; i < TOTAL_ITEMS; i++) {
        if (!ITEMS[i]) continue;
        const qId = String(ITEMS[i].id);
        const sol = decodedSolutions[qId];
        const isCorrect = (userAnswers[i] === sol.correct_idx);

        const pill = document.createElement('button');
        pill.type = 'button';
        pill.className = `review-pill-btn ${isCorrect ? 'is-correct' : 'is-wrong'} ${i === currentReviewIndex ? 'is-active' : ''}`;
        pill.textContent = `${i + 1}`;

        pill.addEventListener('click', () => {
            renderReviewItem(i);
            renderReviewNavigator();
        });
        reviewPills.appendChild(pill);
    }
}

function renderReviewItem(idx) {
    currentReviewIndex = idx;
    if (!ITEMS[idx] || !decodedSolutions || !reviewContent) return;
    const item = ITEMS[idx];
    const qId = String(item.id);
    const sol = decodedSolutions[qId];
    const userChoice = userAnswers[idx];
    const isCorrect = (userChoice === sol.correct_idx);
    const t = (typeof I18N !== 'undefined' && I18N[currentLang]) ? I18N[currentLang] : {};

    const expl = (sol.explanations && sol.explanations[currentLang]) || sol.explanations['en'] || "";
    const translatedCat = (t.categories && t.categories[sol.category_key]) || sol.category_key;

    let optionsHtml = '';
    item.options.forEach((optSvg, oIdx) => {
        let extraClass = '';
        let statusBadge = '';
        if (oIdx === sol.correct_idx) {
            extraClass = 'review-correct';
            statusBadge = `<span style="color: var(--accent-emerald); font-size: 0.65rem; font-weight: bold; position: absolute; bottom: 3px; right: 5px;">${t.correct_badge || 'Corretta'}</span>`;
        } else if (oIdx === userChoice && !isCorrect) {
            extraClass = 'review-user-wrong';
            statusBadge = `<span style="color: var(--accent-rose); font-size: 0.65rem; font-weight: bold; position: absolute; bottom: 3px; right: 5px;">${t.your_choice_badge || 'Tua scelta'}</span>`;
        }

        optionsHtml += `
            <div class="option-card ${extraClass}" style="cursor: default;">
                <div class="option-badge">${String.fromCharCode(65 + oIdx)}</div>
                <svg viewBox="0 0 100 100">${optSvg}</svg>
                ${statusBadge}
            </div>
        `;
    });

    let gridCellsHtml = '';
    for (let i = 0; i < 8; i++) {
        gridCellsHtml += `<div class="matrix-cell"><svg viewBox="0 0 100 100">${item.grid[i]}</svg></div>`;
    }
    gridCellsHtml += `
        <div class="matrix-cell review-correct" style="border: 2px solid var(--accent-emerald);">
            <svg viewBox="0 0 100 100">${item.options[sol.correct_idx]}</svg>
        </div>
    `;

    const qHeading = (t.q_progress || "Domanda {current} di {total}")
        .replace('{current}', idx + 1)
        .replace('{total}', TOTAL_ITEMS);

    reviewContent.innerHTML = `
        <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 0.75rem; flex-wrap: wrap; gap: 0.5rem;">
            <h4 style="font-size: 1rem; font-weight: 700;">${qHeading} &bull; ${translatedCat}</h4>
            <span style="font-weight: 700; font-size: 0.88rem; color: ${isCorrect ? 'var(--accent-emerald)' : 'var(--accent-rose)'};">
                ${isCorrect ? (t.review_correct_label || 'Risposta Corretta') : (t.review_wrong_label || 'Risposta Errata')}
            </span>
        </div>
        <div class="review-split">
            <div class="matrix-container" style="padding: 0.75rem; max-width: 300px; margin: auto;">
                <div class="matrix-grid" style="gap: 6px;">${gridCellsHtml}</div>
            </div>
            <div class="options-grid" data-count="${item.options.length}" style="max-width: 440px; margin: auto;">${optionsHtml}</div>
        </div>
        <div class="review-explanation">
            <strong>${t.explanation_title || 'Spiegazione della Regola Logica:'}</strong><br>
            ${expl}
        </div>
    `;
}

// ----------------------------------------------------
// Global Keyboard Shortcuts
// ----------------------------------------------------
window.addEventListener('keydown', (e) => {
    if (testSubmitted || !testScreen || testScreen.style.display !== 'flex') return;

    // Keys 1-8
    if (e.key >= '1' && e.key <= '8') {
        const num = parseInt(e.key, 10) - 1;
        if (ITEMS && ITEMS[currentIndex] && num < ITEMS[currentIndex].options.length) selectOption(num);
    }
    // Keys A-H
    const k = e.key.toUpperCase();
    if (k >= 'A' && k <= 'H') {
        const idx = k.charCodeAt(0) - 65;
        if (ITEMS && ITEMS[currentIndex] && idx < ITEMS[currentIndex].options.length) selectOption(idx);
    }
    // Arrow Left / Right
    if (e.key === 'ArrowLeft') {
        if (currentIndex > 0) renderQuestion(currentIndex - 1);
    }
    if (e.key === 'ArrowRight') {
        if (currentIndex < TOTAL_ITEMS - 1) renderQuestion(currentIndex + 1);
    }
    // Space to toggle flag
    if (e.key === ' ' && e.target.tagName !== 'BUTTON') {
        e.preventDefault();
        if (flagBtn) flagBtn.click();
    }
});

// App Startup
window.addEventListener('DOMContentLoaded', () => {
    syncMobileViewportLayout();
    initThemeAndLang();
    if (new URLSearchParams(window.location.search).get('start') === '1') {
        const startBtnEl = document.getElementById('start-btn');
        if (startBtnEl) startBtnEl.click();
    }
});
