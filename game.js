/**
 * Science Lab (G0378) — 2D Educational Chemistry Puzzle Game
 * Built with HTML5 Canvas, Vanilla JS, and Web Audio API.
 */

const canvas = document.getElementById("gameCanvas");
const ctx = canvas.getContext("2d");

// HUD & Modal Elements
const hudLevel = document.getElementById("hud-level");
const hudScore = document.getElementById("hud-score");
const hudMoves = document.getElementById("hud-moves");
const hudTimer = document.getElementById("hud-timer");
const hudProgress = document.getElementById("hud-progress");
const hudCompleted = document.getElementById("hud-completed");
const btnNotebook = document.getElementById("btn-notebook");
const btnLevels = document.getElementById("btn-levels");
const btnReset = document.getElementById("btn-reset");
const btnSound = document.getElementById("btn-sound");

const modalOverlay = document.getElementById("modal-overlay");
const modalStars = document.getElementById("modal-stars");
const modalTitle = document.getElementById("modal-title");
const modalEquation = document.getElementById("modal-equation");
const modalFact = document.getElementById("modal-fact");
const btnReplay = document.getElementById("btn-replay");
const btnNext = document.getElementById("btn-next");

const levelsOverlay = document.getElementById("levels-overlay");
const levelsGrid = document.getElementById("levels-grid");
const btnCloseLevels = document.getElementById("btn-close-levels");

const notebookOverlay = document.getElementById("notebook-overlay");
const notebookList = document.getElementById("notebook-list");
const btnCloseNotebook = document.getElementById("btn-close-notebook");
const guideTitle = document.getElementById("guide-title");
const guideStepCounter = document.getElementById("guide-step-counter");
const guideStepText = document.getElementById("guide-step-text");
const guideHintText = document.getElementById("guide-hint-text");
const btnPrevStep = document.getElementById("btn-prev-step");
const btnShowHint = document.getElementById("btn-show-hint");
const btnNextStep = document.getElementById("btn-next-step");

const menuOverlay = document.getElementById("menu-overlay");
const btnStartGame = document.getElementById("btn-start-game");
const btnInstructions = document.getElementById("btn-instructions");
const btnExitGame = document.getElementById("btn-exit-game");

const instructionsOverlay = document.getElementById("instructions-overlay");
const btnCloseInstructions = document.getElementById("btn-close-instructions");
const btnInstructionsBack = document.getElementById("btn-instructions-back");

// ============================================================================
// Web Audio Synthesizer (No external assets required)
// ============================================================================
class SoundFX {
  constructor() {
    this.enabled = true;
    this.ctx = null;
  }

  init() {
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (AudioCtx) this.ctx = new AudioCtx();
    }
    if (this.ctx && this.ctx.state === "suspended") {
      this.ctx.resume();
    }
  }

  playTone(freq, type = "sine", duration = 0.12, volume = 0.12) {
    if (!this.enabled) return;
    this.init();
    if (!this.ctx) return;

    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, this.ctx.currentTime);
    gain.gain.setValueAtTime(volume, this.ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, this.ctx.currentTime + duration);

    osc.connect(gain);
    gain.connect(this.ctx.destination);
    osc.start();
    osc.stop(this.ctx.currentTime + duration);
  }

  pickup() {
    this.playTone(420, "sine", 0.08, 0.1);
  }

  drop() {
    this.playTone(300, "triangle", 0.1, 0.12);
  }

  toggle() {
    this.playTone(540, "sine", 0.07, 0.09);
  }

  error() {
    this.playTone(170, "sawtooth", 0.18, 0.1);
  }

  success() {
    if (!this.enabled) return;
    [523.25, 659.25, 783.99, 1046.5].forEach((freq, i) => {
      setTimeout(() => this.playTone(freq, "triangle", 0.22, 0.12), i * 85);
    });
  }
}

const sfx = new SoundFX();

// ============================================================================
// Chemical Data & 8 Progressive Puzzle Levels
// ============================================================================
const ELEMENTS = {
  H2: { formula: "H₂", name: "Hydrogen", color: "#38bdf8", shape: "gas" },
  O2: { formula: "O₂", name: "Oxygen", color: "#fb7185", shape: "gas" },
  Na: { formula: "Na", name: "Sodium", color: "#e2e8f0", shape: "crystal" },
  Cl2: { formula: "Cl₂", name: "Chlorine", color: "#a3e635", shape: "tube" },
  C: { formula: "C", name: "Carbon", color: "#94a3b8", shape: "crystal" },
  N2: { formula: "N₂", name: "Nitrogen", color: "#818cf8", shape: "gas" },
  S: { formula: "S", name: "Sulfur", color: "#facc15", shape: "crystal" },
  H2O: { formula: "H₂O", name: "Water", color: "#0ea5e9", shape: "beaker" },
  CO2: { formula: "CO₂", name: "Carbon Dioxide", color: "#67e8f9", shape: "flask" },
};

