(() => {
  'use strict';

  const PAPER_PRESETS = {
    vellum: {
      base: '#f2e5cb',
      mid: '#ebd9b5',
      edge: '#c8ab7b',
      speck: 'rgba(122, 86, 44, 0.08)',
      guide: 'rgba(110, 78, 42, 0.22)'
    },
    cotton: {
      base: '#faf6ee',
      mid: '#f3ede0',
      edge: '#d6ccb8',
      speck: 'rgba(130, 120, 102, 0.06)',
      guide: 'rgba(95, 92, 86, 0.2)'
    },
    sepia: {
      base: '#e4c794',
      mid: '#d7b479',
      edge: '#a67b42',
      speck: 'rgba(92, 54, 18, 0.1)',
      guide: 'rgba(84, 48, 16, 0.25)'
    },
    charcoal: {
      base: '#252321',
      mid: '#1e1c1a',
      edge: '#11100f',
      speck: 'rgba(255, 238, 204, 0.05)',
      guide: 'rgba(223, 180, 98, 0.26)'
    }
  };

  const state = {
    paper: 'vellum',
    bg: 'scriptorium',
    inkColor: '#3b2314',
    inkName: 'Walnut',
    tool: 'broad',
    nibSize: 14,
    nibAngle: 40,
    inkFlow: 0.92,
    guides: 'ruled',
    warmthOn: true,
    isDrawing: false,
    lastPoint: null,
    lastWidth: 4,
    history: [],
    historyIndex: -1,
    maxHistory: 30,
    captures: [],
    aperture: {
      active: true,
      opening: 0.46,
      renderOpening: 0.46,
      blades: 12,
      ringSpin: 0,
      renderRingSpin: 0,
      targetIndex: 0,
      constrainInk: true,
      moveFocus: false,
      isDraggingFocus: false,
      focusX: 0.5,
      renderFocusX: 0.5,
      focusY: 0.5,
      renderFocusY: 0.5,
      focusDepth: 0.85,
      renderFocusDepth: 0.85,
      shutterKick: 0
    }
  };

  const TARGETS = [
    { id: 'crest', name: 'Crest', x: 0.50, y: 0.50, baseX: 0.50, baseY: 0.50, scale: 1.15, reqFocus: 0.50 },
    { id: 'botanical', name: 'Botanical', x: 0.24, y: 0.30, baseX: 0.24, baseY: 0.30, scale: 0.92, reqFocus: 0.60 },
    { id: 'owl', name: 'Owl', x: 0.76, y: 0.32, baseX: 0.76, baseY: 0.32, scale: 0.96, reqFocus: 0.68 },
    { id: 'astrolabe', name: 'Astrolabe', x: 0.28, y: 0.70, baseX: 0.28, baseY: 0.70, scale: 0.85, reqFocus: 0.76 },
    { id: 'quill', name: 'Quill Seal', x: 0.74, y: 0.68, baseX: 0.74, baseY: 0.68, scale: 0.82, reqFocus: 0.80 },
    { id: 'griffin', name: 'Griffin', x: 0.50, y: 0.24, baseX: 0.50, baseY: 0.24, scale: 0.72, reqFocus: 0.84 },
    { id: 'ginkgo', name: 'Ginkgo', x: 0.18, y: 0.52, baseX: 0.18, baseY: 0.52, scale: 0.66, reqFocus: 0.88 },
    { id: 'hourglass', name: 'Hourglass', x: 0.82, y: 0.52, baseX: 0.82, baseY: 0.52, scale: 0.62, reqFocus: 0.92 }
  ];

  const GAME_STATES = Object.freeze({
    MENU: 'MENU',
    PLAYING: 'PLAYING',
    PAUSED: 'PAUSED',
    LEVEL_COMPLETE: 'LEVEL_COMPLETE',
    VICTORY: 'VICTORY',
    DEFEAT: 'DEFEAT'
  });

  const LEVELS = [
    { id: 1, name: 'Apprentice', targets: [0, 1], blades: 8, timeLimit: 150, lockDist: 36, minFit: 0.45, maxFit: 2.25, minFocus: 0.40, driftSpeed: 0, requireSequence: false, spillCount: 0, spillSpeed: 0, hazardChaos: 0, splitLanes: false },
    { id: 2, name: 'Nocturnal', targets: [1, 2, 3, 4, 6, 7], blades: 12, timeLimit: 75, lockDist: 20, minFit: 0.68, maxFit: 1.56, minFocus: 0.70, driftSpeed: 0.015, requireSequence: true, spillCount: 2, spillSpeed: 0.105, hazardChaos: 0.35, splitLanes: true },
    { id: 3, name: 'Astrolabe', targets: [3, 6, 1, 7], blades: 16, timeLimit: 62, lockDist: 14, minFit: 0.76, maxFit: 1.38, minFocus: 0.80, driftSpeed: 0.025, requireSequence: true, spillCount: 4, spillSpeed: 0.15, hazardChaos: 0.75, splitLanes: true },
    { id: 4, name: 'Illuminator', targets: [5, 6, 7, 3, 2], blades: 16, timeLimit: 58, lockDist: 11, minFit: 0.80, maxFit: 1.30, minFocus: 0.86, driftSpeed: 0.032, requireSequence: true, spillCount: 5, spillSpeed: 0.19, hazardChaos: 1.1, splitLanes: true },
    { id: 5, name: 'Grand Master', targets: [7, 6, 5, 4, 3, 2], blades: 16, timeLimit: 55, lockDist: 9, minFit: 0.84, maxFit: 1.24, minFocus: 0.90, driftSpeed: 0.040, requireSequence: true, spillCount: 6, spillSpeed: 0.23, hazardChaos: 1.4, splitLanes: true }
  ];

  const PROGRESS_KEY = 'parchment_aperture_progress_v1';

  function loadProgress() {
    try {
      const raw = localStorage.getItem(PROGRESS_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        return { highScore: 0, highestLevel: 1, totalStars: 0, level1Completed: false, ...parsed };
      }
    } catch { /* ignore storage errors */ }
    return { highScore: 0, highestLevel: 1, totalStars: 0, level1Completed: false };
  }

  function saveProgress(prog) {
    try {
      localStorage.setItem(PROGRESS_KEY, JSON.stringify(prog));
    } catch { /* ignore storage errors */ }
  }

  const game = {
    state: GAME_STATES.MENU,
    levelIndex: 0,
    timeLeft: LEVELS[0].timeLimit,
    illumination: 1.0,
    spills: [],
    spillCooldown: 0,
    lastFrameTime: 0,
    rafId: null,
    collision: { isColliding: false, isLocked: false, alignmentPct: 0, collisionState: 'out-of-range', obstructed: false }
  };

  const player = {
    score: 0,
    levelScore: 0,
    combo: 1,
    bestCombo: 1,
    comboTimer: 0,
    comboMaxTime: 9.0,
    attempts: 0,
    sharpHits: 0,
    softHits: 0,
    misfires: 0,
    spillHits: 0,
    levelStartTime: 0,
    capturedTargets: new Set(),
    hasDrawnInTarget: false,
    progress: loadProgress()
  };

  const keysDown = new Set();

  const sheetEl = document.getElementById('parchment-sheet');
  const paperCanvas = document.getElementById('paper-canvas');
  const guidesCanvas = document.getElementById('guides-canvas');
  const targetsCanvas = document.getElementById('targets-canvas');
  const spillsCanvas = document.getElementById('spills-canvas');
  const inkCanvas = document.getElementById('ink-canvas');
  const apertureCanvas = document.getElementById('aperture-canvas');
  const ambientCanvas = document.getElementById('ambient-canvas');
  const statusEl = document.getElementById('studio-status');

  const paperCtx = paperCanvas.getContext('2d');
  const guidesCtx = guidesCanvas.getContext('2d');
  const targetsCtx = targetsCanvas.getContext('2d');
  const spillsCtx = spillsCanvas.getContext('2d');
  const inkCtx = inkCanvas.getContext('2d');
  const apertureCtx = apertureCanvas.getContext('2d');
  const ambientCtx = ambientCanvas.getContext('2d');

  function announce(msg) {
    statusEl.textContent = '';
    requestAnimationFrame(() => {
      statusEl.textContent = msg;
    });
  }

  /* ------------------------------------------------------------------
   * 1. Canvas Sizing & High-DPI Setup
   * ------------------------------------------------------------------ */
  function resizeStudioCanvases() {
    const rect = sheetEl.getBoundingClientRect();
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const w = Math.max(300, Math.floor(rect.width));
    const h = Math.max(240, Math.floor(rect.height));

    // Preserve existing ink drawing across resize
    let savedInk = null;
    if (inkCanvas.width > 0 && inkCanvas.height > 0) {
      savedInk = document.createElement('canvas');
      savedInk.width = inkCanvas.width;
      savedInk.height = inkCanvas.height;
      savedInk.getContext('2d').drawImage(inkCanvas, 0, 0);
    }

    [paperCanvas, guidesCanvas, targetsCanvas, spillsCanvas, inkCanvas, apertureCanvas].forEach((canvas) => {
      canvas.width = Math.floor(w * dpr);
      canvas.height = Math.floor(h * dpr);
      const ctx = canvas.getContext('2d');
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    });

    renderPaperTexture(w, h);
    renderGuides(w, h);
    renderTargets(w, h);
    renderAperture(w, h);

    if (savedInk) {
      inkCtx.drawImage(savedInk, 0, 0, w, h);
    } else if (state.history.length === 0) {
      saveHistorySnapshot();
    }

    resizeAmbientCanvas();
  }

  /* ------------------------------------------------------------------
   * 2. Procedural Parchment Texture & Guide Lines
   * ------------------------------------------------------------------ */
  function renderPaperTexture(w, h) {
    const preset = PAPER_PRESETS[state.paper];
    const grad = paperCtx.createRadialGradient(
      w * 0.48,
      h * 0.44,
      Math.min(w, h) * 0.12,
      w * 0.5,
      h * 0.5,
      Math.max(w, h) * 0.72
    );
    grad.addColorStop(0, preset.base);
    grad.addColorStop(0.68, preset.mid);
    grad.addColorStop(1, preset.edge);

    paperCtx.fillStyle = grad;
    paperCtx.fillRect(0, 0, w, h);

    // Organic vellum fibers & subtle aged specks
    paperCtx.fillStyle = preset.speck;
    const speckCount = Math.floor((w * h) / 420);
    for (let i = 0; i < speckCount; i++) {
      const x = ((i * 7919) % 1000) / 1000 * w;
      const y = ((i * 104729) % 1000) / 1000 * h;
      const r = (i % 3 === 0) ? 1.4 : 0.8;
      paperCtx.fillRect(x, y, r, r);
    }

    // Fine diagonal paper fibers
    paperCtx.strokeStyle = preset.speck;
    paperCtx.lineWidth = 0.7;
    paperCtx.beginPath();
    for (let i = 0; i < 160; i++) {
      const fx = ((i * 3571) % 1000) / 1000 * w;
      const fy = ((i * 6133) % 1000) / 1000 * h;
      const len = 8 + (i % 14);
      const ang = (i % 180) * (Math.PI / 180);
      paperCtx.moveTo(fx, fy);
      paperCtx.lineTo(fx + Math.cos(ang) * len, fy + Math.sin(ang) * len);
    }
    paperCtx.stroke();
  }

  function renderGuides(w, h) {
    guidesCtx.clearRect(0, 0, w, h);
    if (state.guides === 'none') return;

    const preset = PAPER_PRESETS[state.paper];
    guidesCtx.save();
    guidesCtx.strokeStyle = preset.guide;
    guidesCtx.lineWidth = 1;

    if (state.guides === 'ruled' || state.guides === 'slant') {
      const lineGap = 48;
      const marginX = 44;
      for (let y = 64; y < h - 44; y += lineGap) {
        // Baseline
        guidesCtx.beginPath();
        guidesCtx.moveTo(marginX, y);
        guidesCtx.lineTo(w - marginX, y);
        guidesCtx.stroke();

        // Dashed x-height guide
        guidesCtx.save();
        guidesCtx.setLineDash([4, 5]);
        guidesCtx.globalAlpha = 0.55;
        guidesCtx.beginPath();
        guidesCtx.moveTo(marginX, y - 18);
        guidesCtx.lineTo(w - marginX, y - 18);
        guidesCtx.stroke();
        guidesCtx.restore();
      }

      if (state.guides === 'slant') {
        guidesCtx.save();
        guidesCtx.globalAlpha = 0.45;
        const slantRad = (55 * Math.PI) / 180;
        const dx = h / Math.tan(slantRad);
        guidesCtx.beginPath();
        for (let x = -h; x < w + h; x += 42) {
          guidesCtx.moveTo(x + dx, 28);
          guidesCtx.lineTo(x, h - 28);
        }
        guidesCtx.stroke();
        guidesCtx.restore();
      }
    } else if (state.guides === 'frame') {
      const pad = 28;
      guidesCtx.strokeRect(pad, pad, w - pad * 2, h - pad * 2);
      guidesCtx.save();
      guidesCtx.globalAlpha = 0.6;
      guidesCtx.strokeRect(pad + 6, pad + 6, w - (pad + 6) * 2, h - (pad + 6) * 2);
      guidesCtx.restore();
    }

    // Phase 14 & 15: Split-Lane Environment Overlay with Active Lane Highlight
    const activeLevel = LEVELS[game.levelIndex];
    if (game.state !== GAME_STATES.MENU && activeLevel && activeLevel.splitLanes) {
      const midX = w * 0.5;
      const isDark = state.paper === 'charcoal';
      const expectedIdx = activeLevel.requireSequence
        ? activeLevel.targets[player.capturedTargets.size]
        : state.aperture.targetIndex;
      const expectedTarget = TARGETS[expectedIdx];
      const leftActive = !expectedTarget || expectedTarget.baseX < 0.5;

      const seamColor = isDark ? 'rgba(223, 180, 98, 0.52)' : 'rgba(110, 72, 32, 0.45)';
      const activeLaneStroke = isDark ? 'rgba(255, 214, 110, 0.85)' : 'rgba(168, 92, 22, 0.78)';
      const idleLaneStroke = isDark ? 'rgba(223, 180, 98, 0.2)' : 'rgba(110, 72, 32, 0.18)';

      guidesCtx.save();
      guidesCtx.strokeStyle = seamColor;
      guidesCtx.lineWidth = 2;
      guidesCtx.beginPath();
      guidesCtx.moveTo(midX, 24);
      guidesCtx.lineTo(midX, h - 24);
      guidesCtx.stroke();

      guidesCtx.setLineDash([5, 5]);
      guidesCtx.strokeStyle = leftActive ? activeLaneStroke : idleLaneStroke;
      guidesCtx.lineWidth = leftActive ? 2 : 1;
      guidesCtx.strokeRect(24, 24, midX - 36, h - 48);

      guidesCtx.strokeStyle = !leftActive ? activeLaneStroke : idleLaneStroke;
      guidesCtx.lineWidth = !leftActive ? 2 : 1;
      guidesCtx.strokeRect(midX + 12, 24, midX - 36, h - 48);
      guidesCtx.setLineDash([]);

      guidesCtx.font = '600 11px Cinzel, Georgia, serif';
      guidesCtx.textAlign = 'center';
      guidesCtx.fillStyle = leftActive ? activeLaneStroke : idleLaneStroke;
      guidesCtx.fillText(leftActive ? '▶ LANE I · WEST FOLIO' : 'LANE I · WEST FOLIO', midX * 0.5, 42);
      guidesCtx.fillStyle = !leftActive ? activeLaneStroke : idleLaneStroke;
      guidesCtx.fillText(!leftActive ? '▶ LANE II · EAST FOLIO' : 'LANE II · EAST FOLIO', midX + midX * 0.5, 42);
      guidesCtx.restore();
    }

    guidesCtx.restore();
  }

  /* ------------------------------------------------------------------
   * 2A. Target Silhouettes on Parchment
   * ------------------------------------------------------------------ */
  function drawTargetMotif(ctx, id, r) {
    ctx.beginPath();
    switch (id) {
      case 'crest': {
        // Crown & laurel silhouette
        ctx.moveTo(-r * 0.55, r * 0.35);
        ctx.lineTo(-r * 0.68, -r * 0.28);
        ctx.lineTo(-r * 0.28, r * 0.02);
        ctx.lineTo(0, -r * 0.56);
        ctx.lineTo(r * 0.28, r * 0.02);
        ctx.lineTo(r * 0.68, -r * 0.28);
        ctx.lineTo(r * 0.55, r * 0.35);
        ctx.closePath();
        ctx.fill();
        ctx.fillRect(-r * 0.55, r * 0.44, r * 1.1, r * 0.14);
        break;
      }
      case 'botanical': {
        // Olive branch silhouette
        ctx.moveTo(-r * 0.5, r * 0.55);
        ctx.quadraticCurveTo(0, 0, r * 0.55, -r * 0.55);
        ctx.lineWidth = Math.max(2, r * 0.08);
        ctx.stroke();
        [[-0.25, 0.22, -0.5], [0.02, -0.04, 0.5], [0.26, -0.28, -0.45]].forEach(([lx, ly, ang]) => {
          ctx.save();
          ctx.translate(lx * r, ly * r);
          ctx.rotate(ang);
          ctx.beginPath();
          ctx.ellipse(r * 0.2, 0, r * 0.24, r * 0.1, 0, 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();
        });
        break;
      }
      case 'owl': {
        // Scriptorium owl silhouette
        ctx.ellipse(0, r * 0.12, r * 0.38, r * 0.48, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.beginPath();
        ctx.arc(0, -r * 0.32, r * 0.26, 0, Math.PI * 2);
        ctx.fill();
        ctx.beginPath();
        ctx.moveTo(-r * 0.26, -r * 0.48);
        ctx.lineTo(-r * 0.36, -r * 0.68);
        ctx.lineTo(-r * 0.1, -r * 0.52);
        ctx.moveTo(r * 0.26, -r * 0.48);
        ctx.lineTo(r * 0.36, -r * 0.68);
        ctx.lineTo(r * 0.1, -r * 0.52);
        ctx.fill();
        break;
      }
      case 'astrolabe': {
        // Celestial sun & crescent medallion
        ctx.arc(0, 0, r * 0.42, 0, Math.PI * 2);
        ctx.lineWidth = Math.max(2, r * 0.09);
        ctx.stroke();
        for (let i = 0; i < 8; i++) {
          const a = (i / 8) * Math.PI * 2;
          ctx.beginPath();
          ctx.moveTo(Math.cos(a) * r * 0.46, Math.sin(a) * r * 0.46);
          ctx.lineTo(Math.cos(a) * r * 0.68, Math.sin(a) * r * 0.68);
          ctx.stroke();
        }
        ctx.beginPath();
        ctx.arc(0, 0, r * 0.18, 0, Math.PI * 2);
        ctx.fill();
        break;
      }
      case 'quill': {
        // Ornate quill & faceted inkwell silhouette
        ctx.moveTo(-r * 0.42, r * 0.44);
        ctx.quadraticCurveTo(-r * 0.14, -r * 0.36, r * 0.56, -r * 0.58);
        ctx.quadraticCurveTo(r * 0.30, r * 0.08, -r * 0.28, r * 0.34);
        ctx.closePath();
        ctx.fill();
        ctx.fillRect(-r * 0.54, r * 0.38, r * 0.36, r * 0.22);
        break;
      }
      case 'griffin': {
        // Winged heraldic griffin silhouette
        ctx.moveTo(-r * 0.45, r * 0.38);
        ctx.quadraticCurveTo(-r * 0.55, -r * 0.15, -r * 0.12, -r * 0.46);
        ctx.lineTo(r * 0.08, -r * 0.62);
        ctx.lineTo(r * 0.26, -r * 0.38);
        ctx.quadraticCurveTo(r * 0.58, -r * 0.28, r * 0.48, r * 0.14);
        ctx.quadraticCurveTo(r * 0.12, r * 0.16, r * 0.08, r * 0.46);
        ctx.lineTo(-r * 0.24, r * 0.46);
        ctx.closePath();
        ctx.fill();
        break;
      }
      case 'ginkgo': {
        // Twin bilobed ginkgo leaves silhouette
        [[-0.14, 0.06, -0.35], [0.16, -0.06, 0.4]].forEach(([gx, gy, ang]) => {
          ctx.save();
          ctx.translate(gx * r, gy * r);
          ctx.rotate(ang);
          ctx.beginPath();
          ctx.moveTo(0, r * 0.44);
          ctx.lineTo(-r * 0.36, -r * 0.18);
          ctx.quadraticCurveTo(-r * 0.12, -r * 0.42, 0, -r * 0.18);
          ctx.quadraticCurveTo(r * 0.12, -r * 0.42, r * 0.36, -r * 0.18);
          ctx.closePath();
          ctx.fill();
          ctx.restore();
        });
        break;
      }
      case 'hourglass': {
        // Ornate alchemist hourglass silhouette
        ctx.moveTo(-r * 0.42, -r * 0.52);
        ctx.lineTo(r * 0.42, -r * 0.52);
        ctx.lineTo(r * 0.08, 0);
        ctx.lineTo(r * 0.42, r * 0.52);
        ctx.lineTo(-r * 0.42, r * 0.52);
        ctx.lineTo(-r * 0.08, 0);
        ctx.closePath();
        ctx.fill();
        ctx.fillRect(-r * 0.48, -r * 0.60, r * 0.96, r * 0.10);
        ctx.fillRect(-r * 0.48, r * 0.50, r * 0.96, r * 0.10);
        break;
      }
    }
  }

  function renderTargets(w, h) {
    targetsCtx.clearRect(0, 0, w, h);
    const isDarkPaper = state.paper === 'charcoal';
    const baseFill = isDarkPaper ? 'rgba(223, 180, 98, 0.22)' : 'rgba(66, 40, 20, 0.18)';
    const activeFill = isDarkPaper ? 'rgba(255, 214, 120, 0.45)' : 'rgba(72, 38, 14, 0.38)';
    const doneFill = isDarkPaper ? 'rgba(110, 231, 160, 0.36)' : 'rgba(36, 110, 68, 0.34)';

    TARGETS.forEach((target, idx) => {
      const tx = target.x * w;
      const ty = target.y * h;
      const isActive = idx === state.aperture.targetIndex;
      const isCaptured = player.capturedTargets.has(idx);
      const r = Math.min(w, h) * 0.082 * target.scale;

      targetsCtx.save();
      targetsCtx.translate(tx, ty);
      targetsCtx.fillStyle = isCaptured ? doneFill : isActive ? activeFill : baseFill;
      targetsCtx.strokeStyle = isCaptured ? doneFill : isActive ? activeFill : baseFill;
      drawTargetMotif(targetsCtx, target.id, r);

      if (isActive) {
        targetsCtx.strokeStyle = isDarkPaper ? 'rgba(255, 214, 120, 0.65)' : 'rgba(148, 86, 28, 0.58)';
        targetsCtx.lineWidth = 1.3;
        targetsCtx.setLineDash([4, 4]);
        targetsCtx.beginPath();
        targetsCtx.arc(0, 0, r * 0.96, 0, Math.PI * 2);
        targetsCtx.stroke();
      }
      targetsCtx.restore();
    });
  }

  /* ------------------------------------------------------------------
   * 2A2. Animated Ink Spill Obstacles
   * ------------------------------------------------------------------ */
  function spawnLevelSpills(level) {
    game.spills = [];
    game.spillCooldown = 0;
    const count = level.spillCount || 0;
    for (let i = 0; i < count; i++) {
      const speed = (level.spillSpeed || 0.1) * (1 + (i % 3) * 0.12);
      if (level.splitLanes) {
        const isCrossSweeper = i >= 4 || (count >= 4 && i === count - 1);
        const isLeft = i % 2 === 0;
        const minX = isCrossSweeper ? 0.14 : (isLeft ? 0.14 : 0.56);
        const maxX = isCrossSweeper ? 0.86 : (isLeft ? 0.44 : 0.86);
        const startX = isCrossSweeper ? 0.50 : (minX + maxX) * 0.5;
        const startY = isCrossSweeper ? 0.35 + (i % 2) * 0.3 : (isLeft ? 0.50 : 0.48);
        const ang = isCrossSweeper ? (0.35 + i * 0.8) : (isLeft ? 0.65 : -2.35);
        game.spills.push({
          x: startX,
          y: startY,
          vx: Math.cos(ang) * speed,
          vy: Math.sin(ang) * speed,
          minX,
          maxX,
          crossLane: isCrossSweeper,
          rNorm: isCrossSweeper ? 0.048 : 0.043,
          seed: i * 1.9 + 0.7
        });
      } else {
        const aIdx = level.targets[i % level.targets.length];
        const bIdx = level.targets[(i + 1) % level.targets.length];
        const a = TARGETS[aIdx];
        const b = TARGETS[bIdx];
        const midX = (a.baseX + b.baseX) * 0.5;
        const midY = (a.baseY + b.baseY) * 0.5;
        const angle = Math.atan2(b.baseY - a.baseY, b.baseX - a.baseX) + (i % 2 === 0 ? 0.45 : -0.45);
        const speed = level.spillSpeed || 0.1;
        game.spills.push({
          x: Math.min(0.84, Math.max(0.16, midX)),
          y: Math.min(0.82, Math.max(0.18, midY)),
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed,
          minX: 0.14,
          maxX: 0.86,
          rNorm: 0.042 + (i % 2) * 0.01,
          seed: i * 1.9 + 0.7
        });
      }
    }
  }

  function renderSpills(w, h, timestamp = 0) {
    spillsCtx.clearRect(0, 0, w, h);
    if (!game.spills.length) return;

    const minDim = Math.min(w, h);
    const tSec = timestamp * 0.0025;
    const isDark = state.paper === 'charcoal';

    game.spills.forEach((s) => {
      const sx = s.x * w;
      const sy = s.y * h;
      const baseR = s.rNorm * minDim;

      spillsCtx.save();
      spillsCtx.translate(sx, sy);

      // Outer wet halo
      const grad = spillsCtx.createRadialGradient(0, 0, baseR * 0.2, 0, 0, baseR * 1.35);
      grad.addColorStop(0, isDark ? 'rgba(18, 12, 10, 0.92)' : 'rgba(28, 18, 14, 0.88)');
      grad.addColorStop(0.7, isDark ? 'rgba(110, 32, 24, 0.55)' : 'rgba(58, 22, 18, 0.52)');
      grad.addColorStop(1, 'rgba(20, 10, 8, 0)');
      spillsCtx.fillStyle = grad;

      spillsCtx.beginPath();
      const lobes = 10;
      for (let k = 0; k <= lobes; k++) {
        const ang = (k / lobes) * Math.PI * 2;
        const wobble = 1 + 0.18 * Math.sin(ang * 3 + tSec + s.seed) + 0.1 * Math.cos(ang * 5 - tSec * 1.3);
        const rx = Math.cos(ang) * baseR * wobble;
        const ry = Math.sin(ang) * baseR * wobble;
        if (k === 0) spillsCtx.moveTo(rx, ry);
        else spillsCtx.lineTo(rx, ry);
      }
      spillsCtx.closePath();
      spillsCtx.fill();

      // Glossy wet ink highlight
      spillsCtx.fillStyle = 'rgba(255, 228, 185, 0.22)';
      spillsCtx.beginPath();
      spillsCtx.ellipse(-baseR * 0.28, -baseR * 0.28, baseR * 0.24, baseR * 0.12, -0.6, 0, Math.PI * 2);
      spillsCtx.fill();

      if (s.crossLane) {
        spillsCtx.strokeStyle = 'rgba(255, 118, 117, 0.45)';
        spillsCtx.lineWidth = 1.4;
        spillsCtx.setLineDash([4, 4]);
        spillsCtx.beginPath();
        spillsCtx.arc(0, 0, baseR * 1.18, 0, Math.PI * 2);
        spillsCtx.stroke();
        spillsCtx.setLineDash([]);
      }
      spillsCtx.restore();
    });
  }

  /* ------------------------------------------------------------------
   * 2B. Mechanical Iris Aperture & Central Focus Mechanism
   * ------------------------------------------------------------------ */
  function getApertureMetrics(w, h) {
    const cx = state.aperture.renderFocusX * w;
    const cy = state.aperture.renderFocusY * h;
    const outerR = Math.min(w, h) * 0.43;
    const housingW = Math.max(18, outerR * 0.14);
    const innerR = outerR - housingW;
    const effectiveOpening = Math.max(0, state.aperture.renderOpening - state.aperture.shutterKick);
    const openR = effectiveOpening * innerR * 0.92;
    return { cx, cy, outerR, housingW, innerR, openR, effectiveOpening };
  }

  function checkApertureCollision(w, h) {
    const { cx, cy, openR } = getApertureMetrics(w, h);
    const target = TARGETS[state.aperture.targetIndex];
    const tx = target.x * w;
    const ty = target.y * h;
    const targetR = Math.min(w, h) * 0.082 * target.scale;
    const level = LEVELS[game.levelIndex] || LEVELS[0];
    const requiredFocus = Math.max(level.minFocus || 0.45, target.reqFocus || 0.5);

    const dist = Math.hypot(cx - tx, cy - ty);
    const maxRange = targetR + openR;
    const isColliding = state.aperture.active && openR > 6 && dist <= maxRange;

    // Mathematical Optical Focus Detection (MTF-style Gaussian model)
    const dNorm = dist / Math.max(1, targetR * 1.6);
    const posFactor = Math.exp(-2.4 * dNorm * dNorm);

    const fitRatio = openR / Math.max(1, targetR);
    const sizeFactor = Math.exp(-2.2 * Math.pow(fitRatio - 1.08, 2));

    const focalTol = Math.max(0.16, 0.42 - game.levelIndex * 0.07);
    const focalDelta = Math.max(0, requiredFocus - state.aperture.renderFocusDepth);
    const focalFactor = Math.exp(-Math.pow(focalDelta / focalTol, 2));

    const focusQuality = state.aperture.active && openR > 6
      ? Math.pow(posFactor, 0.45) * Math.pow(sizeFactor, 0.25) * Math.pow(focalFactor, 0.30)
      : 0;

    const focusScorePct = Math.round(focusQuality * 100);
    const sharpnessClass = focusQuality >= 0.78 ? 'SHARP' : focusQuality >= 0.45 ? 'SOFT' : 'BLURRED';
    const blurPx = focusQuality >= 0.78 ? 0 : Number(((1 - focusQuality) * 7.5).toFixed(2));

    const minDim = Math.min(w, h);
    let obstructed = false;
    for (const s of game.spills) {
      const sx = s.x * w;
      const sy = s.y * h;
      const sr = s.rNorm * minDim;
      if (Math.hypot(sx - tx, sy - ty) < sr + targetR * 0.65) {
        obstructed = true;
        break;
      }
    }

    const fitOk = fitRatio >= level.minFit && fitRatio <= level.maxFit;
    const focusOk = state.aperture.renderFocusDepth >= requiredFocus;
    const isLocked = isColliding && !obstructed && dist <= level.lockDist && fitOk && focusOk && focusQuality >= 0.78;

    const collisionState = obstructed ? 'obstructed' : isLocked ? 'locked' : isColliding ? 'partial' : 'out-of-range';
    const needsFocus = isColliding && dist <= level.lockDist && fitOk && !focusOk;

    game.collision = {
      isColliding,
      isLocked,
      obstructed,
      alignmentPct: focusScorePct,
      focusQuality,
      focusScorePct,
      sharpnessClass,
      blurPx,
      collisionState,
      needsFocus
    };
    return game.collision;
  }

  function formatFStop(opening) {
    if (opening <= 0.02) return 'Closed · 0%';
    const stops = [
      [0.92, 'f/1.4'],
      [0.76, 'f/2.0'],
      [0.60, 'f/2.8'],
      [0.44, 'f/4.0'],
      [0.30, 'f/5.6'],
      [0.18, 'f/8.0'],
      [0.09, 'f/11'],
      [0.0, 'f/16']
    ];
    const match = stops.find(([min]) => opening >= min) || stops[stops.length - 1];
    return `${match[1]} · ${Math.round(opening * 100)}%`;
  }

  function renderAperture(w, h) {
    apertureCtx.clearRect(0, 0, w, h);
    if (!state.aperture.active) return;

    const { cx, cy, outerR, housingW, innerR, openR, effectiveOpening } = getApertureMetrics(w, h);
    const n = state.aperture.blades;
    const t = effectiveOpening;
    const spin = state.aperture.renderRingSpin;
    const focusSharpness = state.aperture.renderFocusDepth;

    // 1. Subtle optical barrel shadow outside the brass housing
    apertureCtx.save();
    apertureCtx.fillStyle = 'rgba(12, 8, 5, 0.34)';
    apertureCtx.beginPath();
    apertureCtx.rect(0, 0, w, h);
    apertureCtx.arc(cx, cy, outerR - 1, 0, Math.PI * 2, true);
    apertureCtx.fill();
    apertureCtx.restore();

    // 2. Individually Rotating Shutter Blades (mathematically calibrated to openR)
    apertureCtx.save();
    apertureCtx.beginPath();
    apertureCtx.arc(cx, cy, innerR + 2, 0, Math.PI * 2);
    apertureCtx.clip();

    const pinR = innerR * 0.94;
    // Exact angular kinematics: inner edge tangent distance = pinR * sin(bladeRotation)
    const bladeRotation = 0.04 + Math.asin(Math.min(0.96, openR / Math.max(1, pinR)));
    const bladeLen = pinR * 1.44;
    const bladeChord = pinR * (n <= 8 ? 0.88 : n <= 12 ? 0.68 : 0.56);

    for (let i = 0; i < n; i++) {
      const theta = (i / n) * Math.PI * 2 + spin;
      apertureCtx.save();
      apertureCtx.translate(cx, cy);
      apertureCtx.rotate(theta);
      apertureCtx.translate(pinR, 0);
      apertureCtx.rotate(bladeRotation);

      // Brushed gunmetal-bronze blade body
      const grad = apertureCtx.createLinearGradient(0, -bladeChord * 0.5, -bladeLen, bladeChord * 0.5);
      grad.addColorStop(0, '#3e352f');
      grad.addColorStop(0.5, '#27211d');
      grad.addColorStop(1, '#171311');

      apertureCtx.shadowColor = 'rgba(0, 0, 0, 0.48)';
      apertureCtx.shadowBlur = 7;
      apertureCtx.fillStyle = grad;

      apertureCtx.beginPath();
      apertureCtx.moveTo(14, -bladeChord * 0.24);
      apertureCtx.quadraticCurveTo(-bladeLen * 0.45, -bladeChord * 0.52, -bladeLen, -bladeChord * 0.06);
      apertureCtx.quadraticCurveTo(-bladeLen * 0.58, bladeChord * 0.36, 12, bladeChord * 0.32);
      apertureCtx.closePath();
      apertureCtx.fill();

      // Specular bevel along the inner shutter edge so each blade is distinct
      apertureCtx.shadowBlur = 0;
      apertureCtx.strokeStyle = 'rgba(223, 180, 98, 0.4)';
      apertureCtx.lineWidth = 1.15;
      apertureCtx.beginPath();
      apertureCtx.moveTo(10, -bladeChord * 0.22);
      apertureCtx.quadraticCurveTo(-bladeLen * 0.45, -bladeChord * 0.50, -bladeLen, -bladeChord * 0.06);
      apertureCtx.stroke();

      // Countersunk brass pivot screw (rotates with the blade)
      apertureCtx.fillStyle = '#cfa355';
      apertureCtx.strokeStyle = '#473010';
      apertureCtx.lineWidth = 1;
      apertureCtx.beginPath();
      apertureCtx.arc(0, 0, 3.4, 0, Math.PI * 2);
      apertureCtx.fill();
      apertureCtx.stroke();

      apertureCtx.strokeStyle = '#3c260a';
      apertureCtx.lineWidth = 0.9;
      apertureCtx.beginPath();
      apertureCtx.moveTo(-2, 0);
      apertureCtx.lineTo(2, 0);
      apertureCtx.stroke();

      apertureCtx.restore();
    }
    apertureCtx.restore();

    // 3. Outer Antiqued Brass Housing Ring, Cam Slots & Actuator Pins
    apertureCtx.save();
    const ringGrad = apertureCtx.createRadialGradient(cx, cy, innerR, cx, cy, outerR);
    ringGrad.addColorStop(0, '#5a3f18');
    ringGrad.addColorStop(0.28, '#cfa455');
    ringGrad.addColorStop(0.62, '#9a712c');
    ringGrad.addColorStop(1, '#3d290d');

    apertureCtx.strokeStyle = ringGrad;
    apertureCtx.lineWidth = housingW;
    apertureCtx.beginPath();
    apertureCtx.arc(cx, cy, innerR + housingW * 0.5, 0, Math.PI * 2);
    apertureCtx.stroke();

    // Machined curved cam slots + sliding brass actuator pins
    const camR = innerR + housingW * 0.52;
    const camArcSpan = 0.22;
    for (let i = 0; i < n; i++) {
      const baseAng = (i / n) * Math.PI * 2 + spin;
      apertureCtx.strokeStyle = 'rgba(24, 14, 5, 0.72)';
      apertureCtx.lineWidth = 3;
      apertureCtx.lineCap = 'round';
      apertureCtx.beginPath();
      apertureCtx.arc(cx, cy, camR, baseAng - camArcSpan * 0.5, baseAng + camArcSpan * 0.5);
      apertureCtx.stroke();

      const pinAng = baseAng + (t - 0.5) * camArcSpan * 0.85;
      const px = cx + Math.cos(pinAng) * camR;
      const py = cy + Math.sin(pinAng) * camR;
      apertureCtx.fillStyle = '#ffe29c';
      apertureCtx.beginPath();
      apertureCtx.arc(px, py, 2.1, 0, Math.PI * 2);
      apertureCtx.fill();
    }

    // Knurled grip notches around outer rim (rotates with ringSpin)
    apertureCtx.strokeStyle = 'rgba(30, 18, 6, 0.55)';
    apertureCtx.lineWidth = 1.5;
    for (let a = 0; a < 72; a++) {
      const ang = (a / 72) * Math.PI * 2 + spin;
      const r0 = outerR - 4;
      const r1 = outerR;
      apertureCtx.beginPath();
      apertureCtx.moveTo(cx + Math.cos(ang) * r0, cy + Math.sin(ang) * r0);
      apertureCtx.lineTo(cx + Math.cos(ang) * r1, cy + Math.sin(ang) * r1);
      apertureCtx.stroke();
    }

    // Engraved degree ticks on inner bezel
    apertureCtx.strokeStyle = 'rgba(255, 232, 180, 0.48)';
    apertureCtx.lineWidth = 1;
    for (let a = 0; a < 36; a++) {
      const ang = (a / 36) * Math.PI * 2 + spin * 0.5;
      const r0 = innerR + 2;
      const r1 = innerR + (a % 3 === 0 ? 8 : 5);
      apertureCtx.beginPath();
      apertureCtx.moveTo(cx + Math.cos(ang) * r0, cy + Math.sin(ang) * r0);
      apertureCtx.lineTo(cx + Math.cos(ang) * r1, cy + Math.sin(ang) * r1);
      apertureCtx.stroke();
    }

    // Four cardinal brass focus index pointers
    for (let k = 0; k < 4; k++) {
      const ang = (k * Math.PI) / 2 + spin;
      apertureCtx.save();
      apertureCtx.translate(cx, cy);
      apertureCtx.rotate(ang);
      apertureCtx.fillStyle = '#ffe19c';
      apertureCtx.beginPath();
      apertureCtx.moveTo(innerR - 1, 0);
      apertureCtx.lineTo(innerR + 7, -4);
      apertureCtx.lineTo(innerR + 7, 4);
      apertureCtx.closePath();
      apertureCtx.fill();
      apertureCtx.restore();
    }
    apertureCtx.restore();

    // 4. Optical Focus Depth Halo & Central Focus Mechanism
    const collision = checkApertureCollision(w, h);
    const reticleR = Math.max(16, openR);
    const focusHighlight = state.aperture.moveFocus || state.aperture.isDraggingFocus;

    if (openR > 10 && focusSharpness < 0.96) {
      const blurBand = (1 - focusSharpness) * Math.min(28, openR * 0.35);
      const dofGrad = apertureCtx.createRadialGradient(
        cx, cy, Math.max(4, openR - blurBand),
        cx, cy, openR + 2
      );
      dofGrad.addColorStop(0, 'rgba(20, 12, 6, 0)');
      dofGrad.addColorStop(1, `rgba(20, 12, 6, ${(1 - focusSharpness) * 0.38})`);
      apertureCtx.save();
      apertureCtx.fillStyle = dofGrad;
      apertureCtx.beginPath();
      apertureCtx.arc(cx, cy, openR + 1, 0, Math.PI * 2);
      apertureCtx.fill();
      apertureCtx.restore();
    }

    apertureCtx.save();
    if (collision.collisionState === 'locked') {
      apertureCtx.strokeStyle = 'rgba(110, 231, 160, 0.92)';
      apertureCtx.lineWidth = 2;
    } else if (collision.collisionState === 'partial') {
      apertureCtx.strokeStyle = 'rgba(255, 190, 92, 0.85)';
      apertureCtx.lineWidth = 1.6;
    } else {
      apertureCtx.strokeStyle = focusHighlight
        ? 'rgba(255, 215, 110, 0.92)'
        : 'rgba(223, 180, 98, 0.58)';
      apertureCtx.lineWidth = focusHighlight ? 1.8 : 1.1;
    }
    apertureCtx.setLineDash([4 + (1 - focusSharpness) * 6, 4]);
    apertureCtx.beginPath();
    apertureCtx.arc(cx, cy, reticleR, 0, Math.PI * 2);
    apertureCtx.stroke();
    apertureCtx.setLineDash([]);

    // Central focus pip & split-prism micro-crosshair
    const crossSpan = Math.min(18, Math.max(9, openR * 0.25));
    const prismOffset = (1 - focusSharpness) * 3.5;
    apertureCtx.strokeStyle = focusHighlight
      ? 'rgba(255, 224, 140, 0.95)'
      : 'rgba(223, 180, 98, 0.72)';
    apertureCtx.lineWidth = 1.25;
    apertureCtx.beginPath();
    apertureCtx.moveTo(cx - crossSpan, cy - prismOffset);
    apertureCtx.lineTo(cx - 4, cy - prismOffset);
    apertureCtx.moveTo(cx + 4, cy + prismOffset);
    apertureCtx.lineTo(cx + crossSpan, cy + prismOffset);
    apertureCtx.moveTo(cx, cy - crossSpan);
    apertureCtx.lineTo(cx, cy - 4);
    apertureCtx.moveTo(cx, cy + 4);
    apertureCtx.lineTo(cx, cy + crossSpan);
    apertureCtx.stroke();

    apertureCtx.beginPath();
    apertureCtx.arc(cx, cy, 3.2, 0, Math.PI * 2);
    apertureCtx.stroke();
    apertureCtx.restore();
  }

  /* ------------------------------------------------------------------
   * 3. 2D Calligraphy Nib Physics & Stroke Rendering
   * ------------------------------------------------------------------ */
  function getCanvasPoint(e) {
    const rect = inkCanvas.getBoundingClientRect();
    return {
      x: e.clientX - rect.left,
      y: e.clientY - rect.top,
      pressure: e.pressure && e.pressure > 0 ? e.pressure : 0.5,
      time: e.timeStamp || performance.now()
    };
  }

  function hexToRgba(hex, alpha) {
    const clean = hex.replace('#', '');
    const num = parseInt(clean, 16);
    const r = (num >> 16) & 255;
    const g = (num >> 8) & 255;
    const b = num & 255;
    return `rgba(${r}, ${g}, ${b}, ${alpha})`;
  }

  function drawChiselSegment(p0, p1, nibWidth, angleDeg, alpha, organicGrain) {
    const rad = (angleDeg * Math.PI) / 180;
    const half = nibWidth * 0.5;
    const ox = Math.cos(rad) * half;
    const oy = Math.sin(rad) * half;

    inkCtx.save();
    inkCtx.fillStyle = hexToRgba(state.inkColor, alpha);
    inkCtx.beginPath();
    inkCtx.moveTo(p0.x - ox, p0.y - oy);
    inkCtx.lineTo(p0.x + ox, p0.y + oy);
    inkCtx.lineTo(p1.x + ox, p1.y + oy);
    inkCtx.lineTo(p1.x - ox, p1.y - oy);
    inkCtx.closePath();
    inkCtx.fill();

    if (organicGrain) {
      inkCtx.strokeStyle = hexToRgba(state.inkColor, alpha * 0.45);
      inkCtx.lineWidth = 1;
      inkCtx.beginPath();
      inkCtx.moveTo(p0.x - ox * 0.85, p0.y - oy * 0.85);
      inkCtx.lineTo(p1.x - ox * 0.85, p1.y - oy * 0.85);
      inkCtx.stroke();
    }
    inkCtx.restore();
  }

  function drawVariableRoundSegment(p0, p1, targetWidth, alpha, softEdge) {
    const dist = Math.hypot(p1.x - p0.x, p1.y - p0.y);
    const steps = Math.max(1, Math.ceil(dist / 1.5));
    const startW = state.lastWidth;

    inkCtx.save();
    inkCtx.fillStyle = hexToRgba(state.inkColor, alpha);
    if (softEdge) {
      inkCtx.shadowColor = hexToRgba(state.inkColor, alpha * 0.35);
      inkCtx.shadowBlur = Math.max(1, targetWidth * 0.25);
    }

    for (let i = 0; i <= steps; i++) {
      const t = i / steps;
      const x = p0.x + (p1.x - p0.x) * t;
      const y = p0.y + (p1.y - p0.y) * t;
      const r = (startW + (targetWidth - startW) * t) * 0.5;
      inkCtx.beginPath();
      inkCtx.arc(x, y, Math.max(0.45, r), 0, Math.PI * 2);
      inkCtx.fill();
    }
    inkCtx.restore();
    state.lastWidth = targetWidth;
  }

  function renderStrokeSegment(p0, p1) {
    const dt = Math.max(1, p1.time - p0.time);
    const dist = Math.hypot(p1.x - p0.x, p1.y - p0.y);
    const velocity = dist / dt; // px per ms
    const dy = p1.y - p0.y;
    const flow = state.inkFlow;

    const shouldClip = state.aperture.active && state.aperture.constrainInk;
    if (shouldClip) {
      const rect = sheetEl.getBoundingClientRect();
      const { cx, cy, openR } = getApertureMetrics(rect.width, rect.height);
      if (openR < 2) return;
      inkCtx.save();
      inkCtx.beginPath();
      inkCtx.arc(cx, cy, openR, 0, Math.PI * 2);
      inkCtx.clip();
    }

    switch (state.tool) {
      case 'broad': {
        drawChiselSegment(p0, p1, state.nibSize, state.nibAngle, flow, false);
        break;
      }
      case 'qalam': {
        const qalamAlpha = Math.max(0.28, flow * (0.95 - Math.min(0.22, velocity * 0.08)));
        drawChiselSegment(p0, p1, state.nibSize * 1.1, state.nibAngle, qalamAlpha, true);
        break;
      }
      case 'pointed': {
        // Hairline on upstrokes, lush swell on downstrokes & pressure
        const downBias = dy > 0 ? 1 : 0.32;
        const speedFactor = Math.max(0.2, 1 - Math.min(0.75, velocity * 0.28));
        const pressureFactor = p1.pressure !== 0.5 ? p1.pressure * 1.45 : 0.85;
        const width = Math.max(0.9, state.nibSize * 0.72 * downBias * speedFactor * pressureFactor);
        drawVariableRoundSegment(p0, p1, width, flow, false);
        break;
      }
      case 'brush': {
        const speedFactor = Math.max(0.28, 1 - Math.min(0.65, velocity * 0.22));
        const pressureFactor = p1.pressure !== 0.5 ? p1.pressure * 1.5 : 0.9;
        const width = Math.max(1.6, state.nibSize * 1.05 * speedFactor * pressureFactor);
        drawVariableRoundSegment(p0, p1, width, flow * 0.86, true);
        break;
      }
      case 'ruling': {
        const width = Math.max(1.1, state.nibSize * 0.22);
        drawVariableRoundSegment(p0, p1, width, flow, false);
        break;
      }
    }

    if (shouldClip) {
      inkCtx.restore();
    }
  }

  function updateFocusFromPointer(pt) {
    const rect = sheetEl.getBoundingClientRect();
    state.aperture.focusX = Math.min(0.88, Math.max(0.12, pt.x / rect.width));
    state.aperture.focusY = Math.min(0.88, Math.max(0.12, pt.y / rect.height));
    renderAperture(rect.width, rect.height);
  }

  function onPointerDown(e) {
    if (e.button !== 0 && e.pointerType === 'mouse') return;
    inkCanvas.setPointerCapture(e.pointerId);
    const pt = getCanvasPoint(e);

    if (state.aperture.active && (state.aperture.moveFocus || e.shiftKey)) {
      state.aperture.isDraggingFocus = true;
      updateFocusFromPointer(pt);
      return;
    }

    state.isDrawing = true;
    state.lastPoint = pt;
    state.lastWidth = state.tool === 'ruling' ? Math.max(1.1, state.nibSize * 0.22) : Math.max(1.4, state.nibSize * 0.35);
    renderStrokeSegment(pt, { ...pt, x: pt.x + 0.1, y: pt.y + 0.1, time: pt.time + 1 });
  }

  function onPointerMove(e) {
    if (state.aperture.isDraggingFocus) {
      updateFocusFromPointer(getCanvasPoint(e));
      return;
    }
    if (!state.isDrawing || !state.lastPoint) return;
    const events = e.getCoalescedEvents ? e.getCoalescedEvents() : [e];
    for (const ev of events) {
      const pt = getCanvasPoint(ev);
      renderStrokeSegment(state.lastPoint, pt);
      state.lastPoint = pt;
    }
  }

  function onPointerUp(e) {
    if (state.aperture.isDraggingFocus) {
      state.aperture.isDraggingFocus = false;
      const rect = sheetEl.getBoundingClientRect();
      renderAperture(rect.width, rect.height);
      if (inkCanvas.hasPointerCapture(e.pointerId)) {
        inkCanvas.releasePointerCapture(e.pointerId);
      }
      announce('Central focus mechanism repositioned');
      return;
    }
    if (!state.isDrawing) return;
    state.isDrawing = false;
    state.lastPoint = null;
    if (inkCanvas.hasPointerCapture(e.pointerId)) {
      inkCanvas.releasePointerCapture(e.pointerId);
    }
    saveHistorySnapshot();
  }

  /* ------------------------------------------------------------------
   * 4. Undo / Redo, Clear & PNG Export
   * ------------------------------------------------------------------ */
  function saveHistorySnapshot() {
    const dataUrl = inkCanvas.toDataURL('image/png');
    if (state.historyIndex < state.history.length - 1) {
      state.history = state.history.slice(0, state.historyIndex + 1);
    }
    state.history.push(dataUrl);
    if (state.history.length > state.maxHistory) {
      state.history.shift();
    }
    state.historyIndex = state.history.length - 1;
  }

  function restoreHistorySnapshot(index) {
    if (index < 0 || index >= state.history.length) return;
    const img = new Image();
    img.onload = () => {
      const rect = sheetEl.getBoundingClientRect();
      inkCtx.clearRect(0, 0, rect.width, rect.height);
      inkCtx.drawImage(img, 0, 0, rect.width, rect.height);
    };
    img.src = state.history[index];
    state.historyIndex = index;
  }

  function undoStroke() {
    if (state.historyIndex > 0) {
      restoreHistorySnapshot(state.historyIndex - 1);
      announce('Undid last stroke');
    }
  }

  function redoStroke() {
    if (state.historyIndex < state.history.length - 1) {
      restoreHistorySnapshot(state.historyIndex + 1);
      announce('Redid stroke');
    }
  }

  function clearParchment() {
    const rect = sheetEl.getBoundingClientRect();
    inkCtx.clearRect(0, 0, rect.width, rect.height);
    saveHistorySnapshot();
    announce('Fresh parchment sheet prepared');
  }

  function exportArtworkPng() {
    const exportCanvas = document.createElement('canvas');
    exportCanvas.width = paperCanvas.width;
    exportCanvas.height = paperCanvas.height;
    const ctx = exportCanvas.getContext('2d');
    ctx.drawImage(paperCanvas, 0, 0);
    ctx.drawImage(inkCanvas, 0, 0);

    const link = document.createElement('a');
    link.download = `parchment-studio-${Date.now()}.png`;
    link.href = exportCanvas.toDataURL('image/png');
    link.click();
    announce('Saved calligraphy artwork as PNG');
  }

  /* ------------------------------------------------------------------
   * 5. Ambient Warm Dust Motes (Respects Reduced Motion & Visibility)
   * ------------------------------------------------------------------ */
  const dustMotes = Array.from({ length: 28 }, (_, i) => ({
    x: ((i * 73) % 100) / 100,
    y: ((i * 41) % 100) / 100,
    r: 0.9 + (i % 3) * 0.6,
    vx: 0.00004 + (i % 5) * 0.000015,
    vy: -0.00003 - (i % 4) * 0.000012,
    alpha: 0.14 + (i % 4) * 0.08
  }));

  let ambientRaf = null;
  const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');

  function resizeAmbientCanvas() {
    ambientCanvas.width = window.innerWidth;
    ambientCanvas.height = window.innerHeight;
  }

  function stepAmbient() {
    if (document.hidden || prefersReducedMotion.matches || !state.warmthOn) {
      ambientCtx.clearRect(0, 0, ambientCanvas.width, ambientCanvas.height);
      ambientRaf = null;
      return;
    }

    const w = ambientCanvas.width;
    const h = ambientCanvas.height;
    ambientCtx.clearRect(0, 0, w, h);

    for (const m of dustMotes) {
      m.x = (m.x + m.vx + 1) % 1;
      m.y = (m.y + m.vy + 1) % 1;
      ambientCtx.fillStyle = `rgba(255, 214, 138, ${m.alpha})`;
      ambientCtx.beginPath();
      ambientCtx.arc(m.x * w, m.y * h, m.r, 0, Math.PI * 2);
      ambientCtx.fill();
    }

    ambientRaf = requestAnimationFrame(stepAmbient);
  }

  function syncAmbientLoop() {
    if (!document.hidden && !prefersReducedMotion.matches && state.warmthOn) {
      if (!ambientRaf) {
        ambientRaf = requestAnimationFrame(stepAmbient);
      }
    } else if (ambientRaf) {
      cancelAnimationFrame(ambientRaf);
      ambientRaf = null;
      ambientCtx.clearRect(0, 0, ambientCanvas.width, ambientCanvas.height);
    }
  }

  /* ------------------------------------------------------------------
   * 6. UI Bindings
   * ------------------------------------------------------------------ */
  function bindControls() {
    // Artistic Background Switcher
    document.querySelectorAll('[data-bg-btn]').forEach((btn) => {
      btn.addEventListener('click', () => {
        state.bg = btn.dataset.bgBtn;
        document.body.dataset.bg = state.bg;
        document.querySelectorAll('[data-bg-btn]').forEach((b) => {
          const active = b === btn;
          b.classList.toggle('is-active', active);
          b.setAttribute('aria-pressed', String(active));
        });
        announce(`Studio atmosphere changed to ${btn.textContent}`);
      });
    });

    // Parchment Paper Switcher
    document.querySelectorAll('[data-paper-btn]').forEach((btn) => {
      btn.addEventListener('click', () => {
        state.paper = btn.dataset.paperBtn;
        document.body.dataset.paper = state.paper;
        document.querySelectorAll('[data-paper-btn]').forEach((b) => {
          const active = b === btn;
          b.classList.toggle('is-active', active);
          b.setAttribute('aria-pressed', String(active));
        });
        const rect = sheetEl.getBoundingClientRect();
        renderPaperTexture(rect.width, rect.height);
        renderGuides(rect.width, rect.height);
        renderTargets(rect.width, rect.height);
        announce(`Parchment changed to ${btn.textContent}`);
      });
    });

    // Ink Bottles
    document.querySelectorAll('.ink-bottle').forEach((btn) => {
      btn.addEventListener('click', () => {
        state.inkColor = btn.dataset.color;
        state.inkName = btn.querySelector('.ink-name').textContent;
        document.querySelectorAll('.ink-bottle').forEach((b) => {
          const selected = b === btn;
          b.classList.toggle('is-selected', selected);
          b.setAttribute('aria-checked', String(selected));
        });
        announce(`Dipped pen in ${state.inkName} ink`);
      });
    });

    // Calligraphy Equipment
    document.querySelectorAll('.pen-tool').forEach((btn) => {
      btn.addEventListener('click', () => {
        state.tool = btn.dataset.tool;
        const name = btn.querySelector('.pen-name').textContent;
        document.querySelectorAll('.pen-tool').forEach((b) => {
          const selected = b === btn;
          b.classList.toggle('is-selected', selected);
          b.setAttribute('aria-checked', String(selected));
        });
        announce(`Selected ${name}`);
      });
    });

    // Sliders & Guides
    const nibSizeInput = document.getElementById('nib-size');
    const nibSizeVal = document.getElementById('nib-size-val');
    nibSizeInput.addEventListener('input', () => {
      state.nibSize = Number(nibSizeInput.value);
      nibSizeVal.textContent = `${state.nibSize}px`;
    });

    const nibAngleInput = document.getElementById('nib-angle');
    const nibAngleVal = document.getElementById('nib-angle-val');
    nibAngleInput.addEventListener('input', () => {
      state.nibAngle = Number(nibAngleInput.value);
      nibAngleVal.textContent = `${state.nibAngle}°`;
    });

    const inkFlowInput = document.getElementById('ink-flow');
    const inkFlowVal = document.getElementById('ink-flow-val');
    inkFlowInput.addEventListener('input', () => {
      state.inkFlow = Number(inkFlowInput.value) / 100;
      inkFlowVal.textContent = `${inkFlowInput.value}%`;
    });

    const guideSelect = document.getElementById('guide-select');
    guideSelect.addEventListener('change', () => {
      state.guides = guideSelect.value;
      const rect = sheetEl.getBoundingClientRect();
      renderGuides(rect.width, rect.height);
      announce(`Guide lines set to ${guideSelect.options[guideSelect.selectedIndex].text}`);
    });

    // Top Action Buttons
    const candleBtn = document.getElementById('btn-candle-toggle');
    candleBtn.addEventListener('click', () => {
      state.warmthOn = !state.warmthOn;
      candleBtn.classList.toggle('is-active', state.warmthOn);
      candleBtn.setAttribute('aria-pressed', String(state.warmthOn));
      document.documentElement.style.setProperty('--candle-opacity', state.warmthOn ? '1' : '0.15');
      syncAmbientLoop();
      announce(state.warmthOn ? 'Warm candlelight enabled' : 'Warm candlelight dimmed');
    });

    document.getElementById('btn-undo').addEventListener('click', undoStroke);
    document.getElementById('btn-redo').addEventListener('click', redoStroke);
    document.getElementById('btn-clear').addEventListener('click', clearParchment);
    document.getElementById('btn-export').addEventListener('click', exportArtworkPng);

    // Phase 2, 3 & 4: Mechanical Iris, Player Controls & Game Architecture
    const openingInput = document.getElementById('aperture-opening');
    const fstopLabel = document.getElementById('aperture-fstop');
    const focusInput = document.getElementById('aperture-focus');
    const focusValLabel = document.getElementById('aperture-focus-val');
    const targetReadout = document.getElementById('target-readout');
    const captureCountEl = document.getElementById('capture-count');
    const galleryGridEl = document.getElementById('gallery-grid');
    const galleryDialog = document.getElementById('gallery-dialog');
    const controlsDialog = document.getElementById('controls-dialog');

    const hudLevelEl = document.getElementById('hud-level');
    const hudTargetsEl = document.getElementById('hud-targets');
    const hudTimerEl = document.getElementById('hud-timer');
    const illumMeterEl = document.getElementById('illumination-meter');
    const illumFillEl = document.getElementById('illum-fill');
    const objectiveTextEl = document.getElementById('objective-text');
    const hudFeedbackEl = document.getElementById('hud-feedback');
    const hudLockPill = document.getElementById('hud-lock-pill');
    const hudAccuracyEl = document.getElementById('hud-accuracy');
    const hudScoreEl = document.getElementById('hud-score');
    const hudComboEl = document.getElementById('hud-combo');
    const comboMeterEl = document.getElementById('combo-meter');
    const comboFillEl = document.getElementById('combo-fill');
    const hudBestEl = document.getElementById('hud-best');
    const btnGameAction = document.getElementById('btn-game-action');
    const btnGamePause = document.getElementById('btn-game-pause');
    const gameDialog = document.getElementById('game-dialog');
    const gameDialogTitle = document.getElementById('game-dialog-title');
    const gameStarsEl = document.getElementById('game-stars');
    const gameDialogDesc = document.getElementById('game-dialog-desc');
    const gameDialogStats = document.getElementById('game-dialog-stats');
    const btnGamePrimary = document.getElementById('btn-game-primary');
    const btnGameSecondary = document.getElementById('btn-game-secondary');

    let feedbackTimer = null;
    const showFeedback = (text, tone = 'good') => {
      hudFeedbackEl.textContent = text;
      hudFeedbackEl.className = `hud-feedback is-visible is-${tone}`;
      clearTimeout(feedbackTimer);
      feedbackTimer = setTimeout(() => {
        hudFeedbackEl.classList.remove('is-visible');
      }, 1700);
    };

    const redrawAperture = () => {
      const rect = sheetEl.getBoundingClientRect();
      renderAperture(rect.width, rect.height);
    };

    const isLevelUnlocked = (index) => {
      if (index <= 0) return true;
      if (index === 1) return Boolean(player.progress.level1Completed);
      return Boolean(player.progress.level1Completed) && (player.progress.highestLevel >= index + 1);
    };

    const updateLevelSelector = () => {
      document.querySelectorAll('[data-level-btn]').forEach((btn) => {
        const idx = Number(btn.dataset.levelBtn);
        const unlocked = isLevelUnlocked(idx);
        const active = idx === game.levelIndex;
        const lvl = LEVELS[idx];
        btn.disabled = !unlocked;
        btn.classList.toggle('is-locked', !unlocked);
        btn.classList.toggle('is-active', active);
        btn.textContent = unlocked ? String(lvl.id) : `${lvl.id} 🔒`;
        btn.title = unlocked
          ? `Level ${lvl.id}: ${lvl.name}`
          : idx === 1
            ? `Level 2: ${lvl.name} (Locked — Complete Level 1)`
            : `Level ${lvl.id}: ${lvl.name} (Locked)`;
      });
    };

    const updateGameHud = () => {
      const level = LEVELS[game.levelIndex];
      hudLevelEl.textContent = `Level ${level.id}/${LEVELS.length} · ${level.name}`;
      updateLevelSelector();
      const remaining = Math.max(0, level.targets.length - player.capturedTargets.size);
      hudTargetsEl.textContent = `${remaining} (${player.capturedTargets.size}/${level.targets.length})`;
      const illumPct = Math.round(game.illumination * 100);
      const secLeft = Math.ceil(game.timeLeft);
      hudTimerEl.textContent = game.state === GAME_STATES.PLAYING || game.state === GAME_STATES.PAUSED
        ? `${secLeft}s · ${illumPct}%`
        : `${level.timeLimit}s · 100%`;
      illumFillEl.style.width = `${game.state === GAME_STATES.PLAYING || game.state === GAME_STATES.PAUSED ? illumPct : 100}%`;
      illumMeterEl.classList.toggle('is-low', (game.state === GAME_STATES.PLAYING || game.state === GAME_STATES.PAUSED) && game.illumination <= 0.25);

      const accuracy = player.attempts > 0
        ? Math.round(((player.sharpHits + player.softHits) / player.attempts) * 100)
        : 100;
      hudAccuracyEl.textContent = game.state === GAME_STATES.MENU && player.attempts === 0 ? '--' : `${accuracy}%`;

      const candleLevel = (game.state === GAME_STATES.PLAYING || game.state === GAME_STATES.PAUSED)
        ? Math.max(0.08, game.illumination)
        : 1;
      document.documentElement.style.setProperty('--candle-opacity', state.warmthOn ? String(candleLevel) : '0.15');

      hudScoreEl.textContent = String(player.score);
      hudComboEl.textContent = `x${player.combo}`;
      const comboPct = player.combo > 1 ? Math.round((player.comboTimer / player.comboMaxTime) * 100) : 0;
      comboFillEl.style.width = `${Math.max(0, Math.min(100, comboPct))}%`;
      comboMeterEl.classList.toggle('is-hot', player.combo >= 3);
      hudBestEl.textContent = String(player.progress.highScore);

      const { alignmentPct, collisionState, needsFocus, sharpnessClass, obstructed } = game.collision;
      hudLockPill.dataset.lock = collisionState;
      hudLockPill.textContent = obstructed
        ? 'OBSTRUCTED · Ink Spill'
        : collisionState === 'locked'
          ? `SHARP · ${alignmentPct}%`
          : needsFocus
            ? `Sharpen Focus · ${alignmentPct}%`
            : `${sharpnessClass || 'BLURRED'} · ${alignmentPct}%`;

      btnGamePause.disabled = game.state !== GAME_STATES.PLAYING && game.state !== GAME_STATES.PAUSED;
      btnGamePause.textContent = game.state === GAME_STATES.PAUSED ? 'Resume' : 'Pause';
      btnGameAction.textContent = (game.state === GAME_STATES.PLAYING || game.state === GAME_STATES.PAUSED) ? 'Restart' : 'Start Trial';

      const activeTarget = TARGETS[state.aperture.targetIndex];
      if (game.state === GAME_STATES.MENU) {
        objectiveTextEl.innerHTML = 'Press <strong>Start Trial</strong> to begin Level 1, or sketch freely on the parchment.';
      } else if (game.state === GAME_STATES.PAUSED) {
        objectiveTextEl.textContent = 'Trial paused — press Resume or R to restart.';
      } else if (game.state === GAME_STATES.DEFEAT) {
        objectiveTextEl.textContent = 'Illumination faded — press Retry Level or R for an instant restart.';
      } else if (game.levelIndex === 0) {
        objectiveTextEl.innerHTML = collisionState === 'locked'
          ? `<strong>Locked onto ${activeTarget.name}!</strong> Press <kbd>Space</kbd> or <strong>Capture</strong>.`
          : `Level 1: Frame <strong>${activeTarget.name}</strong> with <kbd>WASD</kbd>/<kbd>Arrows</kbd> &amp; <kbd>Scroll</kbd>, then press <kbd>Space</kbd>.`;
      } else {
        const expectedIdx = level.requireSequence
          ? level.targets[player.capturedTargets.size]
          : state.aperture.targetIndex;
        const expectedTarget = TARGETS[expectedIdx] || activeTarget;
        const seqName = expectedTarget.name;
        const laneTag = level.splitLanes ? (expectedTarget.x < 0.5 ? ' [Lane I]' : ' [Lane II]') : '';
        objectiveTextEl.innerHTML = level.requireSequence
          ? `Sequence (${player.capturedTargets.size + 1}/${level.targets.length})${laneTag}: Capture <strong>${seqName}</strong> (<kbd>SHARP</kbd>)`
          : `Frame <strong>${activeTarget.name}</strong> cleanly (<kbd>SHARP</kbd>) (${player.capturedTargets.size}/${level.targets.length}).`;
      }
    };

    const setApertureOpening = (nextVal) => {
      state.aperture.opening = Math.min(1, Math.max(0, nextVal));
      openingInput.value = String(Math.round(state.aperture.opening * 100));
      fstopLabel.textContent = formatFStop(state.aperture.opening);
      updateGameHud();
    };

    const setFocusDepth = (nextVal) => {
      state.aperture.focusDepth = Math.min(1, Math.max(0, nextVal));
      focusInput.value = String(Math.round(state.aperture.focusDepth * 100));
      focusValLabel.textContent = `${focusInput.value}%`;
    };

    const setBladeCount = (count) => {
      state.aperture.blades = count;
      document.querySelectorAll('[data-blades]').forEach((b) => {
        const active = Number(b.dataset.blades) === count;
        b.classList.toggle('is-active', active);
        b.setAttribute('aria-pressed', String(active));
      });
      redrawAperture();
    };

    const switchTarget = (deltaOrIndex, isAbsolute = false) => {
      const len = TARGETS.length;
      state.aperture.targetIndex = isAbsolute
        ? ((deltaOrIndex % len) + len) % len
        : (state.aperture.targetIndex + deltaOrIndex + len) % len;
      const t = TARGETS[state.aperture.targetIndex];
      targetReadout.textContent = `Target ${state.aperture.targetIndex + 1}/${len} · ${t.name}`;
      const rect = sheetEl.getBoundingClientRect();
      renderGuides(rect.width, rect.height);
      renderTargets(rect.width, rect.height);
      redrawAperture();
      updateGameHud();
      announce(`Switched to target ${state.aperture.targetIndex + 1}: ${t.name}`);
    };

    const snapFocusToTarget = () => {
      const t = TARGETS[state.aperture.targetIndex];
      state.aperture.focusX = t.x;
      state.aperture.focusY = t.y;
      redrawAperture();
      updateGameHud();
      announce(`Focus locked onto ${t.name}`);
    };

    const openGameModal = (mode, stars = 0, perf = null) => {
      keysDown.clear();
      const level = LEVELS[game.levelIndex];
      gameDialog.classList.remove('is-victory', 'is-defeat');
      if (mode === 'VICTORY') {
        gameDialog.classList.add('is-victory');
        gameDialogTitle.textContent = 'Grand Illuminator Victory';
        gameStarsEl.textContent = '★ ★ ★';
        gameDialogDesc.textContent = `All ${LEVELS.length} Aperture Trials completed with master precision.`;
        btnGamePrimary.textContent = 'Play Again';
        btnGameSecondary.textContent = 'Free Studio';
      } else if (mode === 'DEFEAT' || mode === 'TIMEOUT') {
        gameDialog.classList.add('is-defeat');
        gameDialogTitle.textContent = 'Defeat · Illumination Faded';
        gameStarsEl.textContent = '✕ ✕ ✕';
        gameDialogDesc.textContent = `The studio candle burned out on Level ${level.id}: ${level.name}. Your unlocked levels and high score are preserved.`;
        btnGamePrimary.textContent = 'Retry Level (R)';
        btnGameSecondary.textContent = 'Free Studio';
      } else if (level.id === 1 && mode === 'LEVEL_COMPLETE') {
        gameDialog.classList.add('is-victory');
        gameDialogTitle.textContent = 'Level One Complete · Apprentice Verified';
        gameStarsEl.textContent = '★ '.repeat(stars).trim() + ' ☆'.repeat(3 - stars);
        gameDialogDesc.textContent = 'Victory confirmed! You mastered stationary framing, aperture sizing, and silhouette capture. Level 2 (Nocturnal) is now unlocked.';
        btnGamePrimary.textContent = 'Begin Level 2';
        btnGameSecondary.textContent = 'Replay Level 1';
      } else {
        gameDialog.classList.add('is-victory');
        gameDialogTitle.textContent = `Level ${level.id} Complete · ${level.name}`;
        gameStarsEl.textContent = '★ '.repeat(stars).trim() + ' ☆'.repeat(3 - stars);
        gameDialogDesc.textContent = 'Every target silhouette was framed and captured.';
        btnGamePrimary.textContent = 'Next Level';
        btnGameSecondary.textContent = 'Replay Level';
      }

      const accText = perf ? `${perf.accuracy}%` : '100%';
      const gradeText = perf ? perf.grade : 'A';
      const illumText = perf ? `${perf.illumPct}%` : `${Math.round(game.illumination * 100)}%`;

      gameDialogStats.innerHTML = `
        <div class="control-row"><span>Performance Grade</span><strong>Grade ${gradeText} · ${accText} Accuracy</strong></div>
        <div class="control-row"><span>Illumination Remaining</span><strong>${illumText} (+${perf ? perf.illumBonus : 0} pts)</strong></div>
        <div class="control-row"><span>Level Score / Total</span><strong>${player.levelScore} / ${player.score}</strong></div>
        <div class="control-row"><span>Sharp Captures / Best Combo</span><strong>${player.sharpHits} Sharp · x${player.bestCombo}</strong></div>
        <div class="control-row"><span>All-Time High Score</span><strong>${player.progress.highScore}</strong></div>
      `;
      if (!gameDialog.open) gameDialog.showModal();
    };

    const startLevel = (index) => {
      const targetIndex = Math.max(0, Math.min(LEVELS.length - 1, index));
      if (!isLevelUnlocked(targetIndex)) {
        announce(`Level ${targetIndex + 1} is locked. Complete Level 1 first.`);
        return;
      }
      game.levelIndex = targetIndex;
      const level = LEVELS[game.levelIndex];
      game.state = GAME_STATES.PLAYING;
      game.timeLeft = level.timeLimit;
      game.illumination = 1.0;
      player.levelScore = 0;
      player.combo = 1;
      player.comboTimer = 0;
      player.attempts = 0;
      player.sharpHits = 0;
      player.softHits = 0;
      player.misfires = 0;
      player.spillHits = 0;
      player.levelStartTime = performance.now();
      player.capturedTargets.clear();
      if (game.levelIndex === 0) {
        player.score = 0;
        player.bestCombo = 1;
      }

      if (!state.aperture.active) {
        state.aperture.active = true;
        apertureToggleBtn.classList.add('is-active');
        apertureToggleBtn.setAttribute('aria-pressed', 'true');
        apertureToggleBtn.querySelector('span:last-child').textContent = 'Iris Active';
      }

      TARGETS.forEach((t) => {
        t.x = t.baseX;
        t.y = t.baseY;
      });
      spawnLevelSpills(level);
      const rect = sheetEl.getBoundingClientRect();
      renderGuides(rect.width, rect.height);
      renderSpills(rect.width, rect.height, performance.now());
      setBladeCount(level.blades);
      if (game.levelIndex === 0) {
        setApertureOpening(0.52);
        setFocusDepth(0.75);
      }
      switchTarget(level.targets[0], true);
      updateGameHud();
      announce(`Started Level ${level.id}: ${level.name}`);
    };

    const completeLevel = (timedOut = false) => {
      const level = LEVELS[game.levelIndex];
      const illumPct = Math.round(game.illumination * 100);
      const accuracy = player.attempts > 0
        ? Math.round(((player.sharpHits + player.softHits) / player.attempts) * 100)
        : 0;

      if (timedOut) {
        game.state = GAME_STATES.DEFEAT;
        playSound('spill');
        updateGameHud();
        openGameModal('DEFEAT', 0, { accuracy, grade: 'F', illumPct: 0, illumBonus: 0 });
        return;
      }

      const illumBonus = Math.round(game.illumination * 250);
      player.levelScore += illumBonus;
      player.score += illumBonus;

      const stars = (game.illumination >= 0.55 && accuracy >= 75) ? 3 : (game.illumination >= 0.25 ? 2 : 1);
      const grade = stars === 3 && player.misfires === 0 ? 'S' : stars === 3 ? 'A' : stars === 2 ? 'B' : 'C';

      if (game.levelIndex === 0) {
        player.progress.level1Completed = true;
      }
      if (player.score > player.progress.highScore) {
        player.progress.highScore = player.score;
      }
      player.progress.highestLevel = Math.max(player.progress.highestLevel, Math.min(LEVELS.length, game.levelIndex + 2));
      player.progress.totalStars += stars;
      saveProgress(player.progress);

      const isFinal = game.levelIndex >= LEVELS.length - 1;
      game.state = isFinal ? GAME_STATES.VICTORY : GAME_STATES.LEVEL_COMPLETE;
      updateGameHud();
      openGameModal(isFinal ? 'VICTORY' : 'LEVEL_COMPLETE', stars, { accuracy, grade, illumPct, illumBonus });
    };

    const renderGallery = () => {
      captureCountEl.textContent = String(state.captures.length);
      if (state.captures.length === 0) {
        galleryGridEl.innerHTML = '<p class="gallery-empty">No silhouettes captured yet. Frame a target or calligraphy inside the iris and press <kbd>Space</kbd> or <strong>Capture</strong>.</p>';
        return;
      }
      galleryGridEl.innerHTML = '';
      state.captures.slice().reverse().forEach((cap) => {
        const card = document.createElement('div');
        card.className = 'gallery-card';

        const img = document.createElement('img');
        img.src = cap.url;
        img.alt = `${cap.targetName} silhouette captured at ${cap.fstop}`;

        const meta = document.createElement('div');
        meta.className = 'gallery-card-meta';
        const badge = `<span class="sharpness-badge is-${(cap.sharpnessClass || 'BLURRED').toLowerCase()}">${cap.sharpnessClass || 'BLURRED'} ${cap.focusScorePct ?? 0}%</span>`;
        meta.innerHTML = `<span>${cap.targetName} · ${cap.fstop}<br>${badge}</span>`;

        const dl = document.createElement('a');
        dl.href = cap.url;
        dl.download = `silhouette-${cap.targetId}-${cap.id}.png`;
        dl.className = 'icon-btn icon-btn-compact';
        dl.textContent = 'Save';

        meta.appendChild(dl);
        card.appendChild(img);
        card.appendChild(meta);
        galleryGridEl.appendChild(card);
      });
    };

    const captureSilhouette = () => {
      const rect = sheetEl.getBoundingClientRect();
      const { cx, cy, openR } = getApertureMetrics(rect.width, rect.height);
      if (!state.aperture.active || openR < 8) {
        announce('Open the iris aperture before capturing a silhouette');
        return;
      }

      const collision = checkApertureCollision(rect.width, rect.height);
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const size = Math.max(64, Math.round(openR * 2 * dpr));
      const capCanvas = document.createElement('canvas');
      capCanvas.width = size;
      capCanvas.height = size;
      const ctx = capCanvas.getContext('2d');

      ctx.beginPath();
      ctx.arc(size / 2, size / 2, size / 2, 0, Math.PI * 2);
      ctx.clip();

      const sx = (cx - openR) * dpr;
      const sy = (cy - openR) * dpr;
      const sw = openR * 2 * dpr;
      ctx.drawImage(paperCanvas, sx, sy, sw, sw, 0, 0, size, size);

      if (collision.blurPx > 0.25 && 'filter' in ctx) {
        ctx.filter = `blur(${collision.blurPx}px)`;
      }
      ctx.drawImage(targetsCanvas, sx, sy, sw, sw, 0, 0, size, size);
      ctx.drawImage(inkCanvas, sx, sy, sw, sw, 0, 0, size, size);
      ctx.filter = 'none';

      const target = TARGETS[state.aperture.targetIndex];
      state.captures.push({
        id: Date.now(),
        url: capCanvas.toDataURL('image/png'),
        targetId: target.id,
        targetName: target.name,
        fstop: formatFStop(state.aperture.opening).split(' · ')[0],
        sharpnessClass: collision.sharpnessClass,
        focusScorePct: collision.focusScorePct
      });
      renderGallery();

      // Scoring & Level Progression (distinguishes SHARP vs SOFT vs BLURRED)
      if (collision.isColliding) {
        const qualityMult = collision.sharpnessClass === 'SHARP' ? 1 : collision.sharpnessClass === 'SOFT' ? 0.5 : 0.15;
        const base = 100;
        const alignBonus = Math.round(collision.alignmentPct * 1.5);
        const lockBonus = collision.isLocked ? 75 : 0;
        const earned = Math.round((base + alignBonus + lockBonus) * qualityMult * player.combo);
        player.score += earned;
        player.levelScore += earned;
        player.combo = collision.sharpnessClass === 'SHARP' ? Math.min(8, player.combo + 1) : 1;
        player.comboTimer = player.combo > 1 ? player.comboMaxTime : 0;
        player.bestCombo = Math.max(player.bestCombo, player.combo);
        if (player.score > player.progress.highScore) {
          player.progress.highScore = player.score;
          saveProgress(player.progress);
        }
      } else {
        player.combo = 1;
      }

      if (game.state === GAME_STATES.PLAYING) {
        player.attempts += 1;
        const level = LEVELS[game.levelIndex];
        const minAccept = game.levelIndex === 0 ? 'SOFT' : 'SHARP';
        const accepted = collision.sharpnessClass === 'SHARP' || (minAccept === 'SOFT' && collision.sharpnessClass === 'SOFT');

        const expectedTargetIdx = level.requireSequence
          ? level.targets[player.capturedTargets.size]
          : state.aperture.targetIndex;
        const isCorrectTarget = level.requireSequence
          ? state.aperture.targetIndex === expectedTargetIdx
          : level.targets.includes(state.aperture.targetIndex);

        if (isCorrectTarget && collision.isLocked && accepted) {
          if (collision.sharpnessClass === 'SHARP') player.sharpHits += 1;
          else player.softHits += 1;

          if (level.splitLanes) {
            player.score += 40;
            player.levelScore += 40;
          }

          player.capturedTargets.add(state.aperture.targetIndex);
          const comboTimeExt = 0.08 + player.combo * 0.02;
          game.illumination = Math.min(1.0, game.illumination + comboTimeExt);
          game.timeLeft = Math.min(level.timeLimit, game.illumination * level.timeLimit);
          showFeedback(`${collision.sharpnessClass} Capture · x${player.combo} Combo · +${Math.round(comboTimeExt * 100)}% Light`, 'good');
          if (player.capturedTargets.size >= level.targets.length) {
            completeLevel(false);
          } else {
            const nextUncaptured = level.targets.find((idx) => !player.capturedTargets.has(idx));
            if (nextUncaptured !== undefined) {
              switchTarget(nextUncaptured, true);
            }
          }
        } else {
          player.misfires += 1;
          game.illumination = Math.max(0, game.illumination - 0.08);
          game.timeLeft = game.illumination * level.timeLimit;
          player.combo = 1;
          player.comboTimer = 0;
          showFeedback(`Misaligned (${collision.focusScorePct}%) · -8% Light`, 'warn');
          announce(`Misaligned capture (${collision.focusScorePct}%) — -8% illumination. Align & lock target first.`);
          if (game.illumination <= 0) {
            completeLevel(true);
          }
        }
      }

      state.aperture.shutterKick = Math.min(0.14, state.aperture.opening * 0.45);
      updateGameHud();
      sheetEl.classList.remove('is-capturing');
      void sheetEl.offsetWidth;
      sheetEl.classList.add('is-capturing');
      announce(`Captured ${target.name} silhouette (${state.captures.length} total)`);
    };

    const apertureToggleBtn = document.getElementById('btn-aperture-toggle');
    apertureToggleBtn.addEventListener('click', () => {
      state.aperture.active = !state.aperture.active;
      apertureToggleBtn.classList.toggle('is-active', state.aperture.active);
      apertureToggleBtn.setAttribute('aria-pressed', String(state.aperture.active));
      apertureToggleBtn.querySelector('span:last-child').textContent = state.aperture.active ? 'Iris Active' : 'Iris Off';
      redrawAperture();
      announce(state.aperture.active ? 'Mechanical iris aperture enabled' : 'Mechanical iris aperture hidden');
    });

    openingInput.addEventListener('input', () => {
      setApertureOpening(Number(openingInput.value) / 100);
    });

    focusInput.addEventListener('input', () => {
      setFocusDepth(Number(focusInput.value) / 100);
    });

    document.querySelectorAll('[data-blades]').forEach((btn) => {
      btn.addEventListener('click', () => {
        state.aperture.blades = Number(btn.dataset.blades);
        document.querySelectorAll('[data-blades]').forEach((b) => {
          const active = b === btn;
          b.classList.toggle('is-active', active);
          b.setAttribute('aria-pressed', String(active));
        });
        redrawAperture();
        announce(`Iris set to ${state.aperture.blades} shutter blades`);
      });
    });

    const constrainBtn = document.getElementById('btn-constrain-ink');
    constrainBtn.addEventListener('click', () => {
      state.aperture.constrainInk = !state.aperture.constrainInk;
      constrainBtn.classList.toggle('is-active', state.aperture.constrainInk);
      constrainBtn.setAttribute('aria-pressed', String(state.aperture.constrainInk));
      announce(state.aperture.constrainInk ? 'Ink constrained inside aperture opening' : 'Ink constraint released');
    });

    const moveFocusBtn = document.getElementById('btn-move-focus');
    moveFocusBtn.addEventListener('click', () => {
      state.aperture.moveFocus = !state.aperture.moveFocus;
      moveFocusBtn.classList.toggle('is-active', state.aperture.moveFocus);
      moveFocusBtn.setAttribute('aria-pressed', String(state.aperture.moveFocus));
      document.body.classList.toggle('is-moving-focus', state.aperture.moveFocus);
      redrawAperture();
      announce(state.aperture.moveFocus ? 'Move focus mode active. Drag on parchment to reposition.' : 'Drawing mode active');
    });

    document.getElementById('btn-center-focus').addEventListener('click', () => {
      state.aperture.focusX = 0.5;
      state.aperture.focusY = 0.5;
      redrawAperture();
      updateGameHud();
      announce('Central focus mechanism centered');
    });

    document.getElementById('btn-prev-target').addEventListener('click', () => switchTarget(-1));
    document.getElementById('btn-next-target').addEventListener('click', () => switchTarget(1));
    document.getElementById('btn-capture-silhouette').addEventListener('click', captureSilhouette);
    document.getElementById('btn-gallery').addEventListener('click', () => galleryDialog.showModal());
    document.getElementById('btn-controls-help').addEventListener('click', () => controlsDialog.showModal());

    // Game HUD & Dialog Controls
    document.querySelectorAll('[data-level-btn]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const idx = Number(btn.dataset.levelBtn);
        if (!isLevelUnlocked(idx)) return;
        startLevel(idx);
      });
    });

    const togglePause = () => {
      if (game.state === GAME_STATES.PLAYING) {
        game.state = GAME_STATES.PAUSED;
        keysDown.clear();
        showFeedback('Trial Paused', 'warn');
        announce('Trial paused');
      } else if (game.state === GAME_STATES.PAUSED && !gameDialog.open) {
        game.state = GAME_STATES.PLAYING;
        game.lastFrameTime = performance.now();
        showFeedback('Trial Resumed', 'good');
        announce('Trial resumed');
      }
      updateGameHud();
    };

    btnGameAction.addEventListener('click', () => {
      keysDown.clear();
      const resumeSame = game.state === GAME_STATES.PLAYING || game.state === GAME_STATES.PAUSED || game.state === GAME_STATES.DEFEAT;
      startLevel(resumeSame ? game.levelIndex : 0);
    });

    btnGamePause.addEventListener('click', togglePause);

    btnGamePrimary.addEventListener('click', () => {
      gameDialog.close();
      if (game.state === GAME_STATES.VICTORY) {
        startLevel(0);
      } else if (game.state === GAME_STATES.LEVEL_COMPLETE) {
        startLevel(game.levelIndex + 1);
      } else {
        startLevel(game.levelIndex);
      }
    });

    btnGameSecondary.addEventListener('click', () => {
      gameDialog.close();
      if (game.state === GAME_STATES.LEVEL_COMPLETE) {
        startLevel(game.levelIndex);
      } else {
        game.state = GAME_STATES.MENU;
        updateGameHud();
        announce('Returned to Free Studio mode');
      }
    });

    document.getElementById('btn-game-dialog-close').addEventListener('click', () => {
      gameDialog.close();
      if (game.state === GAME_STATES.PAUSED || game.state === GAME_STATES.DEFEAT || game.state === GAME_STATES.VICTORY || game.state === GAME_STATES.LEVEL_COMPLETE) {
        game.state = GAME_STATES.MENU;
        updateGameHud();
      }
    });

    // Canvas Pointer & Wheel Events
    inkCanvas.addEventListener('pointerdown', onPointerDown);
    inkCanvas.addEventListener('pointermove', onPointerMove);
    inkCanvas.addEventListener('pointerup', onPointerUp);
    inkCanvas.addEventListener('pointercancel', onPointerUp);

    inkCanvas.addEventListener('wheel', (e) => {
      if (!state.aperture.active) return;
      e.preventDefault();
      const dir = e.deltaY < 0 ? 1 : -1;
      if (e.ctrlKey) {
        setFocusDepth(state.aperture.focusDepth + dir * 0.05);
      } else if (e.altKey) {
        state.aperture.ringSpin += dir * (Math.PI / 24);
      } else {
        setApertureOpening(state.aperture.opening + dir * 0.04);
      }
    }, { passive: false });

    // Responsive Keyboard Player Controls (Continuous via keysDown + Instant triggers)
    window.addEventListener('keydown', (e) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'z') {
        e.preventDefault();
        if (e.shiftKey) redoStroke();
        else undoStroke();
        return;
      }
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'y') {
        e.preventDefault();
        redoStroke();
        return;
      }

      const tag = document.activeElement?.tagName;
      if (tag === 'INPUT' || tag === 'SELECT' || tag === 'TEXTAREA') return;
      if (galleryDialog.open || controlsDialog.open) return;

      const key = e.key.toLowerCase();
      if (key === 'r' && !e.ctrlKey && !e.metaKey) {
        e.preventDefault();
        if (gameDialog.open) gameDialog.close();
        keysDown.clear();
        startLevel(game.levelIndex);
        showFeedback(`Instant Restart · Level ${LEVELS[game.levelIndex].id}`, 'good');
        return;
      }

      if (gameDialog.open) return;
      keysDown.add(key);
      if (e.shiftKey) keysDown.add('shift');

      if (['arrowleft', 'arrowright', 'arrowup', 'arrowdown', '[', ']', '-', '='].includes(key)) {
        e.preventDefault();
      }

      if (key === 'f') {
        e.preventDefault();
        snapFocusToTarget();
      } else if (key === 'c') {
        e.preventDefault();
        state.aperture.focusX = 0.5;
        state.aperture.focusY = 0.5;
        redrawAperture();
        updateGameHud();
        announce('Central focus mechanism centered');
      } else if (key === 'n') {
        e.preventDefault();
        switchTarget(1);
      } else if (key === 'p') {
        e.preventDefault();
        switchTarget(-1);
      } else if (/^[1-8]$/.test(e.key)) {
        e.preventDefault();
        switchTarget(Number(e.key) - 1, true);
      } else if (e.code === 'Space' && tag !== 'BUTTON') {
        e.preventDefault();
        captureSilhouette();
      } else if (e.key === 'Escape' && (game.state === GAME_STATES.PLAYING || game.state === GAME_STATES.PAUSED)) {
        e.preventDefault();
        togglePause();
      }
    });

    window.addEventListener('keyup', (e) => {
      keysDown.delete(e.key.toLowerCase());
      if (!e.shiftKey) keysDown.delete('shift');
    });

    window.addEventListener('blur', () => keysDown.clear());

    // Unified 60fps Game Animation Loop (Continuous Controls, Timer & Collision Sync)
    function gameLoop(timestamp) {
      if (!game.lastFrameTime) game.lastFrameTime = timestamp;
      const dt = Math.min(0.05, (timestamp - game.lastFrameTime) / 1000);
      game.lastFrameTime = timestamp;

      if (!document.hidden && game.state !== GAME_STATES.PAUSED) {
        let apertureChanged = false;
        const moveSpeed = (keysDown.has('shift') ? 0.58 : 0.28) * dt;
        const bladeSpeed = 0.55 * dt;
        const spinSpeed = 1.8 * dt;

        if (keysDown.has('arrowleft') || keysDown.has('a')) {
          state.aperture.focusX = Math.max(0.12, state.aperture.focusX - moveSpeed);
          apertureChanged = true;
        }
        if (keysDown.has('arrowright') || keysDown.has('d')) {
          state.aperture.focusX = Math.min(0.88, state.aperture.focusX + moveSpeed);
          apertureChanged = true;
        }
        if (keysDown.has('arrowup') || keysDown.has('w')) {
          state.aperture.focusY = Math.max(0.12, state.aperture.focusY - moveSpeed);
          apertureChanged = true;
        }
        if (keysDown.has('arrowdown') || keysDown.has('s')) {
          state.aperture.focusY = Math.min(0.88, state.aperture.focusY + moveSpeed);
          apertureChanged = true;
        }
        if (keysDown.has('[') || keysDown.has('-')) {
          state.aperture.opening = Math.max(0, state.aperture.opening - bladeSpeed);
          openingInput.value = String(Math.round(state.aperture.opening * 100));
          fstopLabel.textContent = formatFStop(state.aperture.opening);
          apertureChanged = true;
        }
        if (keysDown.has(']') || keysDown.has('=')) {
          state.aperture.opening = Math.min(1, state.aperture.opening + bladeSpeed);
          openingInput.value = String(Math.round(state.aperture.opening * 100));
          fstopLabel.textContent = formatFStop(state.aperture.opening);
          apertureChanged = true;
        }
        if (keysDown.has('q')) {
          state.aperture.ringSpin -= spinSpeed;
          apertureChanged = true;
        }
        if (keysDown.has('e')) {
          state.aperture.ringSpin += spinSpeed;
          apertureChanged = true;
        }
        if (keysDown.has('z')) {
          setFocusDepth(state.aperture.focusDepth - 0.65 * dt);
          apertureChanged = true;
        }
        if (keysDown.has('x')) {
          setFocusDepth(state.aperture.focusDepth + 0.65 * dt);
          apertureChanged = true;
        }

        // Smooth exponential mechanical damping for blades, focus, and ring rotation
        const damp = 1 - Math.exp(-16 * dt);
        const fastDamp = 1 - Math.exp(-22 * dt);
        const ap = state.aperture;

        const dOpen = ap.opening - ap.renderOpening;
        const dSpin = ap.ringSpin - ap.renderRingSpin;
        const dFx = ap.focusX - ap.renderFocusX;
        const dFy = ap.focusY - ap.renderFocusY;
        const dFocus = ap.focusDepth - ap.renderFocusDepth;

        if (Math.abs(dOpen) > 0.0002) { ap.renderOpening += dOpen * damp; apertureChanged = true; }
        else ap.renderOpening = ap.opening;

        if (Math.abs(dSpin) > 0.0002) { ap.renderRingSpin += dSpin * damp; apertureChanged = true; }
        else ap.renderRingSpin = ap.ringSpin;

        if (Math.abs(dFx) > 0.0002) { ap.renderFocusX += dFx * damp; apertureChanged = true; }
        else ap.renderFocusX = ap.focusX;

        if (Math.abs(dFy) > 0.0002) { ap.renderFocusY += dFy * damp; apertureChanged = true; }
        else ap.renderFocusY = ap.focusY;

        if (Math.abs(dFocus) > 0.0002) { ap.renderFocusDepth += dFocus * damp; apertureChanged = true; }
        else ap.renderFocusDepth = ap.focusDepth;

        if (ap.shutterKick > 0.0005) {
          ap.shutterKick *= (1 - fastDamp);
          apertureChanged = true;
        } else {
          ap.shutterKick = 0;
        }

        let needsApertureRedraw = apertureChanged;
        let needsHudRefresh = apertureChanged;

        if (game.state === GAME_STATES.PLAYING) {
          const level = LEVELS[game.levelIndex];
          const w = sheetEl.clientWidth || 800;
          const h = sheetEl.clientHeight || 500;

          if (level.driftSpeed > 0) {
            const phase = timestamp * 0.0012;
            level.targets.forEach((idx, order) => {
              if (player.capturedTargets.has(idx)) return;
              const t = TARGETS[idx];
              const radius = level.driftSpeed * 1.6;
              const minTx = level.splitLanes ? (t.baseX < 0.5 ? 0.14 : 0.56) : 0.16;
              const maxTx = level.splitLanes ? (t.baseX < 0.5 ? 0.44 : 0.86) : 0.84;
              t.x = Math.min(maxTx, Math.max(minTx, t.baseX + Math.cos(phase + order * 1.7) * radius));
              t.y = Math.min(0.82, Math.max(0.18, t.baseY + Math.sin(phase * 1.3 + order * 2.1) * radius));
            });
            renderTargets(w, h);
            needsApertureRedraw = true;
          }

          if (game.spills.length > 0) {
            game.spillCooldown = Math.max(0, game.spillCooldown - dt);
            const minDim = Math.min(w, h);
            const { cx, cy } = getApertureMetrics(w, h);
            let spillHit = false;

            const chaos = level.hazardChaos || 0;
            const surge = chaos > 0 ? 1 + 0.35 * Math.sin(timestamp * 0.004) : 1;

            game.spills.forEach((s) => {
              if (chaos > 0) {
                const steer = Math.sin(timestamp * 0.0032 + s.seed * 3.1) * chaos * dt;
                const cosS = Math.cos(steer);
                const sinS = Math.sin(steer);
                const nvx = s.vx * cosS - s.vy * sinS;
                const nvy = s.vx * sinS + s.vy * cosS;
                s.vx = nvx;
                s.vy = nvy;
              }
              s.x += s.vx * surge * dt;
              s.y += s.vy * surge * dt;
              const minX = s.minX ?? 0.14;
              const maxX = s.maxX ?? 0.86;
              if (s.x < minX || s.x > maxX) { s.vx *= -1; s.x = Math.min(maxX, Math.max(minX, s.x)); }
              if (s.y < 0.16 || s.y > 0.84) { s.vy *= -1; s.y = Math.min(0.84, Math.max(0.16, s.y)); }

              const sx = s.x * w;
              const sy = s.y * h;
              const sr = s.rNorm * minDim;
              if (game.spillCooldown <= 0 && Math.hypot(cx - sx, cy - sy) < sr + 14) {
                spillHit = true;
              }
            });

            renderSpills(w, h, timestamp);
            needsApertureRedraw = true;

            if (spillHit) {
              game.spillCooldown = 1.4;
              game.illumination = Math.max(0, game.illumination - 0.12);
              game.timeLeft = game.illumination * level.timeLimit;
              player.combo = 1;
              player.comboTimer = 0;
              player.spillHits += 1;
              state.aperture.shutterKick = 0.1;
              playSound('spill');
              sheetEl.classList.remove('is-spill-hit');
              void sheetEl.offsetWidth;
              sheetEl.classList.add('is-spill-hit');
              showFeedback('Ink Spill Hit! -12% Light', 'warn');
              needsHudRefresh = true;
              announce('Ink spill collision! -12% illumination');
            }
          }

          const prevPct = Math.round(game.illumination * 100);
          game.illumination = Math.max(0, game.illumination - dt / level.timeLimit);
          game.timeLeft = game.illumination * level.timeLimit;

          if (player.combo > 1) {
            player.comboTimer = Math.max(0, player.comboTimer - dt);
            const cPct = Math.round((player.comboTimer / player.comboMaxTime) * 100);
            comboFillEl.style.width = `${cPct}%`;
            if (player.comboTimer <= 0) {
              player.combo = 1;
              needsHudRefresh = true;
              announce('Combo streak expired');
            }
          }

          if (Math.round(game.illumination * 100) !== prevPct) {
            needsHudRefresh = true;
          }
          if (game.illumination <= 0) {
            completeLevel(true);
            needsApertureRedraw = false;
            needsHudRefresh = false;
          }
        }

        if (needsApertureRedraw) {
          redrawAperture();
        }
        if (needsHudRefresh) {
          updateGameHud();
        }
      }

      game.rafId = requestAnimationFrame(gameLoop);
    }

    updateGameHud();
    game.rafId = requestAnimationFrame(gameLoop);

    window.addEventListener('resize', resizeStudioCanvases);
    document.addEventListener('visibilitychange', syncAmbientLoop);
    prefersReducedMotion.addEventListener('change', syncAmbientLoop);
  }

  // Initialize Studio
  bindControls();
  resizeStudioCanvases();
  syncAmbientLoop();
})();
