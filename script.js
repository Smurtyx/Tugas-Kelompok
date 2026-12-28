/* =========================================================
   EDUKIDS — VANILLA JAVASCRIPT
   Features: View navigation, Kiki mascot speech & Web Speech,
   Web Audio playful SFX, playable Matematika & Tebak Tebakan
   mini-games, Avatar profile, Settings, and localStorage state.
   ========================================================= */

(function () {
  "use strict";

  const STORAGE_KEY = "edukids_state_v1";

  const defaultState = {
    playerName: "Teman Edukids",
    avatar: "lion-img",
    stars: 0,
    gamesPlayed: 0,
    sfxEnabled: true,
    voiceEnabled: true
  };

  let state = loadState();

  function loadState() {
    try {
      const saved = JSON.parse(localStorage.getItem(STORAGE_KEY) || "null");
      if (saved && typeof saved === "object") {
        return Object.assign({}, defaultState, saved);
      }
    } catch (_) {
      // Ignore storage errors in restricted contexts
    }
    return Object.assign({}, defaultState);
  }

  function saveState() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch (_) {
      // Ignore storage errors
    }
  }

  // ---------- Audio (Web Audio API + Web Speech API) ----------
  let audioCtx = null;

  function ensureAudioCtx() {
    if (!audioCtx) {
      const Ctx = window.AudioContext || window.webkitAudioContext;
      if (Ctx) audioCtx = new Ctx();
    }
    if (audioCtx && audioCtx.state === "suspended") {
      audioCtx.resume().catch(() => {});
    }
    return audioCtx;
  }

  function playTone(freq, duration, type, delay, gainVal) {
    if (!state.sfxEnabled) return;
    const ctx = ensureAudioCtx();
    if (!ctx) return;

    const now = ctx.currentTime + (delay || 0);
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();

    osc.type = type || "sine";
    osc.frequency.setValueAtTime(freq, now);

    gain.gain.setValueAtTime(0.001, now);
    gain.gain.exponentialRampToValueAtTime(gainVal || 0.14, now + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.001, now + duration);

    osc.connect(gain);
    gain.connect(ctx.destination);

    osc.start(now);
    osc.stop(now + duration + 0.02);
  }

  function sfxClick() {
    playTone(540, 0.09, "triangle", 0, 0.11);
  }

  function sfxStart() {
    playTone(523.25, 0.12, "triangle", 0, 0.12);
    playTone(659.25, 0.12, "triangle", 0.09, 0.12);
    playTone(783.99, 0.22, "triangle", 0.18, 0.14);
  }

  function sfxCorrect() {
    playTone(587.33, 0.14, "triangle", 0, 0.15);
    playTone(783.99, 0.16, "triangle", 0.1, 0.15);
    playTone(1046.5, 0.28, "triangle", 0.2, 0.16);
  }

  function sfxWrong() {
    playTone(280, 0.16, "sine", 0, 0.12);
    playTone(220, 0.22, "sine", 0.12, 0.11);
  }

  function sfxWin() {
    [523.25, 659.25, 783.99, 1046.5].forEach((freq, i) => {
      playTone(freq, 0.24, "triangle", i * 0.11, 0.15);
    });
  }

  function speakText(text) {
    if (!state.voiceEnabled) return;
    if (!("speechSynthesis" in window)) return;
    try {
      window.speechSynthesis.cancel();
      const utter = new SpeechSynthesisUtterance(text);
      utter.lang = "id-ID";
      utter.rate = 0.96;
      utter.pitch = 1.12;
      window.speechSynthesis.speak(utter);
    } catch (_) {
      // Ignore speech synthesis errors
    }
  }

  // ---------- Toast & Confetti ----------
  let toastTimer = null;
  function showToast(msg) {
    const toast = document.getElementById("toast");
    toast.textContent = msg;
    toast.hidden = false;
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => {
      toast.hidden = true;
    }, 2600);
  }

  function launchConfetti(count) {
    const layer = document.getElementById("confetti-layer");
    const colors = ["#fccb02", "#fc5d02", "#55bf33", "#2e90ee", "#ff7eb6", "#7be0c3"];
    for (let i = 0; i < (count || 32); i++) {
      const piece = document.createElement("span");
      piece.className = "confetti-piece";
      piece.style.left = Math.random() * 100 + "vw";
      piece.style.background = colors[i % colors.length];
      piece.style.animationDuration = 1.2 + Math.random() * 1.1 + "s";
      piece.style.animationDelay = Math.random() * 0.25 + "s";
      piece.style.transform = `rotate(${Math.random() * 360}deg)`;
      layer.appendChild(piece);
      setTimeout(() => piece.remove(), 2600);
    }
  }

  let currentView = "home";
  let tebakAdvanceTimer = null;
  let mathAdvanceTimer = null;

  // ---------- Views & Navigation ----------
  const landingView = document.getElementById("landing-view");
  const learningView = document.getElementById("learning-view");
  const gameView = document.getElementById("game-view");
  const tebakView = document.getElementById("tebak-view");
  const mainNav = document.getElementById("main-nav");
  const navToggle = document.getElementById("nav-toggle");

  function showView(name, updateHash) {
    currentView = name;
    clearTimeout(tebakAdvanceTimer);
    clearTimeout(mathAdvanceTimer);

    landingView.hidden = name !== "home";
    learningView.hidden = name !== "learning";
    gameView.hidden = name !== "game";
    tebakView.hidden = name !== "tebak";

    if (mainNav.classList.contains("open")) {
      mainNav.classList.remove("open");
      navToggle.setAttribute("aria-expanded", "false");
    }

    window.scrollTo({ top: 0, behavior: "instant" });

    if (updateHash !== false) {
      if (name === "learning") {
        history.replaceState(null, "", "#learning");
      } else if (name === "home") {
        history.replaceState(null, "", "#home");
      }
    }

    if (name === "learning") {
      syncProfileUI();
      speakText("Halo Teman! Ayo belajar seru hari ini! Pilih Matematika atau Tebak Tebakan.");
    }
  }

  // Mobile nav toggle
  navToggle.addEventListener("click", () => {
    const isOpen = mainNav.classList.toggle("open");
    navToggle.setAttribute("aria-expanded", String(isOpen));
  });

  // View navigation triggers
  document.querySelectorAll("[data-go]").forEach((el) => {
    el.addEventListener("click", (e) => {
      e.preventDefault();
      const target = el.getAttribute("data-go");
      if (target === "learning") {
        sfxStart();
        showView("learning");
      } else if (target === "home") {
        sfxClick();
        if ("speechSynthesis" in window) window.speechSynthesis.cancel();
        showView("home");
      }
    });
  });

  document.getElementById("brand-home").addEventListener("click", (e) => {
    e.preventDefault();
    sfxClick();
    showView("home");
  });

  // ---------- Modals ----------
  function openModal(id) {
    const modal = document.getElementById(id);
    if (!modal) return;
    if (id === "profile-modal") syncProfileUI();
    if (id === "settings-modal") syncSettingsUI();
    modal.hidden = false;
    sfxClick();
  }

  function closeModal(modal) {
    if (!modal) return;
    modal.hidden = true;
  }

  document.querySelectorAll("[data-open-modal]").forEach((btn) => {
    btn.addEventListener("click", () => {
      openModal(btn.getAttribute("data-open-modal"));
    });
  });

  document.getElementById("btn-open-profile").addEventListener("click", () => openModal("profile-modal"));
  document.getElementById("btn-open-progress").addEventListener("click", () => openModal("progress-modal"));
  document.getElementById("btn-open-settings").addEventListener("click", () => openModal("settings-modal"));
  document.getElementById("math-settings-btn").addEventListener("click", () => openModal("settings-modal"));
  document.getElementById("tebak-settings-btn").addEventListener("click", () => openModal("settings-modal"));

  document.querySelectorAll(".modal-backdrop").forEach((backdrop) => {
    backdrop.addEventListener("click", (e) => {
      if (e.target === backdrop) closeModal(backdrop);
    });
  });

  document.querySelectorAll("[data-close-modal]").forEach((btn) => {
    btn.addEventListener("click", () => {
      closeModal(btn.closest(".modal-backdrop"));
    });
  });

  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape") {
      document.querySelectorAll(".modal-backdrop:not([hidden])").forEach(closeModal);
    }
  });

  document.getElementById("btn-read-howto").addEventListener("click", () => {
    speakText(
      "Cara bermain Edukids. Pertama, pilih Matematika untuk belajar berhitung dengan gambar buah. Kedua, pilih Tebak Tebakan untuk menebak hewan dan buah dari petunjuk Kiki!"
    );
    showToast("🔊 Kiki sedang membacakan cara bermain...");
  });

  // ---------- Profile & Avatar ----------
  const avatarImg = document.getElementById("hub-avatar-img");
  const avatarEmojiFallback = document.getElementById("hub-avatar-emoji");
  const hubStarBadge = document.getElementById("hub-star-badge");
  const playerNameInput = document.getElementById("player-name-input");

  function syncProfileUI() {
    if (hubStarBadge) hubStarBadge.textContent = state.stars;
    const progressStars = document.getElementById("profile-total-stars");
    const progressGames = document.getElementById("profile-games-played");
    if (progressStars) progressStars.textContent = "⭐ " + state.stars;
    if (progressGames) progressGames.textContent = state.gamesPlayed;
    if (playerNameInput) playerNameInput.value = state.playerName;

    if (avatarImg && avatarEmojiFallback) {
      if (state.avatar === "lion-img") {
        avatarImg.hidden = false;
        avatarEmojiFallback.hidden = true;
      } else {
        avatarImg.hidden = true;
        avatarEmojiFallback.hidden = false;
        avatarEmojiFallback.textContent = state.avatar;
      }
    }

    document.querySelectorAll(".avatar-choice").forEach((choice) => {
      choice.classList.toggle("selected", choice.getAttribute("data-avatar") === state.avatar);
    });
  }

  document.querySelectorAll(".avatar-choice").forEach((choice) => {
    choice.addEventListener("click", () => {
      sfxClick();
      document.querySelectorAll(".avatar-choice").forEach((c) => c.classList.remove("selected"));
      choice.classList.add("selected");
      state.avatar = choice.getAttribute("data-avatar");
    });
  });

  document.getElementById("btn-save-profile").addEventListener("click", () => {
    const val = playerNameInput.value.trim();
    state.playerName = val || "Teman Edukids";
    saveState();
    syncProfileUI();
    closeModal(document.getElementById("profile-modal"));
    sfxCorrect();
    showToast(`Profil disimpan untuk ${state.playerName}!`);
  });

  // ---------- Settings ----------
  const toggleSfx = document.getElementById("toggle-sfx");
  const toggleVoice = document.getElementById("toggle-voice");

  function syncSettingsUI() {
    toggleSfx.checked = state.sfxEnabled;
    toggleVoice.checked = state.voiceEnabled;
  }

  toggleSfx.addEventListener("change", () => {
    state.sfxEnabled = toggleSfx.checked;
    saveState();
    if (state.sfxEnabled) sfxClick();
  });

  toggleVoice.addEventListener("change", () => {
    state.voiceEnabled = toggleVoice.checked;
    saveState();
    if (!state.voiceEnabled && "speechSynthesis" in window) {
      window.speechSynthesis.cancel();
    } else {
      speakText("Suara pembaca aktif!");
    }
  });

  document.getElementById("btn-reset-progress").addEventListener("click", () => {
    state.stars = 0;
    state.gamesPlayed = 0;
    saveState();
    syncProfileUI();
    sfxClick();
    showToast("Bintang dan skor berhasil direset.");
  });

  // ---------- Contact Form ----------
  document.getElementById("contact-form").addEventListener("submit", (e) => {
    e.preventDefault();
    const status = document.getElementById("contact-status");
    const name = document.getElementById("contact-name").value.trim();
    status.textContent = `Terima kasih, ${name}! Pesanmu sudah diterima Edukids.`;
    sfxCorrect();
    e.target.reset();
  });

  // ---------- Game Card Triggers ----------
  const cardMath = document.getElementById("card-math");
  const cardTebak = document.getElementById("card-tebak");

  function bindCardStart(card, mode) {
    card.addEventListener("click", () => {
      if (mode === "tebak") {
        startTebakGame();
      } else {
        startMathGame();
      }
    });
    card.addEventListener("keydown", (e) => {
      if (e.key === "Enter" || e.key === " ") {
        e.preventDefault();
        if (mode === "tebak") {
          startTebakGame();
        } else {
          startMathGame();
        }
      }
    });
  }

  bindCardStart(cardMath, "math");
  bindCardStart(cardTebak, "tebak");

  // ---------- Mini-Game 1: Matematika (Teal Sunburst — 10 Soal Campuran SD) ----------
  const mathProgressText = document.getElementById("math-progress-text");
  const mathProgressFill = document.getElementById("math-progress-fill");
  const mathStage = document.getElementById("math-stage");
  const mathEquationCard = document.getElementById("math-equation-card");
  const mathEquationText = document.getElementById("math-equation-text");
  const mathHintBtn = document.getElementById("math-hint-btn");
  const mathSpeakBtn = document.getElementById("math-speak-btn");
  const mathHintPill = document.getElementById("math-hint-pill");
  const mathBanner = document.getElementById("math-banner");
  const mathBottomZone = document.getElementById("math-bottom-zone");
  const mathOptionsGrid = document.getElementById("math-options-grid");
  const mathFinishWrap = document.getElementById("math-finish-wrap");

  // Exact 10 mixed questions from Latihan Soal Matematika Kelas 1–3 SD
  const mathBank = [
    { a: 5, op: "+", b: 3, answer: 8, label: "Penjumlahan", hint: "Mulai dari 5, lalu hitung maju 3 langkah: 🍎🍎🍎🍎🍎 + 🍎🍎🍎" },
    { a: 9, op: "−", b: 4, answer: 5, label: "Pengurangan", hint: "Punya 9 apel lalu diambil 4 apel. Hitung sisa jarimu ya!" },
    { a: 2, op: "×", b: 3, answer: 6, label: "Perkalian", hint: "Artinya 2 kelompok isi 3: 🍎🍎🍎  +  🍎🍎🍎" },
    { a: 8, op: "÷", b: 2, answer: 4, label: "Pembagian", hint: "Bagi 8 permen sama rata ke 2 teman!" },
    { a: 7, op: "+", b: 5, answer: 12, label: "Penjumlahan", hint: "Simpan 7 di kepala, lalu hitung maju 5 jari!" },
    { a: 10, op: "−", b: 6, answer: 4, label: "Pengurangan", hint: "Punya 10 jari lalu tekuk 6 jari. Sisa berapa?" },
    { a: 3, op: "×", b: 3, answer: 9, label: "Perkalian", hint: "Artinya 3 kelompok isi 3: ⭐⭐⭐  +  ⭐⭐⭐  +  ⭐⭐⭐" },
    { a: 10, op: "÷", b: 2, answer: 5, label: "Pembagian", hint: "Bagi 10 apel sama rata ke 2 keranjang!" },
    { a: 6, op: "+", b: 4, answer: 10, label: "Penjumlahan", hint: "Simpan 6 di kepala, lalu hitung maju 4 jari!" },
    { a: 15, op: "−", b: 5, answer: 10, label: "Pengurangan", hint: "Hitung mundur 5 langkah dari 15!" }
  ];

  let activeMath = {
    questions: [],
    index: 0,
    score: 0,
    locked: false
  };

  function shuffle(arr) {
    const copy = arr.slice();
    for (let i = copy.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      const tmp = copy[i];
      copy[i] = copy[j];
      copy[j] = tmp;
    }
    return copy;
  }

  function buildMathOptions(answer) {
    const opts = new Set([answer]);
    const offsets = [-3, -2, -1, 1, 2, 3, 4];
    for (const off of shuffle(offsets)) {
      if (opts.size >= 4) break;
      const candidate = answer + off;
      if (candidate >= 0) opts.add(candidate);
    }
    let fallback = answer + 1;
    while (opts.size < 4) {
      opts.add(fallback++);
    }
    return shuffle(Array.from(opts));
  }

  function spokenMathText(q) {
    const opWord =
      q.op === "+" ? "ditambah" :
      q.op === "−" ? "dikurangi" :
      q.op === "×" ? "dikali" :
      "dibagi";
    return `Berapa ${q.a} ${opWord} ${q.b}?`;
  }

  function startMathGame() {
    clearTimeout(mathAdvanceTimer);
    sfxStart();

    activeMath = {
      questions: shuffle(mathBank).map((q) => Object.assign({}, q, { options: buildMathOptions(q.answer) })),
      index: 0,
      score: 0,
      locked: false
    };

    mathStage.hidden = false;
    mathBanner.hidden = false;
    mathBottomZone.hidden = false;
    mathFinishWrap.hidden = true;

    showView("game");
    renderMathQuestion();
  }

  function renderMathQuestion() {
    clearTimeout(mathAdvanceTimer);
    activeMath.locked = false;

    const total = activeMath.questions.length;
    const q = activeMath.questions[activeMath.index];
    const currentNum = activeMath.index + 1;

    mathProgressText.textContent = `Soal ${currentNum} dari ${total}`;
    mathProgressFill.style.width = `${(currentNum / total) * 100}%`;

    mathEquationCard.classList.remove("is-correct");
    mathEquationText.textContent = `${q.a} ${q.op} ${q.b} = ?`;

    mathHintPill.hidden = true;
    mathHintPill.textContent = `💡 ${q.label}: ${q.hint}`;

    mathBanner.className = "tebak-banner";
    mathBanner.textContent = "SILAHKAN PILIH JAWABAN!";

    mathOptionsGrid.innerHTML = "";
    q.options.forEach((val) => {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "tebak-opt-btn";
      btn.textContent = String(val);
      btn.addEventListener("click", () => handleMathAnswer(val, btn, q));
      mathOptionsGrid.appendChild(btn);
    });

    speakText(spokenMathText(q));
  }

  mathHintBtn.addEventListener("click", () => {
    const q = activeMath.questions[activeMath.index];
    if (!q || currentView !== "game") return;
    mathHintPill.hidden = false;
    sfxClick();
    speakText(q.hint.replace(/[\u{1F300}-\u{1FAFF}⭐]/gu, ""));
  });

  mathSpeakBtn.addEventListener("click", () => {
    const q = activeMath.questions[activeMath.index];
    if (!q || currentView !== "game") return;
    speakText(spokenMathText(q));
  });

  function handleMathAnswer(selectedVal, clickedBtn, q) {
    if (activeMath.locked) return;

    if (selectedVal === q.answer) {
      activeMath.locked = true;
      activeMath.score += 1;
      clickedBtn.classList.add("is-correct");
      mathOptionsGrid.querySelectorAll(".tebak-opt-btn").forEach((b) => (b.disabled = true));

      mathEquationCard.classList.add("is-correct");
      mathEquationText.textContent = `${q.a} ${q.op} ${q.b} = ${q.answer}`;

      mathBanner.className = "tebak-banner is-correct";
      mathBanner.textContent = `YEAY BENAR! JAWABANNYA ${q.answer}!`;
      sfxCorrect();
      speakText(`Hebat! Benar sekali, jawabannya ${q.answer}!`);
      launchConfetti(18);

      mathAdvanceTimer = setTimeout(() => {
        if (currentView !== "game") return;
        activeMath.index += 1;
        if (activeMath.index >= activeMath.questions.length) {
          finishMathRound();
        } else {
          renderMathQuestion();
        }
      }, 1650);
    } else {
      clickedBtn.classList.add("is-wrong");
      clickedBtn.disabled = true;
      mathBanner.className = "tebak-banner is-wrong";
      mathBanner.textContent = "BELUM TEPAT, YUK COBA LAGI!";
      sfxWrong();
      speakText("Belum tepat, yuk coba lagi!");
    }
  }

  function finishMathRound() {
    const total = activeMath.questions.length;
    state.stars += activeMath.score;
    state.gamesPlayed += 1;
    saveState();
    syncProfileUI();

    sfxWin();
    launchConfetti(54);

    mathProgressText.textContent = `Selesai! ${total} dari ${total}`;
    mathProgressFill.style.width = "100%";

    mathStage.hidden = true;
    mathBanner.hidden = true;
    mathBottomZone.hidden = true;

    mathFinishWrap.hidden = false;
    mathFinishWrap.innerHTML = `
      <div class="result-card">
        <div class="result-emoji">🏆</div>
        <h2 class="result-title">Luar Biasa, ${escapeHtml(state.playerName)}!</h2>
        <p class="result-stars">Kamu dapat ⭐ ${activeMath.score} dari ${total} bintang!</p>
        <p class="result-sub">Semua soal Matematika berhasil diselesaikan!</p>
        <div class="result-actions">
          <button type="button" class="btn-solid-green" id="btn-math-again">Main Lagi 🔄</button>
          <button type="button" class="btn-soft-blue" id="btn-math-hub">🏠 Beranda Game</button>
        </div>
      </div>
    `;

    speakText(`Luar biasa! Semua soal matematika selesai! Kamu dapat ${activeMath.score} bintang!`);

    document.getElementById("btn-math-again").addEventListener("click", () => startMathGame());
    document.getElementById("btn-math-hub").addEventListener("click", () => {
      sfxClick();
      showView("learning");
    });
  }

  // ---------- Mini-Game 2: Tebak-tebakan (10 Soal Random sesuai PRD) ----------
  const tebakProgressText = document.getElementById("tebak-progress-text");
  const tebakProgressFill = document.getElementById("tebak-progress-fill");
  const tebakStage = document.getElementById("tebak-stage");
  const tebakFoxImg = document.getElementById("tebak-fox-img");
  const tebakRevealWrap = document.getElementById("tebak-reveal-wrap");
  const tebakClueText = document.getElementById("tebak-clue-text");
  const tebakHintBtn = document.getElementById("tebak-hint-btn");
  const tebakSpeakBtn = document.getElementById("tebak-speak-btn");
  const tebakHintPill = document.getElementById("tebak-hint-pill");
  const tebakBanner = document.getElementById("tebak-banner");
  const tebakBottomZone = document.getElementById("tebak-bottom-zone");
  const tebakOptionsGrid = document.getElementById("tebak-options-grid");
  const tebakFinishWrap = document.getElementById("tebak-finish-wrap");

  // Crisp kawaii storybook vector art (matched to #FEFBEA cream card & warm #5E3A28 outlines)
  const revealSvgMap = {
    gajah: `
      <svg viewBox="0 0 360 220" xmlns="http://www.w3.org/2000/svg" aria-label="Gambar Gajah">
        <rect width="360" height="220" rx="16" fill="#FEFBEA"/>
        <!-- Soft sparkles -->
        <path d="M68 58l4 9 9 4-9 4-4 9-4-9-9-4 9-4z" fill="#FFD94A"/>
        <path d="M294 52l3 8 8 3-8 3-3 8-3-8-8-3 8-3z" fill="#7AD4F5"/>
        <!-- Tail -->
        <path d="M230 156c18 2 26-4 28-14" stroke="#5E6E82" stroke-width="5" fill="none" stroke-linecap="round"/>
        <path d="M258 140c-4-10 8-14 12-6s-4 12-12 6z" fill="#7D93AE" stroke="#5E6E82" stroke-width="3"/>
        <!-- Ears -->
        <ellipse cx="122" cy="96" rx="40" ry="44" fill="#AFC4DC" stroke="#5E6E82" stroke-width="4.5"/>
        <ellipse cx="122" cy="98" rx="26" ry="30" fill="#F8B0C2"/>
        <ellipse cx="238" cy="96" rx="40" ry="44" fill="#AFC4DC" stroke="#5E6E82" stroke-width="4.5"/>
        <ellipse cx="238" cy="98" rx="26" ry="30" fill="#F8B0C2"/>
        <!-- Ground shadow -->
        <ellipse cx="180" cy="196" rx="68" ry="10" fill="#EAE6CE"/>
        <!-- Legs -->
        <rect x="136" y="156" width="32" height="38" rx="12" fill="#AFC4DC" stroke="#5E6E82" stroke-width="4.5"/>
        <rect x="192" y="156" width="32" height="38" rx="12" fill="#AFC4DC" stroke="#5E6E82" stroke-width="4.5"/>
        <!-- Toenails -->
        <path d="M142 192a5 5 0 0 1 10 0M152 192a5 5 0 0 1 10 0M198 192a5 5 0 0 1 10 0M208 192a5 5 0 0 1 10 0" fill="#E9F1FA" stroke="#5E6E82" stroke-width="2.5"/>
        <!-- Body -->
        <ellipse cx="180" cy="148" rx="54" ry="42" fill="#AFC4DC" stroke="#5E6E82" stroke-width="4.5"/>
        <ellipse cx="180" cy="154" rx="34" ry="28" fill="#D5E3F2"/>
        <!-- Head -->
        <circle cx="180" cy="92" r="46" fill="#AFC4DC" stroke="#5E6E82" stroke-width="4.5"/>
        <path d="M174 48c2-8 10-8 10-2 4-6 12-4 10 4" fill="#AFC4DC" stroke="#5E6E82" stroke-width="3.5" stroke-linecap="round"/>
        <!-- Eyes & cheeks -->
        <circle cx="162" cy="84" r="5.5" fill="#3D261C"/>
        <circle cx="198" cy="84" r="5.5" fill="#3D261C"/>
        <circle cx="164" cy="82" r="2" fill="#FFFFFF"/>
        <circle cx="200" cy="82" r="2" fill="#FFFFFF"/>
        <ellipse cx="148" cy="96" rx="8" ry="5" fill="#FF9FA8" opacity="0.8"/>
        <ellipse cx="212" cy="96" rx="8" ry="5" fill="#FF9FA8" opacity="0.8"/>
        <!-- Cute smile -->
        <path d="M176 112c8 10 22 4 20-6" stroke="#5E6E82" stroke-width="3.5" fill="none" stroke-linecap="round"/>
        <!-- Curved trunk -->
        <path d="M172 98c-6 26-26 30-42 18-8-6-16-2-12 6 8 16 42 20 60 0 8-8 10-18 10-24" fill="#AFC4DC" stroke="#5E6E82" stroke-width="4.5" stroke-linecap="round" stroke-linejoin="round"/>
        <path d="M148 118c4-4 8-2 10 2M158 112c4-4 8-2 10 2" stroke="#7D93AE" stroke-width="2.5" fill="none" stroke-linecap="round"/>
      </svg>
    `,
    ayam: `
      <svg viewBox="0 0 360 220" xmlns="http://www.w3.org/2000/svg" aria-label="Gambar Ayam Jago">
        <rect width="360" height="220" rx="16" fill="#FEFBEA"/>
        <!-- Morning sun -->
        <circle cx="290" cy="54" r="24" fill="#FFD94A" stroke="#F0A500" stroke-width="3"/>
        <path d="M290 18v8M290 82v8M254 54h8M318 54h8M265 29l6 6M309 73l6 6M315 29l-6 6M271 73l-6 6" stroke="#F5B400" stroke-width="3" stroke-linecap="round"/>
        <!-- Music notes -->
        <path d="M78 58v-24l18-5v22" stroke="#FF7A24" stroke-width="3.5" fill="none" stroke-linecap="round"/>
        <circle cx="74" cy="58" r="6" fill="#FF7A24"/>
        <circle cx="92" cy="51" r="6" fill="#FF7A24"/>
        <!-- Tail feathers -->
        <path d="M128 128c-36-22-46-54-22-66 16-8 32 10 38 36z" fill="#2A8C82" stroke="#5E3A28" stroke-width="4" stroke-linejoin="round"/>
        <path d="M132 142c-44-4-62-28-46-46 12-14 34 2 48 24z" fill="#F39C2E" stroke="#5E3A28" stroke-width="4" stroke-linejoin="round"/>
        <path d="M134 152c-36 8-54-2-48-20 6-14 26-8 46 8z" fill="#E85A3F" stroke="#5E3A28" stroke-width="4" stroke-linejoin="round"/>
        <!-- Legs -->
        <path d="M168 168v24M168 192l-12 6M168 192l10 6M200 168v24M200 192l-10 6M200 192l12 6" stroke="#E69A22" stroke-width="6" stroke-linecap="round" stroke-linejoin="round"/>
        <!-- Body -->
        <ellipse cx="182" cy="138" rx="52" ry="42" fill="#FFF2D6" stroke="#5E3A28" stroke-width="4.5"/>
        <!-- Head & Neck -->
        <circle cx="208" cy="92" r="32" fill="#FFF2D6" stroke="#5E3A28" stroke-width="4.5"/>
        <!-- Wing -->
        <path d="M150 128c14-14 42-10 50 12-12 18-38 22-52 8-4-6-4-14 2-20z" fill="#F6B247" stroke="#5E3A28" stroke-width="4"/>
        <!-- Red comb -->
        <path d="M186 68c-4-14 10-20 16-8 4-14 18-14 20 0 6-8 16 0 10 12" fill="#EE4B4B" stroke="#5E3A28" stroke-width="4" stroke-linejoin="round"/>
        <!-- Wattle -->
        <ellipse cx="234" cy="108" rx="7" ry="11" fill="#EE4B4B" stroke="#5E3A28" stroke-width="3.5"/>
        <!-- Beak -->
        <path d="M236 90l22 7-22 10z" fill="#FFB324" stroke="#5E3A28" stroke-width="3.8" stroke-linejoin="round"/>
        <!-- Eye & Cheek -->
        <circle cx="218" cy="88" r="5" fill="#3D261C"/>
        <circle cx="220" cy="86" r="1.8" fill="#FFFFFF"/>
        <ellipse cx="210" cy="101" rx="7" ry="4.5" fill="#FF9FA8" opacity="0.8"/>
      </svg>
    `,
    semangka: `
      <svg viewBox="0 0 360 220" xmlns="http://www.w3.org/2000/svg" aria-label="Gambar Semangka">
        <rect width="360" height="220" rx="16" fill="#FEFBEA"/>
        <!-- Sparkles -->
        <path d="M68 58l4 10 10 4-10 4-4 10-4-10-10-4 10-4z" fill="#FFE066"/>
        <path d="M294 48l3 8 8 3-8 3-3 8-3-8-8-3 8-3z" fill="#7CE0B5"/>
        <!-- Whole watermelon behind -->
        <circle cx="132" cy="118" r="64" fill="#3EB34F" stroke="#5E3A28" stroke-width="4.5"/>
        <path d="M100 62c14 26 14 86 0 112M132 54c16 32 16 96 0 128M164 62c-12 26-12 86 0 112" stroke="#1F7A33" stroke-width="8" fill="none" stroke-linecap="round"/>
        <ellipse cx="110" cy="88" rx="10" ry="6" transform="rotate(-32 110 88)" fill="#8CE594" opacity="0.65"/>
        <!-- Cute Slice -->
        <g transform="translate(152 84) rotate(-8)">
          <path d="M0 44c0 54 46 86 96 86s96-32 96-86z" fill="#2DA644" stroke="#5E3A28" stroke-width="4.5" stroke-linejoin="round"/>
          <path d="M12 44c0 46 38 72 84 72s84-26 84-72z" fill="#E8F9D4"/>
          <path d="M22 44c0 39 32 62 74 62s74-23 74-62z" fill="#FF5468" stroke="#5E3A28" stroke-width="2.5"/>
          <!-- Seeds -->
          <ellipse cx="58" cy="64" rx="4" ry="6" fill="#3D261C" transform="rotate(-18 58 64)"/>
          <ellipse cx="136" cy="64" rx="4" ry="6" fill="#3D261C" transform="rotate(18 136 64)"/>
          <ellipse cx="78" cy="92" rx="3.5" ry="5.5" fill="#3D261C"/>
          <ellipse cx="114" cy="92" rx="3.5" ry="5.5" fill="#3D261C"/>
          <!-- Smiling face -->
          <circle cx="80" cy="66" r="4.5" fill="#3D261C"/>
          <circle cx="112" cy="66" r="4.5" fill="#3D261C"/>
          <circle cx="81.5" cy="64.5" r="1.6" fill="#FFFFFF"/>
          <circle cx="113.5" cy="64.5" r="1.6" fill="#FFFFFF"/>
          <path d="M89 74c3 6 11 6 14 0" stroke="#3D261C" stroke-width="3.5" stroke-linecap="round" fill="none"/>
          <ellipse cx="68" cy="76" rx="6" ry="3.8" fill="#FFB3BE" opacity="0.8"/>
          <ellipse cx="124" cy="76" rx="6" ry="3.8" fill="#FFB3BE" opacity="0.8"/>
        </g>
      </svg>
    `,
    jeruk: `
      <svg viewBox="0 0 360 220" xmlns="http://www.w3.org/2000/svg" aria-label="Gambar Jeruk">
        <rect width="360" height="220" rx="16" fill="#FEFBEA"/>
        <path d="M74 62l4 9 9 4-9 4-4 9-4-9-9-4 9-4z" fill="#FFD94A"/>
        <path d="M294 56l3 8 8 3-8 3-3 8-3-8-8-3 8-3z" fill="#FFAE52"/>
        <!-- Whole Orange -->
        <path d="M148 56c0-10 4-18 10-22" stroke="#6E442A" stroke-width="6" stroke-linecap="round"/>
        <path d="M152 50c18-18 42-12 42 4-18 14-36 10-42-4z" fill="#4EBA4B" stroke="#5E3A28" stroke-width="4" stroke-linejoin="round"/>
        <circle cx="146" cy="118" r="62" fill="#FF921F" stroke="#5E3A28" stroke-width="4.5"/>
        <ellipse cx="122" cy="88" rx="14" ry="8" transform="rotate(-32 122 88)" fill="#FFC46B" opacity="0.72"/>
        <!-- Smiling face on whole orange -->
        <circle cx="126" cy="114" r="5" fill="#3D261C"/>
        <circle cx="164" cy="114" r="5" fill="#3D261C"/>
        <circle cx="127.5" cy="112" r="1.8" fill="#FFFFFF"/>
        <circle cx="165.5" cy="112" r="1.8" fill="#FFFFFF"/>
        <path d="M137 125c4 8 14 8 18 0" stroke="#3D261C" stroke-width="3.8" stroke-linecap="round" fill="none"/>
        <ellipse cx="114" cy="126" rx="7" ry="4.5" fill="#FF6E6E" opacity="0.5"/>
        <ellipse cx="176" cy="126" rx="7" ry="4.5" fill="#FF6E6E" opacity="0.5"/>
        <!-- Halved Orange Slice -->
        <circle cx="238" cy="144" r="46" fill="#FF8C14" stroke="#5E3A28" stroke-width="4.5"/>
        <circle cx="238" cy="144" r="38" fill="#FFF7E2"/>
        <g fill="#FFA92B">
          <path d="M238 144l-24-22a33 33 0 0 1 24-11z"/>
          <path d="M238 144l6-33a33 33 0 0 1 24 14z"/>
          <path d="M238 144l32-12a33 33 0 0 1-3 28z"/>
          <path d="M238 144l24 23a33 33 0 0 1-24 10z"/>
          <path d="M238 144l-6 33a33 33 0 0 1-24-14z"/>
          <path d="M238 144l-32 11a33 33 0 0 1 4-28z"/>
        </g>
        <circle cx="238" cy="144" r="5" fill="#FFF7E2"/>
      </svg>
    `,
    guru: `
      <svg viewBox="0 0 360 220" xmlns="http://www.w3.org/2000/svg" aria-label="Gambar Guru">
        <rect width="360" height="220" rx="16" fill="#FEFBEA"/>
        <!-- Chalkboard -->
        <rect x="166" y="34" width="152" height="106" rx="10" fill="#2E7D5B" stroke="#8E5B37" stroke-width="8"/>
        <path d="M188 64h46M188 86h78M188 108h56" stroke="#FFFFFF" stroke-width="5" stroke-linecap="round" opacity="0.8"/>
        <circle cx="284" cy="70" r="10" stroke="#FFE066" stroke-width="3.5" fill="none"/>
        <path d="M276 112l10-16 10 16z" stroke="#FF9FA8" stroke-width="3.5" fill="none" stroke-linejoin="round"/>
        <!-- Teacher -->
        <path d="M74 202c2-46 24-66 56-66s54 20 56 66z" fill="#4BA3E3" stroke="#5E3A28" stroke-width="4.5" stroke-linejoin="round"/>
        <!-- Hijab / hair -->
        <path d="M84 96c0-32 22-50 46-50s46 18 46 50c0 22-6 40-14 48h-64c-8-8-14-26-14-48z" fill="#77BDF2" stroke="#5E3A28" stroke-width="4.5"/>
        <!-- Face -->
        <ellipse cx="130" cy="96" rx="30" ry="27" fill="#FFE0C2" stroke="#5E3A28" stroke-width="4"/>
        <!-- Glasses -->
        <circle cx="118" cy="94" r="9.5" fill="#FFFFFF" opacity="0.55" stroke="#5E3A28" stroke-width="3"/>
        <circle cx="142" cy="94" r="9.5" fill="#FFFFFF" opacity="0.55" stroke="#5E3A28" stroke-width="3"/>
        <path d="M127.5 94h5" stroke="#5E3A28" stroke-width="3"/>
        <circle cx="118" cy="94" r="3.4" fill="#3D261C"/>
        <circle cx="142" cy="94" r="3.4" fill="#3D261C"/>
        <ellipse cx="106" cy="105" rx="5.5" ry="3.2" fill="#FF9FA8" opacity="0.8"/>
        <ellipse cx="154" cy="105" rx="5.5" ry="3.2" fill="#FF9FA8" opacity="0.8"/>
        <path d="M122 108c4 6 12 6 16 0" stroke="#5E3A28" stroke-width="3.2" stroke-linecap="round" fill="none"/>
        <!-- Pointer stick -->
        <path d="M168 152l56-48" stroke="#A66A3F" stroke-width="6" stroke-linecap="round"/>
        <circle cx="166" cy="154" r="9" fill="#FFE0C2" stroke="#5E3A28" stroke-width="3.5"/>
      </svg>
    `,
    dokter: `
      <svg viewBox="0 0 360 220" xmlns="http://www.w3.org/2000/svg" aria-label="Gambar Dokter">
        <rect width="360" height="220" rx="16" fill="#FEFBEA"/>
        <!-- Medical Bag -->
        <rect x="234" y="128" width="74" height="58" rx="12" fill="#FFFFFF" stroke="#5E3A28" stroke-width="4.5"/>
        <path d="M256 128v-10c0-4 4-8 8-8h14c4 0 8 4 8 8v10" stroke="#5E3A28" stroke-width="4.5" fill="none"/>
        <path d="M271 142v30M256 157h30" stroke="#EF4B4B" stroke-width="9" stroke-linecap="round"/>
        <!-- Sparkles -->
        <path d="M74 52l4 9 9 4-9 4-4 9-4-9-9-4 9-4z" fill="#7AD4F5"/>
        <!-- Doctor Coat Body -->
        <path d="M100 204c4-48 26-72 62-72s58 24 62 72z" fill="#FFFFFF" stroke="#5E3A28" stroke-width="4.5"/>
        <!-- Inner teal shirt -->
        <path d="M144 134l18 44 18-44z" fill="#46B8B8" stroke="#5E3A28" stroke-width="3.5"/>
        <!-- Hair -->
        <path d="M120 82c0-28 20-46 42-46s42 18 42 46c0 12-4 20-10 24h-64c-6-4-10-12-10-24z" fill="#5A3928" stroke="#5E3A28" stroke-width="4"/>
        <!-- Face -->
        <ellipse cx="162" cy="92" rx="34" ry="30" fill="#FFE0C2" stroke="#5E3A28" stroke-width="4.2"/>
        <circle cx="148" cy="90" r="4.5" fill="#3D261C"/>
        <circle cx="176" cy="90" r="4.5" fill="#3D261C"/>
        <circle cx="149.5" cy="88.5" r="1.6" fill="#FFFFFF"/>
        <circle cx="177.5" cy="88.5" r="1.6" fill="#FFFFFF"/>
        <ellipse cx="138" cy="100" rx="6" ry="3.5" fill="#FF9FA8" opacity="0.8"/>
        <ellipse cx="186" cy="100" rx="6" ry="3.5" fill="#FF9FA8" opacity="0.8"/>
        <path d="M153 102c5 8 13 8 18 0" stroke="#5E3A28" stroke-width="3.5" stroke-linecap="round" fill="none"/>
        <!-- Stethoscope -->
        <path d="M136 128c-6 26 2 44 26 44s32-18 26-44" stroke="#2D5A88" stroke-width="6" fill="none" stroke-linecap="round"/>
        <circle cx="162" cy="176" r="10" fill="#C4D4E6" stroke="#2D5A88" stroke-width="4"/>
        <circle cx="162" cy="176" r="4" fill="#2D5A88"/>
      </svg>
    `,
    mata: `
      <svg viewBox="0 0 360 220" xmlns="http://www.w3.org/2000/svg" aria-label="Gambar Mata">
        <rect width="360" height="220" rx="16" fill="#FEFBEA"/>
        <!-- Little rainbow arc -->
        <path d="M132 58a48 48 0 0 1 96 0" stroke="#FF6B8A" stroke-width="7" fill="none" stroke-linecap="round"/>
        <path d="M142 58a38 38 0 0 1 76 0" stroke="#FFD94A" stroke-width="7" fill="none" stroke-linecap="round"/>
        <path d="M152 58a28 28 0 0 1 56 0" stroke="#62C7FF" stroke-width="7" fill="none" stroke-linecap="round"/>
        <!-- Sparkles -->
        <path d="M58 92l4 9 9 4-9 4-4 9-4-9-9-4 9-4z" fill="#FFD94A"/>
        <path d="M304 86l4 9 9 4-9 4-4 9-4-9-9-4 9-4z" fill="#FF9FA8"/>
        <!-- Left Eye -->
        <g transform="translate(110 132)">
          <path d="M-12-30l-8-14M10-36l-3-16M32-30l8-14" stroke="#5E3A28" stroke-width="4.5" stroke-linecap="round"/>
          <ellipse cx="0" cy="0" rx="54" ry="42" fill="#FFFFFF" stroke="#5E3A28" stroke-width="5"/>
          <circle cx="8" cy="2" r="24" fill="#4BA3E3" stroke="#2D5A88" stroke-width="3.5"/>
          <circle cx="10" cy="2" r="13" fill="#2A1F1D"/>
          <circle cx="2" cy="-8" r="7" fill="#FFFFFF"/>
          <circle cx="18" cy="10" r="3.5" fill="#FFFFFF"/>
        </g>
        <!-- Right Eye -->
        <g transform="translate(250 132)">
          <path d="M-32-30l-8-14M-10-36l3-16M12-30l8-14" stroke="#5E3A28" stroke-width="4.5" stroke-linecap="round"/>
          <ellipse cx="0" cy="0" rx="54" ry="42" fill="#FFFFFF" stroke="#5E3A28" stroke-width="5"/>
          <circle cx="-8" cy="2" r="24" fill="#4BA3E3" stroke="#2D5A88" stroke-width="3.5"/>
          <circle cx="-6" cy="2" r="13" fill="#2A1F1D"/>
          <circle cx="-14" cy="-8" r="7" fill="#FFFFFF"/>
          <circle cx="2" cy="10" r="3.5" fill="#FFFFFF"/>
        </g>
        <ellipse cx="52" cy="176" rx="14" ry="8" fill="#FF9FA8" opacity="0.65"/>
        <ellipse cx="308" cy="176" rx="14" ry="8" fill="#FF9FA8" opacity="0.65"/>
      </svg>
    `,
    telinga: `
      <svg viewBox="0 0 360 220" xmlns="http://www.w3.org/2000/svg" aria-label="Gambar Telinga">
        <rect width="360" height="220" rx="16" fill="#FEFBEA"/>
        <!-- Cute Ear -->
        <path d="M150 56c36-18 76 10 72 56-4 36-24 62-44 74-18 10-38 2-40-16-2-14 8-22 8-34s-14-20-16-38c-2-20 4-34 20-42z" fill="#FFCCA8" stroke="#5E3A28" stroke-width="5" stroke-linejoin="round"/>
        <path d="M162 82c22-8 38 10 34 34-4 20-16 32-24 40" stroke="#D98B62" stroke-width="5.5" fill="none" stroke-linecap="round"/>
        <path d="M166 104c10-2 16 10 10 22" stroke="#5E3A28" stroke-width="4" fill="none" stroke-linecap="round"/>
        <!-- Sound Waves -->
        <path d="M242 84c14 14 14 38 0 52" stroke="#4BA3E3" stroke-width="5.5" fill="none" stroke-linecap="round"/>
        <path d="M262 66c26 24 26 64 0 88" stroke="#7AD4F5" stroke-width="5.5" fill="none" stroke-linecap="round"/>
        <!-- Music Notes -->
        <g transform="translate(86 72)">
          <path d="M0 36V6l24-8v28" stroke="#FF6B8A" stroke-width="5" fill="none" stroke-linecap="round"/>
          <circle cx="-6" cy="36" r="8" fill="#FF6B8A"/>
          <circle cx="18" cy="26" r="8" fill="#FF6B8A"/>
        </g>
        <g transform="translate(278 36)">
          <path d="M0 24V0l14-4" stroke="#55BF33" stroke-width="4.5" fill="none" stroke-linecap="round"/>
          <circle cx="-5" cy="24" r="7" fill="#55BF33"/>
        </g>
        <path d="M84 156l4 9 9 4-9 4-4 9-4-9-9-4 9-4z" fill="#FFD94A"/>
      </svg>
    `
  };

  // Exact 10 PRD questions across Hewan, Buah, Profesi, and Pancaindra
  const tebakBank = [
    // A. Tebak Hewan
    {
      clue: "Aku memiliki belalai panjang dan tubuh yang besar. Siapakah aku?",
      hint: "Tubuhku berwarna abu-abu dan telingaku lebar!",
      answer: "Gajah",
      choices: ["Gajah", "Kelinci", "Ayam Jago", "Kucing"],
      media: { type: "svg", key: "gajah" }
    },
    {
      clue: "Aku suka makan wortel dan memiliki telinga panjang. Siapakah aku?",
      hint: "Aku suka melompat dan mirip dengan Kiki!",
      answer: "Kelinci",
      choices: ["Kelinci", "Gajah", "Ayam Jago", "Sapi"],
      media: { type: "img", src: "assets/kiki-bunny.png", alt: "Kelinci Kiki" }
    },
    {
      clue: "Aku bisa berkokok pada pagi hari. Siapakah aku?",
      hint: "Suaraku keras di pagi hari: Kukuruyuk!",
      answer: "Ayam Jago",
      choices: ["Ayam Jago", "Kelinci", "Gajah", "Bebek"],
      media: { type: "svg", key: "ayam" }
    },
    // B. Tebak Buah
    {
      clue: "Kulitku berwarna kuning, bentukku panjang, dan rasaku manis. Buah apakah aku?",
      hint: "Aku harus dikupas dulu sebelum dimakan!",
      answer: "Pisang",
      choices: ["Pisang", "Semangka", "Jeruk", "Apel"],
      media: { type: "img", src: "assets/reveal-pisang.jpg", alt: "Buah Pisang kuning" }
    },
    {
      clue: "Kulitku berwarna hijau, dagingku merah, dan banyak mengandung air. Buah apakah aku?",
      hint: "Segar sekali dimakan saat cuaca panas!",
      answer: "Semangka",
      choices: ["Semangka", "Pisang", "Jeruk", "Mangga"],
      media: { type: "svg", key: "semangka" }
    },
    {
      clue: "Aku berwarna oranye dan rasaku manis serta sedikit asam. Buah apakah aku?",
      hint: "Bentukku bulat dan kaya vitamin C!",
      answer: "Jeruk",
      choices: ["Jeruk", "Semangka", "Pisang", "Stroberi"],
      media: { type: "svg", key: "jeruk" }
    },
    // C. Tebak Profesi & Bagian Tubuh
    {
      clue: "Aku mengajar murid membaca, menulis, dan berhitung di sekolah. Siapakah aku?",
      hint: "Aku biasanya menulis pelajaran di papan tulis.",
      answer: "Guru",
      choices: ["Guru", "Dokter", "Polisi", "Koki"],
      media: { type: "svg", key: "guru" }
    },
    {
      clue: "Aku bertugas mengobati orang yang sedang sakit. Siapakah aku?",
      hint: "Aku memakai jas putih dan stetoskop!",
      answer: "Dokter",
      choices: ["Dokter", "Guru", "Petani", "Pilot"],
      media: { type: "svg", key: "dokter" }
    },
    {
      clue: "Aku digunakan untuk melihat benda dan warna. Apakah aku?",
      hint: "Jumlahku ada dua di atas hidungmu!",
      answer: "Mata",
      choices: ["Mata", "Telinga", "Hidung", "Mulut"],
      media: { type: "svg", key: "mata" }
    },
    {
      clue: "Aku digunakan untuk mendengar suara dan musik. Apakah aku?",
      hint: "Jumlahku ada dua di samping kiri dan kanan kepalamu!",
      answer: "Telinga",
      choices: ["Telinga", "Mata", "Tangan", "Kaki"],
      media: { type: "svg", key: "telinga" }
    }
  ];

  let activeTebak = {
    questions: [],
    index: 0,
    score: 0,
    locked: false
  };

  function startTebakGame() {
    clearTimeout(tebakAdvanceTimer);
    sfxStart();

    activeTebak = {
      questions: shuffle(tebakBank).map((q) => ({
        clue: q.clue,
        hint: q.hint,
        answer: q.answer,
        options: shuffle(q.choices),
        media: q.media
      })),
      index: 0,
      score: 0,
      locked: false
    };

    tebakStage.hidden = false;
    tebakBanner.hidden = false;
    tebakBottomZone.hidden = false;
    tebakFinishWrap.hidden = true;

    showView("tebak");
    renderTebakQuestion();
  }

  function renderTebakQuestion() {
    clearTimeout(tebakAdvanceTimer);
    activeTebak.locked = false;

    const total = activeTebak.questions.length;
    const q = activeTebak.questions[activeTebak.index];
    const currentNum = activeTebak.index + 1;

    // Header progress
    tebakProgressText.textContent = `Soal ${currentNum} dari ${total}`;
    tebakProgressFill.style.width = `${(currentNum / total) * 100}%`;

    // Always show thinking fox FIRST before answering (hide reveal image!)
    tebakFoxImg.hidden = false;
    tebakRevealWrap.hidden = true;
    tebakRevealWrap.innerHTML = "";

    // Clue text & hint reset
    tebakClueText.textContent = q.clue;
    tebakHintPill.hidden = true;
    tebakHintPill.textContent = `💡 Petunjuk: ${q.hint}`;

    // Yellow banner reset
    tebakBanner.className = "tebak-banner";
    tebakBanner.textContent = "SILAHKAN PILIH JAWABAN!";

    // Text-only 2x2 answer buttons (no emojis/images inside options)
    tebakOptionsGrid.innerHTML = "";
    q.options.forEach((optText) => {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "tebak-opt-btn";
      btn.textContent = optText;
      btn.addEventListener("click", () => handleTebakAnswer(optText, btn, q));
      tebakOptionsGrid.appendChild(btn);
    });

    speakText(q.clue);
  }

  tebakHintBtn.addEventListener("click", () => {
    const q = activeTebak.questions[activeTebak.index];
    if (!q || currentView !== "tebak") return;
    tebakHintPill.hidden = false;
    sfxClick();
    speakText(q.hint);
  });

  tebakSpeakBtn.addEventListener("click", () => {
    const q = activeTebak.questions[activeTebak.index];
    if (!q || currentView !== "tebak") return;
    speakText(q.clue);
  });

  function showTebakRevealMedia(q) {
    tebakFoxImg.hidden = true;
    if (q.media.type === "img") {
      tebakRevealWrap.innerHTML = `
        <img src="${q.media.src}" alt="${escapeHtml(q.media.alt)}">
        <span class="tebak-reveal-badge">✅ ${escapeHtml(q.answer)}!</span>
      `;
    } else {
      tebakRevealWrap.innerHTML = `
        ${revealSvgMap[q.media.key] || ""}
        <span class="tebak-reveal-badge">✅ ${escapeHtml(q.answer)}!</span>
      `;
    }
    tebakRevealWrap.hidden = false;
  }

  function handleTebakAnswer(selectedText, clickedBtn, q) {
    if (activeTebak.locked) return;

    if (selectedText === q.answer) {
      activeTebak.locked = true;
      activeTebak.score += 1;
      clickedBtn.classList.add("is-correct");
      tebakOptionsGrid.querySelectorAll(".tebak-opt-btn").forEach((b) => (b.disabled = true));

      // Reveal the answer picture now that the user answered correctly!
      showTebakRevealMedia(q);

      tebakBanner.className = "tebak-banner is-correct";
      tebakBanner.textContent = `YEAY BENAR! JAWABANNYA ${q.answer.toUpperCase()}!`;
      sfxCorrect();
      speakText(`Hebat! Benar sekali, ${q.answer}!`);
      launchConfetti(18);

      // Auto-advance straight to the next question after showing the reveal image
      tebakAdvanceTimer = setTimeout(() => {
        if (currentView !== "tebak") return;
        activeTebak.index += 1;
        if (activeTebak.index >= activeTebak.questions.length) {
          finishTebakRound();
        } else {
          renderTebakQuestion();
        }
      }, 2200);
    } else {
      // Wrong choice: keep thinking fox visible and let player keep trying until right!
      clickedBtn.classList.add("is-wrong");
      clickedBtn.disabled = true;
      tebakBanner.className = "tebak-banner is-wrong";
      tebakBanner.textContent = "BELUM TEPAT, YUK COBA LAGI!";
      sfxWrong();
      speakText("Belum tepat, yuk coba lagi!");
    }
  }

  function finishTebakRound() {
    const total = activeTebak.questions.length;
    state.stars += activeTebak.score;
    state.gamesPlayed += 1;
    saveState();
    syncProfileUI();

    sfxWin();
    launchConfetti(54);

    tebakProgressText.textContent = "Selesai! 10 dari 10";
    tebakProgressFill.style.width = "100%";

    tebakStage.hidden = true;
    tebakBanner.hidden = true;
    tebakBottomZone.hidden = true;

    tebakFinishWrap.hidden = false;
    tebakFinishWrap.innerHTML = `
      <div class="result-card">
        <div class="result-emoji">🏆</div>
        <h2 class="result-title">Luar Biasa, ${escapeHtml(state.playerName)}!</h2>
        <p class="result-stars">Kamu dapat ⭐ ${activeTebak.score} dari ${total} bintang!</p>
        <p class="result-sub">Semua soal Tebak-tebakan berhasil diselesaikan!</p>
        <div class="result-actions">
          <button type="button" class="btn-solid-green" id="btn-tebak-again">Main Lagi 🔄</button>
          <button type="button" class="btn-soft-blue" id="btn-tebak-hub">🏠 Beranda Game</button>
        </div>
      </div>
    `;

    speakText(`Luar biasa! Semua soal selesai! Kamu dapat ${activeTebak.score} bintang!`);

    document.getElementById("btn-tebak-again").addEventListener("click", () => startTebakGame());
    document.getElementById("btn-tebak-hub").addEventListener("click", () => {
      sfxClick();
      showView("learning");
    });
  }

  function escapeHtml(str) {
    const div = document.createElement("div");
    div.textContent = str;
    return div.innerHTML;
  }

  // ---------- Initialize ----------
  syncProfileUI();
  syncSettingsUI();

  if (window.location.hash === "#learning") {
    showView("learning", false);
  } else if (window.location.hash === "#math") {
    startMathGame();
  } else if (window.location.hash === "#tebak") {
    startTebakGame();
  } else {
    showView("home", false);
  }
})();
