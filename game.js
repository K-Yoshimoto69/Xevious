const canvas = document.getElementById("game");
const ctx = canvas.getContext("2d");

const WORLD = {
  width: canvas.width,
  height: canvas.height,
};

const keys = new Set();
window.addEventListener("keydown", (e) => keys.add(e.key.toLowerCase()));
window.addEventListener("keyup", (e) => keys.delete(e.key.toLowerCase()));

const audioCtx = new (window.AudioContext || window.webkitAudioContext)();
const masterGain = audioCtx.createGain();
const sfxGain = audioCtx.createGain();
const bgmGain = audioCtx.createGain();
masterGain.gain.value = 0.9;
sfxGain.gain.value = 1.0;
bgmGain.gain.value = 0.38;
sfxGain.connect(masterGain);
bgmGain.connect(masterGain);
masterGain.connect(audioCtx.destination);

const bgm = {
  started: false,
  mode: "normal",
  step: 0,
  nextTime: 0,
  victoryUntil: 0,
  theme: 0,
};

window.addEventListener("keydown", () => {
  if (audioCtx.state === "suspended") audioCtx.resume();
  if (!bgm.started) {
    bgm.started = true;
    bgm.nextTime = audioCtx.currentTime + 0.05;
  }
});
window.addEventListener("keydown", (e) => {
  if (e.key.toLowerCase() !== "m" || e.repeat) return;
  bgm.theme = (bgm.theme + 1) % 2;
  if (bgm.mode === "normal") {
    bgm.step = 0;
    bgm.nextTime = Math.max(bgm.nextTime, audioCtx.currentTime + 0.03);
  }
});

function playTone(type, freq, duration, volume, sweep = 0) {
  const now = audioCtx.currentTime;
  const osc = audioCtx.createOscillator();
  const gain = audioCtx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, now);
  if (sweep !== 0) {
    osc.frequency.exponentialRampToValueAtTime(Math.max(40, freq + sweep), now + duration);
  }
  gain.gain.setValueAtTime(0.0001, now);
  gain.gain.exponentialRampToValueAtTime(volume, now + 0.01);
  gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);
  osc.connect(gain);
  gain.connect(sfxGain);
  osc.start(now);
  osc.stop(now + duration);
}

function playToneAt(delay, type, freq, duration, volume, sweep = 0) {
  const now = audioCtx.currentTime + delay;
  const osc = audioCtx.createOscillator();
  const gain = audioCtx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, now);
  if (sweep !== 0) {
    osc.frequency.exponentialRampToValueAtTime(Math.max(40, freq + sweep), now + duration);
  }
  gain.gain.setValueAtTime(0.0001, now);
  gain.gain.exponentialRampToValueAtTime(volume, now + 0.006);
  gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);
  osc.connect(gain);
  gain.connect(sfxGain);
  osc.start(now);
  osc.stop(now + duration);
}

function playNoise(duration, volume) {
  const now = audioCtx.currentTime;
  const bufferSize = Math.floor(audioCtx.sampleRate * duration);
  const buffer = audioCtx.createBuffer(1, bufferSize, audioCtx.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < bufferSize; i += 1) {
    data[i] = (Math.random() * 2 - 1) * (1 - i / bufferSize);
  }
  const source = audioCtx.createBufferSource();
  const gain = audioCtx.createGain();
  source.buffer = buffer;
  gain.gain.value = volume;
  source.connect(gain);
  gain.connect(sfxGain);
  source.start(now);
}

function playMusicToneAt(time, type, freq, duration, volume) {
  const osc = audioCtx.createOscillator();
  const gain = audioCtx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, time);
  gain.gain.setValueAtTime(0.0001, time);
  gain.gain.linearRampToValueAtTime(volume, time + 0.01);
  gain.gain.exponentialRampToValueAtTime(0.0001, time + duration);
  osc.connect(gain);
  gain.connect(bgmGain);
  osc.start(time);
  osc.stop(time + duration + 0.02);
}

function setBgmMode(mode) {
  if (bgm.mode === mode) return;
  bgm.mode = mode;
  bgm.step = 0;
  bgm.nextTime = Math.max(bgm.nextTime, audioCtx.currentTime + 0.02);
}