const LEVELS = [
  {
    id: 1,
    title: "Synthesize Water",
    targetFormula: "H₂O",
    targetName: "Water",
    targetColor: "#0ea5e9",
    required: ["H2", "O2"],
    blockedSlots: [1, 3],
    requiresHeat: false,
    requiresCatalyst: false,
    shelf: ["H2", "O2", "C", "N2"],
    equation: "2H₂ + O₂  →  2H₂O",
    fact: "Hydrogen gas reacts with oxygen to form liquid water (H₂O)!",
    parMoves: 2,
  },
  {
    id: 2,
    title: "Dual Synthesis: Salt & Water",
    targetFormula: "NaCl",
    targetName: "Sodium Chloride",
    targetFormula2: "H₂O",
    targetName2: "Water",
    targetColor: "#38bdf8",
    required: ["Na", "Cl2", "H2", "O2"],
    hasMovingHazard: true,
    requiresHeat: false,
    requiresCatalyst: false,
    shelf: ["Na", "Cl2", "H2", "O2"],
    equation: "2Na + Cl₂ → 2NaCl   &   2H₂ + O₂ → 2H₂O",
    fact: "Simultaneous synthesis! Combining Na + Cl₂ yields table salt (NaCl), while H₂ + O₂ forms water (H₂O).",
    parMoves: 4,
  },
  {
    id: 3,
    title: "Form Carbon Dioxide",
    targetFormula: "CO₂",
    targetName: "Carbon Dioxide",
    targetColor: "#94a3b8",
    required: ["C", "O2"],
    requiresHeat: true,
    requiresCatalyst: false,
    shelf: ["C", "O2", "N2", "H2"],
    equation: "C + O₂  —(Heat)→  CO₂",
    fact: "Burning carbon in oxygen produces carbon dioxide (CO₂), a gas essential for plant photosynthesis.",
    parMoves: 3,
  },
  {
    id: 4,
    title: "Hydrochloric Acid",
    targetFormula: "HCl",
    targetName: "Hydrochloric Acid",
    targetColor: "#bef264",
    required: ["H2", "Cl2"],
    requiresHeat: false,
    requiresCatalyst: true,
    shelf: ["H2", "Cl2", "Na", "O2"],
    equation: "H₂ + Cl₂  —(Catalyst)→  2HCl",
    fact: "Hydrogen and chlorine react in the presence of UV light or a catalyst to form hydrogen chloride (HCl).",
    parMoves: 3,
  },
  {
    id: 5,
    title: "Synthesize Methane",
    targetFormula: "CH₄",
    targetName: "Methane",
    targetColor: "#34d399",
    required: ["C", "H2", "H2"],
    requiresHeat: true,
    requiresCatalyst: true,
    shelf: ["C", "H2", "O2", "Cl2"],
    equation: "C + 2H₂  —(Heat + Catalyst)→  CH₄",
    fact: "Methane (CH₄) is the simplest hydrocarbon and the primary component of natural gas.",
    parMoves: 5,
  },
  {
    id: 6,
    title: "Ammonia (Haber Process)",
    targetFormula: "NH₃",
    targetName: "Ammonia",
    targetColor: "#a78bfa",
    required: ["N2", "H2", "H2", "H2"],
    requiresHeat: true,
    requiresCatalyst: true,
    shelf: ["N2", "H2", "O2", "C"],
    equation: "N₂ + 3H₂  —(Heat + Catalyst)→  2NH₃",
    fact: "The Haber-Bosch process uses high heat and an iron catalyst to turn nitrogen and hydrogen into ammonia for fertilizers.",
    parMoves: 6,
  },
  {
    id: 7,
    title: "Sulfur Dioxide",
    targetFormula: "SO₂",
    targetName: "Sulfur Dioxide",
    targetColor: "#fde047",
    required: ["S", "O2"],
    requiresHeat: true,
    requiresCatalyst: false,
    shelf: ["S", "O2", "C", "N2"],
    equation: "S + O₂  —(Heat)→  SO₂",
    fact: "Burning yellow sulfur in oxygen produces pungent sulfur dioxide (SO₂), a key precursor to sulfuric acid.",
    parMoves: 3,
  },
  {
    id: 8,
    title: "Carbonic Acid",
    targetFormula: "H₂CO₃",
    targetName: "Carbonic Acid",
    targetColor: "#67e8f9",
    required: ["H2O", "CO2"],
    requiresHeat: false,
    requiresCatalyst: false,
    shelf: ["H2O", "CO2", "O2", "Na"],
    equation: "H₂O + CO₂  ⇌  H₂CO₃",
    fact: "Carbon dioxide dissolves in water to form weak carbonic acid (H₂CO₃), which gives sparkling water its fizz!",
    parMoves: 2,
  },
];

// ============================================================================
// Game State
// ============================================================================
const state = {
  levelIndex: 0,
  score: 0,
  moves: 0,
  completedLevels: new Set(),
  discoveredCompounds: new Map(),
  heatOn: false,
  catalystOn: false,
  slots: [null, null, null, null], // Up to 4 reactants in the reaction chamber
  dragging: null, // { key, x, y, offsetX, offsetY }
  particles: [],
  bubbles: [],
  statusMessage: "Drag elements into the Reaction Chamber!",
  statusColor: "#94a3b8",
  levelWon: false,
  levelLost: false,
  time: 0,
  timeLeft: 60,
  hazard: { x: 400, y: 120, vx: 170, r: 18 },
};

// Layout geometry (960 x 600 logical canvas)
const LAYOUT = {
  targetBox: { x: 40, y: 30, w: 240, h: 120 },
  chamber: { x: 320, y: 70, w: 400, h: 250 },
  burnerBtn: { x: 760, y: 90, w: 160, h: 64 },
  catalystBtn: { x: 760, y: 175, w: 160, h: 64 },
  reactBtn: { x: 760, y: 265, w: 160, h: 56 },
  shelfY: 420,
};

// ============================================================================
// Initialization & Level Management
// ============================================================================
function loadLevel(index) {
  state.levelIndex = index;
  state.moves = 0;
  state.timeLeft = 60;
  state.heatOn = false;
  state.catalystOn = false;
  state.slots = [null, null, null, null];
  state.dragging = null;
  state.levelWon = false;
  state.levelLost = false;

  const lvl = LEVELS[index];
  state.statusMessage =
    lvl.id === 1
      ? "Step 1: Click or drag H₂ and O₂ into the chamber. Step 2: Click MIX & REACT!"
      : `Goal: Synthesize ${lvl.targetName} (${lvl.targetFormula})`;
  state.statusColor = "#38bdf8";

  btnNext.style.display = "inline-block";
  modalOverlay.classList.add("hidden");
  updateHUD();
}

function updateHUD() {
  const lvl = LEVELS[state.levelIndex];
  const placedCount = state.slots.filter(Boolean).length;
  hudLevel.textContent = `${state.levelIndex + 1} / ${LEVELS.length}`;
  hudScore.textContent = state.score;
  hudMoves.textContent = state.moves;
  hudTimer.textContent = `${Math.ceil(state.timeLeft)}s`;
  hudProgress.textContent = `${placedCount}/${lvl.required.length}`;
  hudCompleted.textContent = `${state.completedLevels.size}/${LEVELS.length}`;
}