function tickBgm() {
  if (!bgm.started || audioCtx.state !== "running") return;
  if (bgm.mode === "victory" && audioCtx.currentTime >= bgm.victoryUntil) {
    setBgmMode("normal");
  }
  const scheduleAhead = 0.16;
  while (bgm.nextTime < audioCtx.currentTime + scheduleAhead) {
    if (bgm.mode === "normal") {
      const melodyA = [659, 784, 880, 784, 988, 1047, 880, 784];
      const bassA = [220, 0, 247, 0, 196, 0, 220, 0];
      const melodyB = [523, 659, 784, 659, 587, 698, 784, 880];
      const bassB = [196, 0, 196, 0, 220, 0, 247, 0];
      const melody = bgm.theme === 0 ? melodyA : melodyB;
      const bass = bgm.theme === 0 ? bassA : bassB;
      const note = melody[bgm.step % melody.length];
      playMusicToneAt(bgm.nextTime, "square", note, 0.16, 0.03);
      const bassNote = bass[bgm.step % bass.length];
      if (bassNote > 0) {
        playMusicToneAt(bgm.nextTime, "triangle", bassNote, 0.18, 0.025);
      }
    } else if (bgm.mode === "boss") {
      const drone = [147, 139, 131, 139, 123, 131, 117, 123];
      const pulse = [392, 0, 349, 0, 330, 0, 294, 0];
      const d = drone[bgm.step % drone.length];
      playMusicToneAt(bgm.nextTime, "sawtooth", d, 0.24, 0.03);
      const p = pulse[bgm.step % pulse.length];
      if (p > 0) {
        playMusicToneAt(bgm.nextTime + 0.02, "square", p, 0.08, 0.018);
      }
    } else {
      const fanfare = [784, 988, 1175, 1568, 1319, 1568, 1760, 2093];
      const note = fanfare[bgm.step % fanfare.length];
      playMusicToneAt(bgm.nextTime, "square", note, 0.16, 0.038);
      if (bgm.step % 2 === 0) {
        playMusicToneAt(bgm.nextTime, "triangle", note / 2, 0.2, 0.03);
      }
    }
    bgm.step += 1;
    bgm.nextTime += 0.2;
  }
}

const se = {
  shot() {
    playTone("square", 1380, 0.028, 0.03, -520);
    playToneAt(0.02, "square", 1220, 0.02, 0.022, -300);
  },
  blaster() {
    playTone("square", 300, 0.11, 0.05, -120);
    playToneAt(0.05, "square", 190, 0.14, 0.038, -60);
    playNoise(0.09, 0.02);
  },
  hit() {
    playTone("square", 980, 0.02, 0.025, -130);
    playToneAt(0.024, "square", 760, 0.018, 0.018, -120);
  },
  explode() {
    playTone("square", 980, 0.028, 0.03, -220);
    playToneAt(0.03, "square", 1180, 0.03, 0.028, -180);
    playNoise(0.05, 0.012);
  },
  damage() {
    playTone("sawtooth", 260, 0.09, 0.06, -170);
    playToneAt(0.07, "square", 160, 0.16, 0.05, -90);
  },
  option() {
    playTone("square", 620, 0.05, 0.03, 120);
    playToneAt(0.05, "square", 930, 0.07, 0.03, 150);
    playToneAt(0.11, "square", 1220, 0.08, 0.025, 180);
  },
  bossAlert() {
    playTone("sawtooth", 180, 0.22, 0.06, 140);
    playToneAt(0.14, "sawtooth", 140, 0.25, 0.06, -60);
  },
  bossDown() {
    playTone("sawtooth", 520, 0.11, 0.05, -200);
    playToneAt(0.08, "sawtooth", 360, 0.15, 0.05, -160);
    playToneAt(0.18, "triangle", 180, 0.35, 0.05, -70);
    playNoise(0.28, 0.05);
  },
};

const state = {
  running: true,
  score: 0,
  time: 0,
  spawnTimer: 0,
  groundSpawnTimer: 0,
  optionSpawnTimer: 8,
  bossScoreThreshold: 100000,
  dualBossScoreThreshold: 200000,
  allClearTimer: 0,
  allClearAwarded: false,
  bonusTextTimer: 0,
  bonusText: "",
  waveSeed: 0,
  groundScroll: 0,
  boss: null,
  boss2: null,
  bossBeams: [],
  bossDefeated: false,
  dualBossDefeated: false,
  player: {
    x: WORLD.width / 2,
    y: WORLD.height - 80,
    r: 12,
    speed: 320,
    vx: 0,
    vy: 0,
    bank: 0,
    cooldown: 0,
    bombCooldown: 0,
    optionLevel: 0,
    invuln: 0,
    hp: 3,
  },
  bullets: [],
  bombs: [],
  options: [],
  enemies: [],
  groundTargets: [],
  explosions: [],
  stars: Array.from({ length: 70 }, () => ({
    x: Math.random() * WORLD.width,
    y: Math.random() * WORLD.height,
    s: 1 + Math.random() * 2,
    v: 30 + Math.random() * 60,
  })),
};

function makeSprite(w, h, painter) {
  const sprite = document.createElement("canvas");
  sprite.width = w;
  sprite.height = h;
  const sctx = sprite.getContext("2d");
  painter(sctx, w, h);
  return sprite;
}

const sprites = {
  player: makeSprite(56, 56, (sctx, w, h) => {
    sctx.translate(w / 2, h / 2);
    sctx.fillStyle = "#9be7ff";
    sctx.beginPath();
    sctx.moveTo(0, -21);
    sctx.lineTo(-16, 12);
    sctx.lineTo(-5, 9);
    sctx.lineTo(0, 17);
    sctx.lineTo(5, 9);
    sctx.lineTo(16, 12);
    sctx.closePath();
    sctx.fill();
    sctx.fillStyle = "#2c95bf";
    sctx.fillRect(-2, -5, 4, 21);
    sctx.fillStyle = "#e4f8ff";
    sctx.beginPath();
    sctx.arc(0, -6, 4, 0, Math.PI * 2);
    sctx.fill();
  }),
  enemy: makeSprite(44, 44, (sctx, w, h) => {
    sctx.translate(w / 2, h / 2);
    sctx.fillStyle = "#ff7a8e";
    sctx.beginPath();
    sctx.moveTo(0, -14);
    sctx.lineTo(-15, -3);
    sctx.lineTo(-12, 8);
    sctx.lineTo(0, 14);
    sctx.lineTo(12, 8);
    sctx.lineTo(15, -3);
    sctx.closePath();
    sctx.fill();
    sctx.fillStyle = "#7f1f30";
    sctx.fillRect(-3, -8, 6, 12);
    sctx.fillStyle = "#ffc7cf";
    sctx.fillRect(-1, 7, 2, 5);
  }),
  turret: makeSprite(40, 40, (sctx, w, h) => {
    sctx.translate(w / 2, h / 2);
    sctx.fillStyle = "#7bd889";
    sctx.beginPath();
    sctx.arc(0, 0, 12, 0, Math.PI * 2);
    sctx.fill();
    sctx.fillStyle = "#31573a";
    sctx.fillRect(-5, -3, 10, 6);
    sctx.fillRect(-2, -9, 4, 6);
  }),
  core: makeSprite(48, 48, (sctx, w, h) => {
    sctx.translate(w / 2, h / 2);
    sctx.fillStyle = "#94ef9f";
    sctx.beginPath();
    sctx.moveTo(0, -16);
    sctx.lineTo(14, -6);
    sctx.lineTo(14, 6);
    sctx.lineTo(0, 16);
    sctx.lineTo(-14, 6);
    sctx.lineTo(-14, -6);
    sctx.closePath();
    sctx.fill();
    sctx.fillStyle = "#2a5b33";
    sctx.fillRect(-4, -10, 8, 20);
    sctx.fillStyle = "#ddffe1";
    sctx.fillRect(-2, -3, 4, 6);
  }),
};

function reset() {
  state.running = true;
  state.score = 0;
  state.time = 0;
  state.spawnTimer = 0;
  state.groundSpawnTimer = 0;
  state.optionSpawnTimer = 8;
  state.waveSeed = 0;
  state.allClearTimer = 0;
  state.allClearAwarded = false;
  state.bonusTextTimer = 0;
  state.bonusText = "";
  state.groundScroll = 0;
  state.boss = null;
  state.boss2 = null;
  state.bossBeams.length = 0;
  state.bossDefeated = false;
  state.dualBossDefeated = false;
  state.bullets.length = 0;
  state.bombs.length = 0;
  state.options.length = 0;
  state.enemies.length = 0;
  state.groundTargets.length = 0;
  state.explosions.length = 0;
  state.player.x = WORLD.width / 2;
  state.player.y = WORLD.height - 80;
  state.player.vx = 0;
  state.player.vy = 0;
  state.player.bank = 0;
  state.player.hp = 3;
  state.player.cooldown = 0;
  state.player.bombCooldown = 0;
  state.player.optionLevel = 0;
  state.player.invuln = 0;
  setBgmMode("normal");
}

function clamp(v, min, max) {
  return Math.max(min, Math.min(max, v));
}

function circleHit(a, b) {
  const dx = a.x - b.x;
  const dy = a.y - b.y;
  const rr = a.r + b.r;
  return dx * dx + dy * dy <= rr * rr;
}

function spawnExplosion(x, y, baseColor = "#ff9d5f") {
  for (let i = 0; i < 18; i += 1) {
    const angle = Math.random() * Math.PI * 2;
    const speed = 40 + Math.random() * 180;
    state.explosions.push({
      x,
      y,
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed,
      life: 0.35 + Math.random() * 0.3,
      maxLife: 0.65,
      size: 1 + Math.random() * 3,
      color: Math.random() < 0.45 ? "#ffd27a" : baseColor,
    });
  }
}

function spawnEnemyWave() {
  const rowY = -24;
  const formation = 3 + Math.floor(Math.random() * 3);
  const spacing = 58;
  const centerX = WORLD.width * (0.25 + Math.random() * 0.5);
  const wave = state.waveSeed++;
  for (let i = 0; i < formation; i += 1) {
    const r = 11 + Math.random() * 8;
    const offset = i - (formation - 1) / 2;
    state.enemies.push({
      x: clamp(centerX + offset * spacing, r + 8, WORLD.width - r - 8),
      y: rowY - Math.abs(offset) * 10,
      r,
      speed: 95 + Math.random() * 60 + Math.min(140, state.time * 2.5),
      driftAmp: 25 + Math.random() * 45,
      driftFreq: 1.3 + Math.random() * 0.9,
      phase: wave * 0.7 + i * 0.6,
    });
  }
}

function spawnGroundTarget() {
  const type = Math.random() < 0.7 ? "turret" : "core";
  state.groundTargets.push({
    x: 24 + Math.random() * (WORLD.width - 48),
    y: -20,
    r: type === "turret" ? 11 : 15,
    hp: type === "turret" ? 1 : 2,
    type,
  });
}