// ============================================================================
// Particle & Bubble Effects
// ============================================================================
function spawnParticles(x, y, color, count = 24) {
  for (let i = 0; i < count; i++) {
    const angle = Math.random() * Math.PI * 2;
    const speed = 1.5 + Math.random() * 4.5;
    state.particles.push({
      x,
      y,
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed - 1.5,
      radius: 3 + Math.random() * 4,
      color,
      life: 1,
    });
  }
}

function updateParticles(dt) {
  const lvl = LEVELS[state.levelIndex];
  if (lvl.hasMovingHazard && !state.levelWon && !state.levelLost) {
    // Smoothly varying horizontal + vertical wave pattern
    const speedScale = 1 + 0.35 * Math.sin(state.time * 1.4);
    state.hazard.x += state.hazard.vx * speedScale * dt;
    state.hazard.y = LAYOUT.chamber.y + LAYOUT.chamber.h / 2 + Math.sin(state.time * 3.2) * 42;
    const minX = LAYOUT.chamber.x + 28;
    const maxX = LAYOUT.chamber.x + LAYOUT.chamber.w - 28;
    if (state.hazard.x <= minX) {
      state.hazard.x = minX;
      state.hazard.vx = Math.abs(state.hazard.vx);
    } else if (state.hazard.x >= maxX) {
      state.hazard.x = maxX;
      state.hazard.vx = -Math.abs(state.hazard.vx);
    }
  }

  for (let i = state.particles.length - 1; i >= 0; i--) {
    const p = state.particles[i];
    p.x += p.vx;
    p.y += p.vy;
    p.vy += 0.08;
    p.life -= dt * 1.4;
    if (p.life <= 0) state.particles.splice(i, 1);
  }

  // Ambient bubbles in reaction chamber
  if (Math.random() < 0.15) {
    const filledCount = state.slots.filter(Boolean).length;
    if (filledCount > 0 || state.heatOn) {
      state.bubbles.push({
        x: LAYOUT.chamber.x + 60 + Math.random() * (LAYOUT.chamber.w - 120),
        y: LAYOUT.chamber.y + LAYOUT.chamber.h - 25,
        r: 2 + Math.random() * 4,
        vy: 0.8 + Math.random() * 1.4,
        alpha: 0.7,
      });
    }
  }

  for (let i = state.bubbles.length - 1; i >= 0; i--) {
    const b = state.bubbles[i];
    b.y -= b.vy;
    b.alpha -= 0.008;
    if (b.alpha <= 0 || b.y < LAYOUT.chamber.y + 40) {
      state.bubbles.splice(i, 1);
    }
  }
}

// ============================================================================
// Reaction Logic
// ============================================================================
function attemptReaction() {
  if (state.levelWon) return;

  const lvl = LEVELS[state.levelIndex];
  const placed = state.slots.filter(Boolean).sort();
  const required = [...lvl.required].sort();

  const elementsMatch =
    placed.length === required.length &&
    placed.every((val, idx) => val === required[idx]);

  if (!elementsMatch) {
    sfx.error();
    state.statusMessage = "Incorrect reactants! Check the target formula.";
    state.statusColor = "#fb7185";
    spawnParticles(
      LAYOUT.chamber.x + LAYOUT.chamber.w / 2,
      LAYOUT.chamber.y + LAYOUT.chamber.h / 2,
      "#fb7185",
      12
    );
    return;
  }

  if (lvl.requiresHeat && !state.heatOn) {
    sfx.error();
    state.statusMessage = "This reaction needs HEAT! Turn on the Bunsen Burner.";
    state.statusColor = "#fbbf24";
    return;
  }

  if (lvl.requiresCatalyst && !state.catalystOn) {
    sfx.error();
    state.statusMessage = "This reaction needs a CATALYST! Enable the Catalyst.";
    state.statusColor = "#a78bfa";
    return;
  }

  // Success!
  state.levelWon = true;
  sfx.success();
  spawnParticles(
    LAYOUT.chamber.x + LAYOUT.chamber.w / 2,
    LAYOUT.chamber.y + LAYOUT.chamber.h / 2,
    lvl.targetColor,
    45
  );

  const starsCount =
    state.moves <= lvl.parMoves ? 3 : state.moves <= lvl.parMoves + 2 ? 2 : 1;
  const points = starsCount * 100;
  state.score += points;
  state.statusMessage = `Success! +${points} pts — ${lvl.targetName} synthesized!`;
  state.statusColor = "#34d399";
  state.completedLevels.add(lvl.id);
  state.discoveredCompounds.set(lvl.targetFormula, {
    name: lvl.targetName,
    equation: lvl.equation,
    fact: lvl.fact,
  });

  updateHUD();

  setTimeout(() => {
    modalStars.textContent = "★".repeat(starsCount) + "☆".repeat(3 - starsCount);
    modalTitle.textContent = `${lvl.targetName} Synthesized!`;
    modalEquation.textContent = lvl.equation;
    modalFact.textContent = lvl.fact;
    btnNext.textContent =
      state.levelIndex < LEVELS.length - 1
        ? "Next Experiment →"
        : "Play Again ↻";
    modalOverlay.classList.remove("hidden");
  }, 550);
}

// ============================================================================
// Canvas Rendering
// ============================================================================
function drawRoundedRect(x, y, w, h, r, fill, stroke) {
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, r);
  if (fill) {
    ctx.fillStyle = fill;
    ctx.fill();
  }
  if (stroke) {
    ctx.strokeStyle = stroke;
    ctx.lineWidth = 2;
    ctx.stroke();
  }
}