function spawnOptionItem() {
  state.options.push({
    x: 32 + Math.random() * (WORLD.width - 64),
    y: -18,
    r: 10,
    vy: 95,
    phase: Math.random() * Math.PI * 2,
  });
}

function spawnBoss() {
  state.boss = {
    x: WORLD.width / 2,
    y: 80,
    r: 48,
    hp: 1800,
    maxHp: 1800,
    beamTimer: 1.6,
    id: "main",
  };
  state.boss2 = null;
  state.bossBeams.length = 0;
  state.enemies.length = 0;
  state.groundTargets.length = 0;
  state.options.length = 0;
  setBgmMode("boss");
  se.bossAlert();
}

function spawnDualBoss() {
  state.boss = {
    x: WORLD.width * 0.33,
    y: 84,
    r: 42,
    hp: 1300,
    maxHp: 1300,
    beamTimer: 1.2,
    id: "left",
  };
  state.boss2 = {
    x: WORLD.width * 0.67,
    y: 84,
    r: 42,
    hp: 1300,
    maxHp: 1300,
    beamTimer: 1.35,
    id: "right",
  };
  state.bossBeams.length = 0;
  state.enemies.length = 0;
  state.groundTargets.length = 0;
  state.options.length = 0;
  setBgmMode("boss");
  se.bossAlert();
}

function update(dt) {
  if (!state.running) {
    if (keys.has("r")) reset();
    return;
  }
  tickBgm();

  const scrollSpeed = 110;
  state.time += dt;
  state.groundScroll = (state.groundScroll + scrollSpeed * dt) % 40;

  let inBossFight = Boolean(state.boss || state.boss2);
  if (!inBossFight && !state.bossDefeated && state.score >= state.bossScoreThreshold) {
    spawnBoss();
    inBossFight = true;
  }
  if (!inBossFight && state.bossDefeated && !state.dualBossDefeated && state.score >= state.dualBossScoreThreshold) {
    spawnDualBoss();
    inBossFight = true;
  }

  if (!inBossFight) {
    state.spawnTimer -= dt;
    if (state.spawnTimer <= 0) {
      state.spawnTimer = Math.max(0.35, 1.05 - state.time * 0.01);
      spawnEnemyWave();
    }

    state.groundSpawnTimer -= dt;
    if (state.groundSpawnTimer <= 0) {
      state.groundSpawnTimer = Math.max(0.45, 0.95 - state.time * 0.008);
      spawnGroundTarget();
    }
  }

  state.optionSpawnTimer -= dt;
  if (state.optionSpawnTimer <= 0) {
    state.optionSpawnTimer = inBossFight ? 9 + Math.random() * 5 : 12 + Math.random() * 8;
    spawnOptionItem();
  }

  for (const star of state.stars) {
    star.y += star.v * dt;
    if (star.y > WORLD.height) {
      star.y = -2;
      star.x = Math.random() * WORLD.width;
    }
  }

  const p = state.player;
  let mx = 0;
  let my = 0;
  if (keys.has("arrowleft")) mx -= 1;
  if (keys.has("arrowright")) mx += 1;
  if (keys.has("arrowup")) my -= 1;
  if (keys.has("arrowdown")) my += 1;

  const len = Math.hypot(mx, my) || 1;
  const tx = (mx / len) * p.speed;
  const ty = (my / len) * p.speed;
  const response = 9.5;
  const drag = 6.5;
  p.vx += (tx - p.vx) * response * dt;
  p.vy += (ty - p.vy) * response * dt;
  p.vx *= Math.exp(-drag * dt * (mx === 0 ? 1 : 0.2));
  p.vy *= Math.exp(-drag * dt * (my === 0 ? 1 : 0.2));
  p.x += p.vx * dt;
  p.y += p.vy * dt;
  p.bank += (clamp(p.vx / p.speed, -1, 1) - p.bank) * 11 * dt;
  p.x = clamp(p.x, p.r, WORLD.width - p.r);
  p.y = clamp(p.y, p.r, WORLD.height - p.r);

  p.cooldown -= dt;
  p.invuln = Math.max(0, p.invuln - dt);
  if (keys.has("z") && p.cooldown <= 0) {
    p.cooldown = 0.16;
    se.shot();
    state.bullets.push({ x: p.x, y: p.y - 14, r: 4, speed: 460, vx: 0 });
    if (p.optionLevel > 0) {
      state.bullets.push({ x: p.x - 18, y: p.y - 10, r: 4, speed: 460, vx: 0 });
      state.bullets.push({ x: p.x + 18, y: p.y - 10, r: 4, speed: 460, vx: 0 });
    }
    if (p.optionLevel > 1) {
      state.bullets.push({ x: p.x - 20, y: p.y - 12, r: 3, speed: 430, vx: -120 });
      state.bullets.push({ x: p.x + 20, y: p.y - 12, r: 3, speed: 430, vx: 120 });
    }
  }

  p.bombCooldown -= dt;
  if (keys.has("x") && p.bombCooldown <= 0) {
    p.bombCooldown = 0.42;
    se.blaster();
    state.bombs.push({
      x: p.x + p.bank * 8,
      y: p.y + 8,
      vx: p.vx * 0.12,
      vy: 120,
      r: 6,
    });
  }

  for (const b of state.bullets) {
    b.y -= b.speed * dt;
    b.x += (b.vx || 0) * dt;
  }
  for (const bomb of state.bombs) {
    bomb.vy += 420 * dt;
    bomb.x += bomb.vx * dt;
    bomb.y += bomb.vy * dt;
  }

  for (const e of state.enemies) {
    e.y += e.speed * dt;
    e.x += Math.sin(state.time * e.driftFreq + e.phase) * e.driftAmp * dt;
    e.x = clamp(e.x, e.r + 4, WORLD.width - e.r - 4);
  }
  for (const g of state.groundTargets) g.y += scrollSpeed * dt;
  for (const item of state.options) {
    item.y += item.vy * dt;
    item.x += Math.sin(state.time * 2.2 + item.phase) * 38 * dt;
    item.x = clamp(item.x, item.r + 4, WORLD.width - item.r - 4);
  }

  for (const fx of state.explosions) {
    fx.x += fx.vx * dt;
    fx.y += fx.vy * dt;
    fx.vx *= 0.95;
    fx.vy *= 0.95;
    fx.life -= dt;
  }
  if (state.bonusTextTimer > 0) state.bonusTextTimer -= dt;

  const bosses = [state.boss, state.boss2].filter(Boolean);
  for (const boss of bosses) {
    const rage = 1 - boss.hp / boss.maxHp;
    boss.beamTimer -= dt;
    if (boss.beamTimer <= 0) {
      boss.beamTimer = Math.max(0.52, 1.45 - rage * 0.7);
      const targetX = clamp(p.x + (Math.random() - 0.5) * 70 + (boss.x - WORLD.width / 2) * 0.18, 50, WORLD.width - 50);
      state.bossBeams.push({
        x: targetX,
        y0: boss.y + 22,
        w: 18 + Math.random() * 16 + rage * 10,
        phase: "warn",
        timer: Math.max(0.35, 0.75 - rage * 0.25),
      });
    }
  }

  for (const beam of state.bossBeams) {
    beam.timer -= dt;
    if (beam.phase === "warn" && beam.timer <= 0) {
      beam.phase = "fire";
      beam.timer = 0.72;
    }
  }

  for (let i = state.bullets.length - 1; i >= 0; i -= 1) {
    const bullet = state.bullets[i];
    if (bullet.y < -10 || bullet.x < -10 || bullet.x > WORLD.width + 10) state.bullets.splice(i, 1);
  }
  for (let i = state.bombs.length - 1; i >= 0; i -= 1) {
    const bomb = state.bombs[i];
    if (bomb.y > WORLD.height + 12 || bomb.x < -12 || bomb.x > WORLD.width + 12) {
      state.bombs.splice(i, 1);
    }
  }
  for (let i = state.enemies.length - 1; i >= 0; i -= 1) {
    if (state.enemies[i].y > WORLD.height + 30) state.enemies.splice(i, 1);
  }
  for (let i = state.options.length - 1; i >= 0; i -= 1) {
    if (state.options[i].y > WORLD.height + 20) state.options.splice(i, 1);
  }
  for (let i = state.groundTargets.length - 1; i >= 0; i -= 1) {
    if (state.groundTargets[i].y > WORLD.height + 24) state.groundTargets.splice(i, 1);
  }
  for (let i = state.explosions.length - 1; i >= 0; i -= 1) {
    if (state.explosions[i].life <= 0) state.explosions.splice(i, 1);
  }
  for (let i = state.bossBeams.length - 1; i >= 0; i -= 1) {
    if (state.bossBeams[i].timer <= 0) state.bossBeams.splice(i, 1);
  }

  if (!inBossFight) {
    const allCleared = state.enemies.length === 0 && state.groundTargets.length === 0;
    if (allCleared && !state.bossDefeated) {
      state.allClearTimer += dt;
      if (state.allClearTimer >= 3 && !state.allClearAwarded) {
        state.score += 2000;
        state.allClearAwarded = true;
        state.bonusText = "ALL CLEAR BONUS +2000";
        state.bonusTextTimer = 2.8;
        se.option();
      }
    } else {
      state.allClearTimer = 0;
      state.allClearAwarded = false;
    }
  }

  for (let ei = state.enemies.length - 1; ei >= 0; ei -= 1) {
    const enemy = state.enemies[ei];
    let destroyed = false;
    for (let bi = state.bullets.length - 1; bi >= 0; bi -= 1) {
      const bullet = state.bullets[bi];
      if (circleHit(enemy, bullet)) {
        state.bullets.splice(bi, 1);
        state.enemies.splice(ei, 1);
        state.score += 100;
        spawnExplosion(enemy.x, enemy.y);
        se.explode();
        destroyed = true;
        break;
      }
    }
    if (destroyed) continue;

    if (circleHit(enemy, p) && p.invuln <= 0) {
      state.enemies.splice(ei, 1);
      spawnExplosion(enemy.x, enemy.y, "#ff5d6c");
      p.invuln = 1.2;
      se.damage();
      if (p.optionLevel > 0) {
        p.optionLevel -= 1;
        spawnExplosion(p.x - 18, p.y, "#8bd4ff");
        spawnExplosion(p.x + 18, p.y, "#8bd4ff");
      } else {
        p.hp -= 1;
        if (p.hp <= 0) {
          spawnExplosion(p.x, p.y, "#7fd6ff");
          state.running = false;
          break;
        }
      }
    }
  }

  for (let gi = state.groundTargets.length - 1; gi >= 0; gi -= 1) {
    const ground = state.groundTargets[gi];
    for (let bi = state.bombs.length - 1; bi >= 0; bi -= 1) {
      const bomb = state.bombs[bi];
      if (circleHit(ground, bomb)) {
        state.bombs.splice(bi, 1);
        ground.hp -= 1;
        spawnExplosion(ground.x, ground.y, "#7bc676");
        se.hit();
        if (ground.hp <= 0) {
          state.groundTargets.splice(gi, 1);
          state.score += ground.type === "core" ? 300 : 180;
          se.explode();
        }
        break;
      }
    }
  }

  for (let oi = state.options.length - 1; oi >= 0; oi -= 1) {
    const item = state.options[oi];
    if (circleHit(item, p)) {
      state.options.splice(oi, 1);
      p.optionLevel = Math.min(2, p.optionLevel + 1);
      state.score += p.optionLevel === 2 ? 400 : 250;
      spawnExplosion(item.x, item.y, "#8bd4ff");
      se.option();
    }
  }

  if (bosses.length > 0) {
    for (let bi = state.bullets.length - 1; bi >= 0; bi -= 1) {
      const bullet = state.bullets[bi];
      for (const boss of bosses) {
        if (circleHit(boss, bullet)) {
          state.bullets.splice(bi, 1);
          boss.hp -= 14;
          if (Math.random() < 0.45) {
            spawnExplosion(bullet.x, bullet.y, "#ffd77f");
            se.hit();
          }
          break;
        }
      }
    }

    for (let bi = state.bombs.length - 1; bi >= 0; bi -= 1) {
      const bomb = state.bombs[bi];
      for (const boss of bosses) {
        if (circleHit(boss, bomb)) {
          state.bombs.splice(bi, 1);
          boss.hp -= 32;
          spawnExplosion(bomb.x, bomb.y, "#ffd77f");
          se.hit();
          break;
        }
      }
    }

    if (p.invuln <= 0) {
      for (const beam of state.bossBeams) {
        if (beam.phase !== "fire") continue;
        const insideX = Math.abs(p.x - beam.x) <= beam.w / 2 + p.r;
        const insideY = p.y + p.r >= beam.y0;
        if (insideX && insideY) {
          p.invuln = 1.2;
          se.damage();
          if (p.optionLevel > 0) {
            p.optionLevel -= 1;
            spawnExplosion(p.x - 18, p.y, "#8bd4ff");
            spawnExplosion(p.x + 18, p.y, "#8bd4ff");
          } else {
            p.hp -= 1;
            if (p.hp <= 0) {
              spawnExplosion(p.x, p.y, "#7fd6ff");
              state.running = false;
            }
          }
          break;
        }
      }
    }

    const bossList = [
      { key: "boss", obj: state.boss },
      { key: "boss2", obj: state.boss2 },
    ];
    for (const entry of bossList) {
      const boss = entry.obj;
      if (boss && boss.hp <= 0) {
        spawnExplosion(boss.x, boss.y, "#ffd77f");
        spawnExplosion(boss.x - 24, boss.y + 10, "#ff9d5f");
        spawnExplosion(boss.x + 24, boss.y + 8, "#ff9d5f");
        state.score += 6000;
        if (entry.key === "boss") state.boss = null;
        if (entry.key === "boss2") state.boss2 = null;
      }
    }
    if (!state.boss && !state.boss2) {
      se.bossDown();
      state.bossBeams.length = 0;
      if (!state.bossDefeated) {
        state.bossDefeated = true;
      } else {
        state.dualBossDefeated = true;
      }
      setBgmMode("victory");
      bgm.victoryUntil = audioCtx.currentTime + 4.8;
      state.bonusText = "BOSS DOWN! GREAT JOB!";
      state.bonusTextTimer = 3.2;
    }
  }
}