function drawFlask(x, y, key, radius = 34, isGhost = false) {
  const el = ELEMENTS[key];
  ctx.save();
  if (isGhost) ctx.globalAlpha = 0.88;

  if (el.shape === "crystal") {
    // Hexagonal solid crystal representation
    ctx.beginPath();
    for (let i = 0; i < 6; i++) {
      const ang = (i * Math.PI) / 3 - Math.PI / 6;
      const px = x + Math.cos(ang) * radius;
      const py = y + Math.sin(ang) * radius;
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.closePath();
    ctx.fillStyle = el.color + "33";
    ctx.fill();
    ctx.lineWidth = 2.5;
    ctx.strokeStyle = el.color;
    ctx.stroke();
  } else if (el.shape === "beaker") {
    // Graduated beaker representation
    const w = radius * 1.6;
    const h = radius * 1.85;
    ctx.beginPath();
    ctx.roundRect(x - w / 2, y - h / 2, w, h, [3, 3, 8, 8]);
    ctx.fillStyle = "rgba(15, 23, 42, 0.85)";
    ctx.fill();
    ctx.lineWidth = 2.5;
    ctx.strokeStyle = el.color;
    ctx.stroke();
    ctx.fillStyle = el.color + "aa";
    ctx.beginPath();
    ctx.roundRect(x - w / 2 + 3, y, w - 6, h / 2 - 3, [0, 0, 6, 6]);
    ctx.fill();
  } else if (el.shape === "tube") {
    // Tall test tube representation
    const w = radius * 0.95;
    const h = radius * 2.0;
    ctx.beginPath();
    ctx.roundRect(x - w / 2, y - h / 2, w, h, [3, 3, w / 2, w / 2]);
    ctx.fillStyle = "rgba(15, 23, 42, 0.85)";
    ctx.fill();
    ctx.lineWidth = 2.5;
    ctx.strokeStyle = el.color;
    ctx.stroke();
    ctx.fillStyle = el.color + "aa";
    ctx.beginPath();
    ctx.roundRect(x - w / 2 + 3, y - 4, w - 6, h / 2, [0, 0, w / 2, w / 2]);
    ctx.fill();
  } else {
    // Flask neck & round-bottom glass body (for gas / flask)
    const neckW = radius * 0.48;
    const neckH = radius * 0.55;
    ctx.fillStyle = "rgba(226, 232, 240, 0.12)";
    ctx.strokeStyle = "rgba(226, 232, 240, 0.65)";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.rect(x - neckW / 2, y - radius - neckH + 6, neckW, neckH);
    ctx.fill();
    ctx.stroke();

    ctx.beginPath();
    ctx.roundRect(x - neckW * 0.68, y - radius - neckH + 2, neckW * 1.36, 6, 3);
    ctx.fillStyle = "rgba(226, 232, 240, 0.5)";
    ctx.fill();

    ctx.beginPath();
    ctx.arc(x, y, radius, 0, Math.PI * 2);
    ctx.fillStyle = "rgba(15, 23, 42, 0.82)";
    ctx.fill();
    ctx.lineWidth = 2.5;
    ctx.strokeStyle = el.color;
    ctx.stroke();

    const grad = ctx.createLinearGradient(x, y - 4, x, y + radius);
    grad.addColorStop(0, el.color + "aa");
    grad.addColorStop(1, el.color + "ee");
    ctx.beginPath();
    ctx.arc(x, y, radius - 4, 0.12 * Math.PI, 0.88 * Math.PI);
    ctx.closePath();
    ctx.fillStyle = grad;
    ctx.fill();

    ctx.beginPath();
    ctx.arc(x - radius * 0.35, y - radius * 0.35, radius * 0.22, 0, Math.PI * 2);
    ctx.fillStyle = "rgba(255, 255, 255, 0.22)";
    ctx.fill();
  }

  // Formula text
  ctx.fillStyle = "#ffffff";
  ctx.font = "bold 17px 'Segoe UI', sans-serif";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText(el.formula, x, y + 2);

  // Element name below
  ctx.fillStyle = "#cbd5e1";
  ctx.font = "600 12px 'Segoe UI', sans-serif";
  ctx.fillText(el.name, x, y + radius + 16);

  ctx.restore();
}

function getSlotPositions() {
  const { x, y, w, h } = LAYOUT.chamber;
  const startX = x + 65;
  const spacing = 90;
  const slotY = y + h / 2 + 10;
  return [0, 1, 2, 3].map((i) => ({ x: startX + i * spacing, y: slotY }));
}

function getShelfPositions() {
  const lvl = LEVELS[state.levelIndex];
  const count = lvl.shelf.length;
  const totalW = (count - 1) * 140;
  const startX = canvas.width / 2 - totalW / 2;
  return lvl.shelf.map((key, i) => ({
    key,
    x: startX + i * 140,
    y: LAYOUT.shelfY + 55,
  }));
}

function drawLabBackground() {
  // Deep dark blue laboratory wall gradient
  const wallGrad = ctx.createLinearGradient(0, 0, 0, canvas.height);
  wallGrad.addColorStop(0, "#060d1f");
  wallGrad.addColorStop(0.65, "#0d1b3a");
  wallGrad.addColorStop(1, "#071024");
  ctx.fillStyle = wallGrad;
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  // Subtle lab tile grid
  ctx.strokeStyle = "rgba(56, 189, 248, 0.06)";
  ctx.lineWidth = 1;
  for (let gx = 0; gx < canvas.width; gx += 48) {
    ctx.beginPath();
    ctx.moveTo(gx, 0);
    ctx.lineTo(gx, canvas.height);
    ctx.stroke();
  }
  for (let gy = 0; gy < canvas.height; gy += 48) {
    ctx.beginPath();
    ctx.moveTo(0, gy);
    ctx.lineTo(canvas.width, gy);
    ctx.stroke();
  }

  // Scientific Decoration: Wall Atom & Periodic Poster (top-right)
  drawRoundedRect(760, 18, 160, 56, 8, "rgba(15, 23, 42, 0.75)", "rgba(56, 189, 248, 0.25)");
  ctx.save();
  ctx.translate(790, 46);
  ctx.strokeStyle = "rgba(56, 189, 248, 0.6)";
  ctx.lineWidth = 1.5;
  for (let a = 0; a < 3; a++) {
    ctx.save();
    ctx.rotate((a * Math.PI) / 3);
    ctx.beginPath();
    ctx.ellipse(0, 0, 16, 6, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }
  ctx.beginPath();
  ctx.arc(0, 0, 3, 0, Math.PI * 2);
  ctx.fillStyle = "#38bdf8";
  ctx.fill();
  ctx.restore();
  ctx.fillStyle = "#94a3b8";
  ctx.font = "bold 11px 'Segoe UI', sans-serif";
  ctx.textAlign = "left";
  ctx.fillText("SCIENCE LAB", 816, 42);
  ctx.fillStyle = "#38bdf8";
  ctx.font = "10px 'Consolas', monospace";
  ctx.fillText("G0378 • H₂O • NaCl", 816, 58);

  // Decorative Test Tube Rack on the left
  const rackX = 52;
  const rackY = 205;
  drawRoundedRect(rackX, rackY + 82, 160, 14, 5, "#1e293b", "#475569");
  drawRoundedRect(rackX + 8, rackY + 28, 144, 8, 4, "#334155", null);
  const tubeColors = ["#38bdf8", "#fb7185", "#34d399", "#fbbf24", "#a78bfa"];
  tubeColors.forEach((col, i) => {
    const tx = rackX + 24 + i * 28;
    ctx.fillStyle = "rgba(226, 232, 240, 0.14)";
    ctx.strokeStyle = "rgba(226, 232, 240, 0.45)";
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.roundRect(tx - 7, rackY, 14, 82, [2, 2, 7, 7]);
    ctx.fill();
    ctx.stroke();

    // Colored liquid inside test tube
    ctx.fillStyle = col + "cc";
    ctx.beginPath();
    ctx.roundRect(tx - 5, rackY + 34 + (i % 2) * 10, 10, 46 - (i % 2) * 10, [0, 0, 5, 5]);
    ctx.fill();
  });

  // Decorative Graduated Beaker on the left bench
  const bx = 236;
  const by = 225;
  ctx.fillStyle = "rgba(226, 232, 240, 0.1)";
  ctx.strokeStyle = "rgba(226, 232, 240, 0.45)";
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.roundRect(bx, by, 44, 70, [2, 2, 6, 6]);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = "rgba(52, 211, 153, 0.65)";
  ctx.beginPath();
  ctx.roundRect(bx + 3, by + 28, 38, 39, [0, 0, 4, 4]);
  ctx.fill();
  ctx.strokeStyle = "rgba(255, 255, 255, 0.35)";
  for (let t = 1; t <= 4; t++) {
    ctx.beginPath();
    ctx.moveTo(bx + 6, by + t * 13);
    ctx.lineTo(bx + 15, by + t * 13);
    ctx.stroke();
  }

  // Experiment Table / Lab Bench Surface
  ctx.fillStyle = "#162033";
  ctx.fillRect(0, 390, canvas.width, 210);
  ctx.fillStyle = "#1e293b";
  ctx.fillRect(0, 390, canvas.width, 14);
  ctx.fillStyle = "rgba(56, 189, 248, 0.3)";
  ctx.fillRect(0, 390, canvas.width, 3);
}

function render() {
  ctx.clearRect(0, 0, canvas.width, canvas.height);
  drawLabBackground();

  const lvl = LEVELS[state.levelIndex];

  // 1. Target Molecule Card
  const tb = LAYOUT.targetBox;
  drawRoundedRect(tb.x, tb.y, tb.w, tb.h, 14, "rgba(19, 28, 49, 0.9)", "rgba(56, 189, 248, 0.35)");
  ctx.fillStyle = "#94a3b8";
  ctx.font = "bold 12px 'Segoe UI', sans-serif";
  ctx.textAlign = "left";
  ctx.fillText(lvl.targetFormula2 ? "DUAL TARGETS" : "TARGET COMPOUND", tb.x + 16, tb.y + 24);

  if (lvl.targetFormula2) {
    // Two separate target badges side-by-side
    drawRoundedRect(tb.x + 14, tb.y + 36, 98, 70, 10, "rgba(15, 23, 42, 0.85)", "rgba(56, 189, 248, 0.3)");
    drawRoundedRect(tb.x + 126, tb.y + 36, 98, 70, 10, "rgba(15, 23, 42, 0.85)", "rgba(52, 211, 153, 0.3)");

    ctx.fillStyle = lvl.targetColor;
    ctx.font = "bold 20px 'Segoe UI', sans-serif";
    ctx.fillText(lvl.targetFormula, tb.x + 24, tb.y + 64);
    ctx.fillStyle = "#cbd5e1";
    ctx.font = "11px 'Segoe UI', sans-serif";
    ctx.fillText(lvl.targetName, tb.x + 24, tb.y + 92);

    ctx.fillStyle = "#34d399";
    ctx.font = "bold 20px 'Segoe UI', sans-serif";
    ctx.fillText(lvl.targetFormula2, tb.x + 136, tb.y + 64);
    ctx.fillStyle = "#cbd5e1";
    ctx.font = "11px 'Segoe UI', sans-serif";
    ctx.fillText(lvl.targetName2, tb.x + 136, tb.y + 92);
  } else {
    ctx.fillStyle = lvl.targetColor;
    ctx.font = "bold 32px 'Segoe UI', sans-serif";
    ctx.fillText(lvl.targetFormula, tb.x + 16, tb.y + 64);

    ctx.fillStyle = "#f1f5f9";
    ctx.font = "14px 'Segoe UI', sans-serif";
    ctx.fillText(lvl.targetName, tb.x + 16, tb.y + 96);
  }

  // 2. Reaction Chamber
  const ch = LAYOUT.chamber;
  drawRoundedRect(ch.x, ch.y, ch.w, ch.h, 18, "rgba(15, 23, 42, 0.85)", "rgba(148, 163, 184, 0.3)");
  ctx.fillStyle = "#94a3b8";
  ctx.font = "bold 13px 'Segoe UI', sans-serif";
  ctx.textAlign = "center";
  ctx.fillText("REACTION CHAMBER (Click slot to remove)", ch.x + ch.w / 2, ch.y + 26);

  // Bunsen Burner flame under chamber if heatOn
  if (state.heatOn) {
    const flameX = ch.x + ch.w / 2;
    const flameY = ch.y + ch.h + 8;
    const flicker = Math.sin(state.time * 18) * 4;
    ctx.beginPath();
    ctx.moveTo(flameX - 24, flameY + 18);
    ctx.quadraticCurveTo(flameX, flameY - 22 + flicker, flameX + 24, flameY + 18);
    ctx.closePath();
    ctx.fillStyle = "rgba(251, 146, 60, 0.85)";
    ctx.fill();
  }

  // Slots inside chamber
  const slots = getSlotPositions();
  const blocked = lvl.blockedSlots || [];
  slots.forEach((pos, idx) => {
    const isBlocked = blocked.includes(idx);
    ctx.beginPath();
    ctx.arc(pos.x, pos.y, 34, 0, Math.PI * 2);
    ctx.strokeStyle = isBlocked ? "rgba(251, 113, 133, 0.55)" : "rgba(148, 163, 184, 0.3)";
    ctx.setLineDash(isBlocked ? [] : [5, 5]);
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.setLineDash([]);

    if (isBlocked) {
      ctx.fillStyle = "rgba(251, 113, 133, 0.14)";
      ctx.fill();
      ctx.fillStyle = "#fb7185";
      ctx.font = "bold 16px 'Segoe UI', sans-serif";
      ctx.textAlign = "center";
      ctx.fillText("🔒", pos.x, pos.y + 5);
    } else if (state.slots[idx]) {
      drawFlask(pos.x, pos.y, state.slots[idx], 32);
    } else {
      ctx.fillStyle = "rgba(148, 163, 184, 0.3)";
      ctx.font = "12px 'Segoe UI', sans-serif";
      ctx.textAlign = "center";
      ctx.fillText("+", pos.x, pos.y + 4);
    }
  });

  // Moving Hazard (Level 2)
  if (lvl.hasMovingHazard) {
    const hz = state.hazard;
    ctx.save();
    ctx.beginPath();
    ctx.arc(hz.x, hz.y, hz.r + Math.sin(state.time * 10) * 2, 0, Math.PI * 2);
    ctx.fillStyle = "rgba(251, 113, 133, 0.28)";
    ctx.fill();
    ctx.lineWidth = 2;
    ctx.strokeStyle = "#fb7185";
    ctx.stroke();
    ctx.fillStyle = "#fda4af";
    ctx.font = "bold 16px 'Segoe UI', sans-serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText("☢", hz.x, hz.y + 1);
    ctx.restore();
  }

  // Ambient bubbles
  state.bubbles.forEach((b) => {
    ctx.beginPath();
    ctx.arc(b.x, b.y, b.r, 0, Math.PI * 2);
    ctx.fillStyle = `rgba(56, 189, 248, ${b.alpha})`;
    ctx.fill();
  });

  // 3. Apparatus Controls (Heat, Catalyst, React!)
  const bb = LAYOUT.burnerBtn;
  drawRoundedRect(
    bb.x,
    bb.y,
    bb.w,
    bb.h,
    12,
    state.heatOn ? "rgba(249, 115, 22, 0.25)" : "rgba(30, 41, 59, 0.85)",
    state.heatOn ? "#fb923c" : "rgba(148, 163, 184, 0.25)"
  );
  ctx.fillStyle = state.heatOn ? "#fdba74" : "#cbd5e1";
  ctx.font = "bold 14px 'Segoe UI', sans-serif";
  ctx.textAlign = "center";
  ctx.fillText(`🔥 Heat: ${state.heatOn ? "ON" : "OFF"}`, bb.x + bb.w / 2, bb.y + 38);

  const cb = LAYOUT.catalystBtn;
  drawRoundedRect(
    cb.x,
    cb.y,
    cb.w,
    cb.h,
    12,
    state.catalystOn ? "rgba(167, 139, 250, 0.25)" : "rgba(30, 41, 59, 0.85)",
    state.catalystOn ? "#a78bfa" : "rgba(148, 163, 184, 0.25)"
  );
  ctx.fillStyle = state.catalystOn ? "#ddd6fe" : "#cbd5e1";
  ctx.fillText(`⚡ Catalyst: ${state.catalystOn ? "ON" : "OFF"}`, cb.x + cb.w / 2, cb.y + 38);

  const rb = LAYOUT.reactBtn;
  drawRoundedRect(rb.x, rb.y, rb.w, rb.h, 12, "#10b981", "#34d399");
  ctx.fillStyle = "#022c22";
  ctx.font = "bold 16px 'Segoe UI', sans-serif";
  ctx.fillText("MIX & REACT", rb.x + rb.w / 2, rb.y + 34);

  // 4. Status Banner
  ctx.fillStyle = state.statusColor;
  ctx.font = "600 15px 'Segoe UI', sans-serif";
  ctx.textAlign = "center";
  ctx.fillText(state.statusMessage, canvas.width / 2, 375);

  // 5. Element Shelf
  drawRoundedRect(40, LAYOUT.shelfY, canvas.width - 80, 145, 16, "rgba(19, 28, 49, 0.9)", "rgba(148, 163, 184, 0.2)");
  ctx.fillStyle = "#94a3b8";
  ctx.font = "bold 12px 'Segoe UI', sans-serif";
  ctx.textAlign = "left";
  ctx.fillText("ELEMENT SHELF (Click or drag into chamber)", 60, LAYOUT.shelfY + 24);

  const shelfItems = getShelfPositions();
  shelfItems.forEach((item) => {
    drawFlask(item.x, item.y, item.key, 34);
  });

  // 6. Dragging Flask
  if (state.dragging) {
    drawFlask(state.dragging.x, state.dragging.y, state.dragging.key, 36, true);
  }

  // 7. Particles
  state.particles.forEach((p) => {
    ctx.save();
    ctx.globalAlpha = Math.max(0, p.life);
    ctx.beginPath();
    ctx.arc(p.x, p.y, p.radius, 0, Math.PI * 2);
    ctx.fillStyle = p.color;
    ctx.fill();
    ctx.restore();
  });
}

// ============================================================================
// Input Handling (Mouse & Touch)
// ============================================================================
function getCanvasCoords(e) {
  const rect = canvas.getBoundingClientRect();
  const scaleX = canvas.width / rect.width;
  const scaleY = canvas.height / rect.height;
  const clientX = e.touches ? e.touches[0].clientX : e.clientX;
  const clientY = e.touches ? e.touches[0].clientY : e.clientY;
  return {
    x: (clientX - rect.left) * scaleX,
    y: (clientY - rect.top) * scaleY,
  };
}

function hitRect(x, y, r) {
  return x >= r.x && x <= r.x + r.w && y >= r.y && y <= r.y + r.h;
}

function onPointerDown(e) {
  if (state.levelWon) return;
  const { x, y } = getCanvasCoords(e);

  // Check Apparatus Buttons
  if (hitRect(x, y, LAYOUT.burnerBtn)) {
    state.heatOn = !state.heatOn;
    state.moves++;
    sfx.toggle();
    updateHUD();
    return;
  }
  if (hitRect(x, y, LAYOUT.catalystBtn)) {
    state.catalystOn = !state.catalystOn;
    state.moves++;
    sfx.toggle();
    updateHUD();
    return;
  }
  if (hitRect(x, y, LAYOUT.reactBtn)) {
    attemptReaction();
    return;
  }

  // Check Shelf Flasks (start drag or click)
  const shelfItems = getShelfPositions();
  for (const item of shelfItems) {
    if (Math.hypot(x - item.x, y - item.y) <= 38) {
      sfx.pickup();
      state.dragging = { key: item.key, x, y, startX: x, startY: y };
      return;
    }
  }

  // Check Chamber Slots (click to remove)
  const slots = getSlotPositions();
  for (let i = 0; i < slots.length; i++) {
    if (state.slots[i] && Math.hypot(x - slots[i].x, y - slots[i].y) <= 36) {
      state.slots[i] = null;
      sfx.toggle();
      return;
    }
  }
}

function onPointerMove(e) {
  if (!state.dragging) return;
  const { x, y } = getCanvasCoords(e);
  state.dragging.x = x;
  state.dragging.y = y;
}

function onPointerUp() {
  if (!state.dragging) return;
  const { key, x, y, startX, startY } = state.dragging;
  state.dragging = null;

  const isClick = Math.hypot(x - startX, y - startY) < 10;

  // Place in Reaction Chamber on click OR if dropped inside chamber
  if (isClick || hitRect(x, y, LAYOUT.chamber)) {
    const lvl = LEVELS[state.levelIndex];
    if (!isClick && lvl.hasMovingHazard && Math.hypot(x - state.hazard.x, y - state.hazard.y) <= state.hazard.r + 24) {
      sfx.error();
      state.statusMessage = "Watch out! Avoid the moving hazard when dropping!";
      state.statusColor = "#fb7185";
      spawnParticles(x, y, "#fb7185", 10);
      return;
    }
    const blocked = lvl.blockedSlots || [];
    const emptyIdx = state.slots.findIndex((s, idx) => s === null && !blocked.includes(idx));
    if (emptyIdx !== -1) {
      state.slots[emptyIdx] = key;
      state.moves++;
      sfx.drop();
      updateHUD();
    } else {
      sfx.error();
      state.statusMessage = "Chamber is full! Click a slot to remove an element.";
      state.statusColor = "#fbbf24";
    }
  }
}

canvas.addEventListener("mousedown", onPointerDown);
window.addEventListener("mousemove", onPointerMove);
window.addEventListener("mouseup", onPointerUp);

canvas.addEventListener("touchstart", (e) => {
  e.preventDefault();
  onPointerDown(e);
});
window.addEventListener("touchmove", (e) => {
  if (state.dragging) e.preventDefault();
  onPointerMove(e);
});
window.addEventListener("touchend", onPointerUp);

// ============================================================================
// UI Buttons & Modals
// ============================================================================
btnReset.addEventListener("click", () => {
  sfx.toggle();
  loadLevel(state.levelIndex);
});

btnSound.addEventListener("click", () => {
  sfx.enabled = !sfx.enabled;
  btnSound.textContent = sfx.enabled ? "🔊" : "🔇";
});

btnReplay.addEventListener("click", () => loadLevel(state.levelIndex));

btnNext.addEventListener("click", () => {
  const nextIdx = (state.levelIndex + 1) % LEVELS.length;
  loadLevel(nextIdx);
});

btnLevels.addEventListener("click", () => {
  levelsGrid.innerHTML = "";
  LEVELS.forEach((lvl, idx) => {
    const tile = document.createElement("div");
    tile.className = `level-tile ${state.completedLevels.has(lvl.id) ? "completed" : ""}`;
    tile.innerHTML = `
      <div class="lvl-num">Level ${lvl.id}</div>
      <div class="lvl-formula">${lvl.targetFormula}</div>
      <div class="lvl-name">${lvl.targetName}</div>
    `;
    tile.addEventListener("click", () => {
      levelsOverlay.classList.add("hidden");
      loadLevel(idx);
    });
    levelsGrid.appendChild(tile);
  });
  levelsOverlay.classList.remove("hidden");
});

btnCloseLevels.addEventListener("click", () => levelsOverlay.classList.add("hidden"));

let guideStepIndex = 0;

function getLevelGuideSteps(lvl) {
  const counts = {};
  lvl.required.forEach((k) => {
    counts[k] = (counts[k] || 0) + 1;
  });
  const materialsList = Object.entries(counts)
    .map(([k, n]) => `${n}× ${ELEMENTS[k].formula} (${ELEMENTS[k].name})`)
    .join(", ");

  const steps = [];
  let step1 = `Select or drag ${materialsList} from the Element Shelf into the Reaction Chamber.`;
  if (lvl.blockedSlots && lvl.blockedSlots.length) {
    step1 += ` Avoid the locked (🔒) slots.`;
  }
  if (lvl.hasMovingHazard) {
    step1 += ` Time your drops to avoid the moving ☢ hazard.`;
  }
  steps.push(step1);

  if (lvl.requiresHeat || lvl.requiresCatalyst) {
    const conds = [];
    if (lvl.requiresHeat) conds.push("🔥 Heat (press H or click Heat)");
    if (lvl.requiresCatalyst) conds.push("⚡ Catalyst (press C or click Catalyst)");
    steps.push(`Activate ${conds.join(" and ")} before mixing.`);
  }

  steps.push(`Click MIX & REACT (or press Enter/Space) to produce: ${lvl.equation}`);
  return steps;
}

function renderLevelGuide() {
  const lvl = LEVELS[state.levelIndex];
  const steps = getLevelGuideSteps(lvl);
  guideStepIndex = Math.max(0, Math.min(guideStepIndex, steps.length - 1));

  const doneBadge = state.completedLevels.has(lvl.id) ? " ✓ Completed" : "";
  guideTitle.textContent = `Level ${lvl.id}: ${lvl.title}${doneBadge}`;
  guideStepCounter.textContent = `Step ${guideStepIndex + 1} / ${steps.length}`;
  guideStepText.textContent = `${guideStepIndex + 1}. ${steps[guideStepIndex]}`;
  guideHintText.textContent = `Hint: ${lvl.fact}`;
  btnPrevStep.disabled = guideStepIndex === 0;
  btnNextStep.disabled = guideStepIndex === steps.length - 1;
}

btnPrevStep.addEventListener("click", () => {
  sfx.toggle();
  if (guideStepIndex > 0) {
    guideStepIndex--;
    renderLevelGuide();
  }
});

btnNextStep.addEventListener("click", () => {
  sfx.toggle();
  const steps = getLevelGuideSteps(LEVELS[state.levelIndex]);
  if (guideStepIndex < steps.length - 1) {
    guideStepIndex++;
    renderLevelGuide();
  }
});

btnShowHint.addEventListener("click", () => {
  sfx.toggle();
  guideHintText.classList.toggle("hidden");
});

btnNotebook.addEventListener("click", () => {
  guideStepIndex = 0;
  guideHintText.classList.add("hidden");
  renderLevelGuide();
  notebookList.innerHTML = "";
  if (state.discoveredCompounds.size === 0) {
    notebookList.innerHTML =
      "<p style='color:#94a3b8'>No compounds synthesized yet. Complete experiments to fill your Lab Notebook!</p>";
  } else {
    state.discoveredCompounds.forEach((info, formula) => {
      const item = document.createElement("div");
      item.className = "notebook-item";
      item.innerHTML = `
        <h3>${info.name} (${formula})</h3>
        <p><strong>Equation:</strong> ${info.equation}</p>
        <p>${info.fact}</p>
      `;
      notebookList.appendChild(item);
    });
  }
  notebookOverlay.classList.remove("hidden");
});

btnCloseNotebook.addEventListener("click", () => notebookOverlay.classList.add("hidden"));

// Keyboard Controls (1-4 select material, H heat, C catalyst, Enter/Space react, R reset, Esc close modals)
window.addEventListener("keydown", (e) => {
  if (e.key === "Escape") {
    levelsOverlay.classList.add("hidden");
    notebookOverlay.classList.add("hidden");
    instructionsOverlay.classList.add("hidden");
    return;
  }
  if (!menuOverlay.classList.contains("hidden")) {
    if (e.key === "Enter" || e.key === " ") {
      e.preventDefault();
      btnStartGame.click();
    }
    return;
  }
  if (!modalOverlay.classList.contains("hidden")) {
    if (e.key === "Enter" || e.key === " ") {
      e.preventDefault();
      btnNext.click();
    }
    return;
  }

  const key = e.key.toLowerCase();
  if (["1", "2", "3", "4"].includes(key)) {
    const idx = Number(key) - 1;
    const shelf = LEVELS[state.levelIndex].shelf;
    if (idx < shelf.length) {
      const blocked = LEVELS[state.levelIndex].blockedSlots || [];
      const emptyIdx = state.slots.findIndex((s, i) => s === null && !blocked.includes(i));
      if (emptyIdx !== -1) {
        state.slots[emptyIdx] = shelf[idx];
        state.moves++;
        sfx.drop();
        updateHUD();
      }
    }
  } else if (key === "h") {
    state.heatOn = !state.heatOn;
    state.moves++;
    sfx.toggle();
    updateHUD();
  } else if (key === "c") {
    state.catalystOn = !state.catalystOn;
    state.moves++;
    sfx.toggle();
    updateHUD();
  } else if (e.key === "Enter" || e.key === " ") {
    e.preventDefault();
    attemptReaction();
  } else if (key === "r") {
    sfx.toggle();
    loadLevel(state.levelIndex);
  }
});

btnStartGame.addEventListener("click", () => {
  sfx.toggle();
  menuOverlay.classList.add("hidden");
  loadLevel(state.levelIndex);
});

btnInstructions.addEventListener("click", () => {
  sfx.toggle();
  instructionsOverlay.classList.remove("hidden");
});

const closeInstructions = () => {
  sfx.toggle();
  instructionsOverlay.classList.add("hidden");
};
btnCloseInstructions.addEventListener("click", closeInstructions);
btnInstructionsBack.addEventListener("click", closeInstructions);

btnExitGame.addEventListener("click", () => {
  sfx.toggle();
  window.close();
  // Fallback if browser blocks window.close()
  menuOverlay.querySelector(".menu-subtitle").textContent =
    "You can now close this browser tab.";
});

// ============================================================================
// Main Loop
// ============================================================================
let lastTime = performance.now();
function loop(now) {
  const dt = Math.min(0.05, (now - lastTime) / 1000);
  lastTime = now;
  state.time += dt;

  updateParticles(dt);
  if (!state.levelWon && !state.levelLost && menuOverlay.classList.contains("hidden")) {
    state.timeLeft = Math.max(0, state.timeLeft - dt);
    hudTimer.textContent = `${Math.ceil(state.timeLeft)}s`;
    if (state.timeLeft <= 0) {
      state.levelLost = true;
      sfx.error();
      modalStars.textContent = "☆☆☆";
      modalTitle.textContent = "Time's Up! Experiment Failed";
      modalEquation.textContent = "Incomplete Reaction";
      modalFact.textContent = "The timer ran out before the target compound was synthesized. Click Replay to try again!";
      btnNext.style.display = "none";
      modalOverlay.classList.remove("hidden");
    }
  }
  render();
  requestAnimationFrame(loop);
}

loadLevel(0);
requestAnimationFrame(loop);