function drawTerrain() {
  ctx.fillStyle = "#0e1f11";
  ctx.fillRect(0, 0, WORLD.width, WORLD.height);

  for (let y = -40; y < WORLD.height + 40; y += 40) {
    ctx.fillStyle = "#132e17";
    ctx.fillRect(0, y + state.groundScroll, WORLD.width, 20);
  }
  for (let x = 0; x < WORLD.width; x += 48) {
    ctx.fillStyle = "#194021";
    ctx.fillRect(x + ((state.groundScroll * 0.4) % 48), 0, 2, WORLD.height);
  }
}

function drawPlayer(p) {
  const tilt = p.bank * 0.55;
  const formations = p.optionLevel > 0 ? [-18, 0, 18] : [0];
  const blink = p.invuln > 0 && Math.floor(state.time * 18) % 2 === 0;
  if (blink) ctx.globalAlpha = 0.45;
  for (const offsetX of formations) {
    ctx.save();
    ctx.translate(p.x + offsetX, p.y);
    ctx.rotate(tilt);
    ctx.globalAlpha = offsetX === 0 ? 1 : 0.75;
    ctx.drawImage(sprites.player, -sprites.player.width / 2, -sprites.player.height / 2);

    ctx.fillStyle = "#ffaf5a";
    const thrust = 7 + Math.abs(p.vy) * 0.02 + Math.random() * 2;
    ctx.beginPath();
    ctx.moveTo(-3, p.r + 6);
    ctx.lineTo(0, p.r + 6 + thrust);
    ctx.lineTo(3, p.r + 6);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }
  ctx.globalAlpha = 1;
}

function draw() {
  const activeBeamCount = state.bossBeams.filter((beam) => beam.phase === "fire").length;
  const shakePower = activeBeamCount > 0 ? 1.8 + activeBeamCount * 0.9 : 0;
  const shakeX = (Math.random() - 0.5) * shakePower;
  const shakeY = (Math.random() - 0.5) * shakePower;
  ctx.save();
  ctx.translate(shakeX, shakeY);
  ctx.clearRect(0, 0, WORLD.width, WORLD.height);
  drawTerrain();

  for (const star of state.stars) {
    ctx.fillStyle = "#9cc8ff";
    ctx.fillRect(star.x, star.y, star.s, star.s);
  }

  for (const g of state.groundTargets) {
    const sprite = g.type === "core" ? sprites.core : sprites.turret;
    const scale = (g.r * 2.2) / sprite.width;
    ctx.save();
    ctx.translate(g.x, g.y);
    ctx.scale(scale, scale);
    ctx.drawImage(sprite, -sprite.width / 2, -sprite.height / 2);
    ctx.restore();
  }

  for (const item of state.options) {
    ctx.save();
    ctx.translate(item.x, item.y);
    ctx.rotate(state.time * 2.8);
    ctx.fillStyle = "#7ad9ff";
    ctx.beginPath();
    ctx.moveTo(0, -10);
    ctx.lineTo(8, 0);
    ctx.lineTo(0, 10);
    ctx.lineTo(-8, 0);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = "#d9f5ff";
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.restore();
  }

  for (const b of state.bullets) {
    ctx.fillStyle = "#ffeb66";
    ctx.beginPath();
    ctx.arc(b.x, b.y, b.r, 0, Math.PI * 2);
    ctx.fill();
  }
  for (const bomb of state.bombs) {
    ctx.fillStyle = "#8be5ff";
    ctx.beginPath();
    ctx.arc(bomb.x, bomb.y, bomb.r, 0, Math.PI * 2);
    ctx.fill();
  }

  for (const e of state.enemies) {
    const scale = (e.r * 2.4) / sprites.enemy.width;
    ctx.save();
    ctx.translate(e.x, e.y);
    ctx.rotate(Math.sin(state.time * 6 + e.phase) * 0.08);
    ctx.scale(scale, scale);
    ctx.drawImage(sprites.enemy, -sprites.enemy.width / 2, -sprites.enemy.height / 2);
    ctx.restore();
  }

  const bossesForDraw = [state.boss, state.boss2].filter(Boolean);
  for (const boss of bossesForDraw) {
    const rage = 1 - boss.hp / boss.maxHp;
    const pulse = 0.5 + Math.sin(state.time * (4 + rage * 5)) * 0.5;
    ctx.save();
    ctx.translate(boss.x, boss.y);
    ctx.shadowColor = "rgba(255, 70, 120, 0.8)";
    ctx.shadowBlur = 20 + pulse * 20;
    ctx.fillStyle = "#6f2a7a";
    ctx.beginPath();
    ctx.ellipse(0, 0, 68, 38, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.shadowBlur = 0;
    ctx.fillStyle = "#3a103f";
    ctx.beginPath();
    ctx.moveTo(-34, -12);
    ctx.lineTo(-56, -30);
    ctx.lineTo(-30, -24);
    ctx.closePath();
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(34, -12);
    ctx.lineTo(56, -30);
    ctx.lineTo(30, -24);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = "#2a0d31";
    ctx.fillRect(-26, -12, 52, 24);
    ctx.fillStyle = "#ff6a84";
    ctx.fillRect(-18, -8, 12, 8);
    ctx.fillRect(6, -8, 12, 8);

    ctx.fillStyle = "#ffd5df";
    ctx.fillRect(-14 + pulse * 2, -5, 6, 3);
    ctx.fillRect(8 - pulse * 2, -5, 6, 3);

    ctx.fillStyle = "#ff3158";
    ctx.beginPath();
    ctx.ellipse(0, 11, 16, 7 + pulse * 3, 0, 0, Math.PI);
    ctx.fill();
    ctx.restore();
  }

  for (const beam of state.bossBeams) {
    if (beam.phase === "warn") {
      const blink = 0.2 + (Math.sin(state.time * 22) * 0.5 + 0.5) * 0.45;
      ctx.fillStyle = `rgba(255, 80, 80, ${blink})`;
      ctx.fillRect(beam.x - beam.w / 2, beam.y0, beam.w, WORLD.height - beam.y0);
    } else {
      ctx.fillStyle = "rgba(255, 20, 90, 0.65)";
      ctx.fillRect(beam.x - beam.w / 2, beam.y0, beam.w, WORLD.height - beam.y0);
      ctx.fillStyle = "rgba(255, 235, 245, 0.97)";
      ctx.fillRect(beam.x - beam.w * 0.2, beam.y0, beam.w * 0.4, WORLD.height - beam.y0);
      ctx.fillStyle = "rgba(255, 120, 170, 0.35)";
      ctx.fillRect(beam.x - beam.w, beam.y0, beam.w * 2, WORLD.height - beam.y0);
    }
  }

  for (const fx of state.explosions) {
    const alpha = clamp(fx.life / fx.maxLife, 0, 1);
    ctx.globalAlpha = alpha;
    ctx.fillStyle = fx.color;
    ctx.beginPath();
    ctx.arc(fx.x, fx.y, fx.size, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;

  drawPlayer(state.player);

  ctx.fillStyle = "#d7e6ff";
  ctx.font = "18px monospace";
  ctx.fillText(`SCORE ${state.score}`, 16, 28);
  ctx.fillText(`HP ${state.player.hp}`, 16, 52);
  ctx.fillText(`BLASTER ${state.player.bombCooldown <= 0 ? "READY" : "CHARGE"}`, 16, 76);
  const optionText = state.player.optionLevel === 0 ? "OFFLINE" : `LV${state.player.optionLevel}`;
  ctx.fillText(`OPTION ${optionText}`, 16, 100);
  ctx.fillText(`MUSIC ${bgm.theme === 0 ? "A" : "B"} (M TO CHANGE)`, 16, 124);
  if (bossesForDraw.length > 0) {
    ctx.fillStyle = "rgba(35, 0, 28, 0.2)";
    ctx.fillRect(0, 0, WORLD.width, WORLD.height);
    if (bossesForDraw.length === 1) {
      const barX = 110;
      const barY = 16;
      const barW = 260;
      const ratio = clamp(bossesForDraw[0].hp / bossesForDraw[0].maxHp, 0, 1);
      ctx.fillStyle = "#2b183a";
      ctx.fillRect(barX, barY, barW, 12);
      ctx.fillStyle = "#cc8cff";
      ctx.fillRect(barX, barY, barW * ratio, 12);
      ctx.strokeStyle = "#f2d8ff";
      ctx.strokeRect(barX, barY, barW, 12);
      ctx.fillStyle = "#f4e8ff";
      ctx.font = "14px sans-serif";
      ctx.fillText("BOSS", barX + barW + 12, barY + 11);
    } else {
      const barW = 120;
      const left = bossesForDraw[0];
      const right = bossesForDraw[1];
      const ratioL = clamp(left.hp / left.maxHp, 0, 1);
      const ratioR = clamp(right.hp / right.maxHp, 0, 1);
      ctx.fillStyle = "#2b183a";
      ctx.fillRect(90, 16, barW, 10);
      ctx.fillRect(270, 16, barW, 10);
      ctx.fillStyle = "#cc8cff";
      ctx.fillRect(90, 16, barW * ratioL, 10);
      ctx.fillRect(270, 16, barW * ratioR, 10);
      ctx.strokeStyle = "#f2d8ff";
      ctx.strokeRect(90, 16, barW, 10);
      ctx.strokeRect(270, 16, barW, 10);
      ctx.fillStyle = "#f4e8ff";
      ctx.font = "13px sans-serif";
      ctx.fillText("BOSS L", 90, 40);
      ctx.fillText("BOSS R", 270, 40);
    }
  }
  if (state.bossDefeated) {
    ctx.fillStyle = "#fff2ad";
    ctx.font = "20px sans-serif";
    ctx.fillText("BOSS DESTROYED!", WORLD.width / 2 - 86, 70);
  }
  if (state.bonusTextTimer > 0) {
    ctx.fillStyle = "#fff6b3";
    ctx.font = "22px sans-serif";
    ctx.fillText(state.bonusText, WORLD.width / 2 - 125, WORLD.height / 2 - 40);
  }

  if (!state.running) {
    ctx.fillStyle = "rgba(0,0,0,0.55)";
    ctx.fillRect(0, 0, WORLD.width, WORLD.height);
    ctx.fillStyle = "#ffffff";
    ctx.font = "32px sans-serif";
    ctx.fillText("GAME OVER", WORLD.width / 2 - 96, WORLD.height / 2 - 12);
    ctx.font = "18px sans-serif";
    ctx.fillText("Press R to Restart", WORLD.width / 2 - 80, WORLD.height / 2 + 22);
  }
  ctx.restore();
}

let last = performance.now();
function loop(now) {
  const dt = Math.min(1 / 20, (now - last) / 1000);
  last = now;
  update(dt);
  draw();
  requestAnimationFrame(loop);
}
requestAnimationFrame(loop);
