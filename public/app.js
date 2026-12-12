import { Chess } from '/vendor/chess.js';

const START_FEN = 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1';

const CLS_META = {
  brilliant: { icon: '!!', label: 'Brilliant', cls: 'cls-brilliant', bg: 'bg-brilliant' },
  great: { icon: '!', label: 'Harika', cls: 'cls-great', bg: 'bg-great' },
  best: { icon: '★', label: 'En İyi', cls: 'cls-best', bg: 'bg-best' },
  excellent: { icon: '✓', label: 'Mükemmel', cls: 'cls-excellent', bg: 'bg-excellent' },
  good: { icon: '•', label: 'İyi', cls: 'cls-good', bg: 'bg-good' },
  inaccuracy: { icon: '?!', label: 'Hatalı', cls: 'cls-inaccuracy', bg: 'bg-inaccuracy' },
  mistake: { icon: '?', label: 'Hata', cls: 'cls-mistake', bg: 'bg-mistake' },
  blunder: { icon: '??', label: 'Büyük Hata', cls: 'cls-blunder', bg: 'bg-blunder' }
};

// Clean Staunton SVG piece renderer (zero font dependencies)
function pieceSvg(code) {
  const isWhite = code === code.toUpperCase();
  const type = code.toLowerCase();
  const fill = isWhite ? '#f8f5ee' : '#24211e';
  const stroke = isWhite ? '#2a241e' : '#12100e';
  const detail = isWhite ? '#2a241e' : '#d8d0c3';

  const shapes = {
    p: `<path d="M22.5 9c-2.2 0-4 1.8-4 4 0 .9.3 1.7.8 2.4-2 1.1-3.3 3.2-3.3 5.6 0 2 .9 3.8 2.4 5-3 1.1-5.9 5.5-5.9 10.5h20c0-5-2.9-9.4-5.9-10.5 1.5-1.2 2.4-3 2.4-5 0-2.4-1.3-4.5-3.3-5.6.5-.7.8-1.5.8-2.4 0-2.2-1.8-4-4-4z" fill="${fill}" stroke="${stroke}" stroke-width="2" stroke-linejoin="round"/>`,
    r: `<g fill="${fill}" stroke="${stroke}" stroke-width="2" stroke-linejoin="round">
          <path d="M9 39h27v-3H9v3zM12 36v-4h21v4H12zM11 14V9h4v2h5V9h5v2h5V9h4v5"/>
          <path d="M34 14l-3 3H14l-3-3"/>
          <path d="M31 17v12.5H14V17"/>
          <path d="M31 29.5l1.5 2.5h-20l1.5-2.5"/>
          <path d="M14 17h17" stroke="${detail}" stroke-width="1.4" fill="none"/>
        </g>`,
    n: `<g fill="${fill}" stroke="${stroke}" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
          <path d="M22 10c10.5 1 16.5 8 16 29H15c0-9 10-6.5 8-21"/>
          <path d="M24 18c.4 2.9-5.5 7.4-8 9-3 2-2.8 4.3-5 4-1-.9 1.4-3 0-3-1 0 .2 1.2-1 2-1 0-4 1-4-4 0-2 6-12 6-12s1.9-1.9 2-3.5c-.7-1-.5-2-.5-3 1-1 3 2.5 3 2.5h2s.8-2 2.5-3c1 0 1 3 1 3"/>
          <circle cx="15" cy="25.5" r="1" fill="${detail}" stroke="none"/>
        </g>`,
    b: `<g fill="${fill}" stroke="${stroke}" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
          <path d="M9 36c3.4-1 10.1.4 13.5-2 3.4 2.4 10.1 1 13.5 2 0 0 1.6.5 3 2-.7 1-1.6 1-3 .5-3.4-1-10.1.5-13.5-1-3.4 1.5-10.1 0-13.5 1-1.4.5-2.3.5-3-.5 1.4-1.5 3-2 3-2z"/>
          <path d="M15 32c2.5 2.5 12.5 2.5 15 0 .5-1.5 0-2 0-2 0-2.5-2.5-4-2.5-4 5.5-1.5 6-11.5-5-15.5-11 4-10.5 14-5 15.5 0 0-2.5 1.5-2.5 4 0 0-.5.5 0 2z"/>
          <circle cx="22.5" cy="8" r="2.2"/>
          <path d="M17.5 26h10M15 30h15M22.5 15.5v5M20 18h5" stroke="${detail}" stroke-width="1.6" fill="none"/>
        </g>`,
    q: `<g fill="${fill}" stroke="${stroke}" stroke-width="2" stroke-linejoin="round">
          <circle cx="6" cy="12" r="2.2"/><circle cx="14" cy="9" r="2.2"/><circle cx="22.5" cy="8" r="2.2"/><circle cx="31" cy="9" r="2.2"/><circle cx="39" cy="12" r="2.2"/>
          <path d="M9 26c8.5-1.5 21-1.5 27 0l2.5-12.5L31 25l-.3-14.1-5.2 13.6-3-14.5-3 14.5-5.2-13.6L14 25 6.5 13.5 9 26z"/>
          <path d="M9 26c0 2 1.5 2 2.5 4 1 1.5 1 1 .5 3.5-1.5 1-1.5 2.5-1.5 2.5-1.5 1.5.5 2.5.5 2.5 6.5 1 16.5 1 23 0 0 0 1.5-1 0-2.5 0 0 .5-1.5-1-2.5-.5-2.5-.5-2 .5-3.5 1-2 2.5-2 2.5-4-8.5-1.5-18.5-1.5-27 0z"/>
          <path d="M11.5 30c3.5-1 18.5-1 22 0M12 33.5c6-1 15-1 21 0" stroke="${detail}" stroke-width="1.5" fill="none"/>
        </g>`,
    k: `<g fill="${fill}" stroke="${stroke}" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
          <path d="M22.5 11.6V6M20 8h5" stroke="${stroke}" stroke-width="2.2"/>
          <path d="M22.5 25s4.5-7.5 3-10.5c0 0-1-2.5-3-2.5s-3 2.5-3 2.5c-1.5 3 3 10.5 3 10.5"/>
          <path d="M11.5 37c5.5 3.5 15.5 3.5 21 0v-7s9-4.5 6-10.5c-4-6.5-13.5-3.5-16 4V27v-3.5c-3.5-7.5-13-10.5-16-4-3 6 5 10 5 10V37z"/>
          <path d="M11.5 30c5.5-3 15.5-3 21 0M11.5 33.5c5.5-3 15.5-3 21 0" stroke="${detail}" stroke-width="1.5" fill="none"/>
        </g>`
  };

  return `<svg class="piece-svg" viewBox="0 0 45 45">${shapes[type] || ''}</svg>`;
}

// Chess.com-style Web Audio Synthesizer (zero external audio files)
class ChessSoundPlayer {
  constructor() {
    this.ctx = null;
    this.enabled = true;
  }

  _ensureCtx() {
    if (!this.enabled) return null;
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (AudioCtx) this.ctx = new AudioCtx();
    }
    if (this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  _tone({ freqStart, freqEnd, duration, type = 'triangle', gainPeak = 0.22, delay = 0 }) {
    const ctx = this._ensureCtx();
    if (!ctx) return;
    const now = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freqStart, now);
    osc.frequency.exponentialRampToValueAtTime(Math.max(20, freqEnd), now + duration);

    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(gainPeak, now + 0.008);
    gain.gain.exponentialRampToValueAtTime(0.001, now + duration);

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + duration + 0.01);
  }

  playForMove(san) {
    if (!san || !this.enabled) return;
    if (san.includes('#')) {
      this._tone({ freqStart: 360, freqEnd: 180, duration: 0.14, type: 'triangle', gainPeak: 0.22 });
      this._tone({ freqStart: 540, freqEnd: 440, duration: 0.26, type: 'sine', gainPeak: 0.16, delay: 0.06 });
      return;
    }
    if (san.includes('+')) {
      this._tone({ freqStart: 220, freqEnd: 95, duration: 0.08, type: 'triangle', gainPeak: 0.22 });
      this._tone({ freqStart: 680, freqEnd: 520, duration: 0.13, type: 'sine', gainPeak: 0.14, delay: 0.015 });
      return;
    }
    if (san.includes('=')) {
      this._tone({ freqStart: 420, freqEnd: 780, duration: 0.14, type: 'sine', gainPeak: 0.18 });
      return;
    }
    if (san.includes('O-O')) {
      this._tone({ freqStart: 210, freqEnd: 95, duration: 0.065, type: 'triangle', gainPeak: 0.2 });
      this._tone({ freqStart: 185, freqEnd: 85, duration: 0.065, type: 'triangle', gainPeak: 0.18, delay: 0.075 });
      return;
    }
    if (san.includes('x')) {
      this._tone({ freqStart: 280, freqEnd: 72, duration: 0.095, type: 'sawtooth', gainPeak: 0.18 });
      this._tone({ freqStart: 160, freqEnd: 60, duration: 0.08, type: 'triangle', gainPeak: 0.24 });
      return;
    }
    // Standard wooden piece move tap
    this._tone({ freqStart: 205, freqEnd: 82, duration: 0.065, type: 'triangle', gainPeak: 0.24 });
  }
}

const soundPlayer = new ChessSoundPlayer();

const state = {
  games: [],
  selectedGame: null,
  currentPly: 0,
  flipped: false,
  settings: null,
  arrows: [],
  markedSquares: new Set(),
  dragStartSq: null,
  leftDragStartSq: null,
  selectedSquare: null,
  legalTargets: new Map(),
  branches: [],
  activeBranchId: null,
  autoAnalyzing: false
};

const $ = (sel) => document.querySelector(sel);

function showToast(msg, duration = 3200) {
  const el = $('#toast');
  el.textContent = msg;
  el.classList.remove('hidden');
  clearTimeout(showToast._t);
  showToast._t = setTimeout(() => el.classList.add('hidden'), duration);
}

async function api(path, options = {}) {
  const res = await fetch(path, {
    headers: { 'Content-Type': 'application/json' },
    ...options
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(data.error || `Hata (${res.status})`);
  }
  return data;
}

function escapeHtml(str) {
  return String(str ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function setupTabs() {
  document.querySelectorAll('.tab').forEach((btn) => {
    btn.addEventListener('click', () => {
      document.querySelectorAll('.tab').forEach((b) => b.classList.remove('active'));
      document.querySelectorAll('.tab-panel').forEach((p) => p.classList.remove('active'));
      btn.classList.add('active');
      const target = btn.dataset.tab;
      $(`#tab-${target}`).classList.add('active');
      if (target === 'openings') loadOpenings();
      if (target === 'tracking') loadState();
    });
  });

  document.querySelectorAll('.subtab').forEach((btn) => {
    btn.addEventListener('click', () => {
      document.querySelectorAll('.subtab').forEach((b) => b.classList.remove('active'));
      document.querySelectorAll('.subtab-panel').forEach((p) => p.classList.remove('active'));
      btn.classList.add('active');
      $(`#subtab-${btn.dataset.subtab}`).classList.add('active');
    });
  });
}

async function loadState() {
  const data = await api('/api/state');
  state.settings = data.settings;

  if (data.settings.chess_username && !$('#usernameInput').value) {
    $('#usernameInput').value = data.settings.chess_username;
  }

  const depth = data.settings.analysis_depth || 10;
  $('#settingDepth').value = depth;
  $('#settingDepthValue').textContent = depth;
  $('#settingAiProvider').value = data.settings.ai_provider || 'none';
  $('#settingOllamaUrl').value = data.settings.ollama_url || 'http://localhost:11434';
  $('#settingOllamaModel').value = data.settings.ollama_model || 'qwen2.5:7b';
  $('#deepseekKeyStatus').textContent = data.settings.hasDeepSeekKey ? '(Kayıtlı anahtar mevcut)' : '(Anahtar girilmedi)';
  toggleProviderFields();

  const ov = data.dashboard.overview;
  $('#kpiChessComElo').textContent = ov.latestChessComRating ?? '—';
  $('#kpiEstimatedElo').textContent = ov.estimatedElo ?? '—';
  $('#kpiPhaseBreakdown').textContent =
    `Açılış ${ov.phaseElo.opening ?? '—'} · Orta ${ov.phaseElo.middlegame ?? '—'} · Son ${ov.phaseElo.endgame ?? '—'}`;
  $('#kpiAccuracy').textContent = ov.avgAccuracy !== null ? `%${ov.avgAccuracy}` : '—';
  $('#kpiAcpl').textContent = `ACPL: ${ov.avgAcpl ?? '—'}`;
  $('#kpiCounts').textContent = `${ov.totalGames} / ${ov.reflectionCount}`;
  $('#kpiWinRate').textContent = `Kazanma: %${ov.winRate} (${ov.wins}G ${ov.draws}B ${ov.losses}M)`;

  renderTrackingCharts(data.dashboard);
}

async function loadGames({ autoSelectFirst = false } = {}) {
  const filter = $('#gameFilter').value;
  const data = await api(`/api/games?filter=${encodeURIComponent(filter)}&limit=80`);
  state.games = data.games;
  renderGamesList();

  if (autoSelectFirst && !state.selectedGame) {
    if (state.games.length) {
      await selectGame(state.games[0].id);
    } else {
      enterSandboxMode();
    }
  }
}

async function autoAnalyzeRecentGames(maxCount = 10) {
  if (state.autoAnalyzing) return;
  const recentTen = state.games.slice(0, maxCount);
  const targets = recentTen.filter((g) => !g.analyzed);
  if (!targets.length) return;

  state.autoAnalyzing = true;
  const statusEl = $('#autoAnalyzeStatus');
  const textEl = $('#autoAnalyzeText');
  statusEl.classList.remove('hidden');

  try {
    for (let i = 0; i < targets.length; i++) {
      const target = targets[i];
      textEl.textContent = `Elo tahmini: ${i + 1} / ${targets.length} (${target.opponent_username})`;
      try {
        await api(`/api/games/${encodeURIComponent(target.id)}/analyze`, {
          method: 'POST',
          body: JSON.stringify({ depth: 9, force: false })
        });
        await Promise.all([loadState(), loadGames()]);
        if (state.selectedGame && state.selectedGame.id === target.id) {
          await selectGame(target.id);
        }
      } catch {
        // Skip failed game quietly and continue queue
      }
    }
    showToast(`Son ${targets.length} maç analiz edildi, tahmini Elo güncellendi.`);
  } finally {
    state.autoAnalyzing = false;
    statusEl.classList.add('hidden');
  }
}

function renderGamesList() {
  const listEl = $('#gamesList');
  if (!state.games.length) {
    listEl.innerHTML = '<div class="empty-state">Chess.com kullanıcı adını girip maçlarını çekebilirsin.</div>';
    return;
  }

  listEl.innerHTML = state.games
    .map((g) => {
      const selected = state.selectedGame && state.selectedGame.id === g.id ? 'selected' : '';
      const dateStr = new Date((g.end_time || 0) * 1000).toLocaleDateString('tr-TR');
      const analyzedBadge = g.analyzed
        ? `<span class="pill pill-win">%${g.player_accuracy} · ${g.estimated_elo}</span>`
        : '<span class="pill pill-draw">Bekliyor</span>';
      const reflTag = g.hasReflection
        ? '<span class="pill pill-win">Notlu</span>'
        : '<span class="pill pill-warn">Not yok</span>';

      return `
        <div class="game-item ${selected}" data-id="${escapeHtml(g.id)}">
          <div class="game-item-top">
            <span class="player-opp">
              <span class="color-dot ${g.player_color}"></span>
              <span>${escapeHtml(g.opponent_username)} (${g.opponent_rating || '?'})</span>
            </span>
            <span class="res-dot ${g.result}" title="${g.result}"></span>
          </div>
          <div class="game-item-sub">
            <span class="opening-ellipsis">${escapeHtml(g.opening_name || 'Açılış')}</span>
            <span>${dateStr}</span>
          </div>
          <div class="game-item-sub">
            ${analyzedBadge}
            ${reflTag}
          </div>
        </div>
      `;
    })
    .join('');

  listEl.querySelectorAll('.game-item').forEach((el) => {
    el.addEventListener('click', () => selectGame(el.dataset.id));
  });
}

function hydrateMovesFromPgn(game) {
  if ((game.moves && game.moves.length) || !game.pgn) return game;
  try {
    const chess = new Chess();
    chess.loadPgn(game.pgn);
    const history = chess.history({ verbose: true });
    const playerChar = game.player_color === 'white' ? 'w' : 'b';
    const parsedMoves = history.map((m, idx) => ({
      ply: idx + 1,
      moveNumber: Math.floor(idx / 2) + 1,
      color: m.color === 'w' ? 'white' : 'black',
      isPlayerMove: m.color === playerChar,
      san: m.san,
      lan: m.lan,
      beforeFen: m.before,
      afterFen: m.after,
      bestMove: null,
      bestMoveSan: null,
      whiteCpBefore: 0,
      whiteCpAfter: 0,
      mateAfter: null,
      cpLoss: 0,
      classification: 'good',
      unscored: true
    }));
    return { ...game, moves: parsedMoves };
  } catch {
    return game;
  }
}

function getActiveBranch() {
  if (!state.activeBranchId) return null;
  return state.branches.find((b) => b.id === state.activeBranchId) || null;
}

function getActiveLine() {
  const mainMoves = state.selectedGame?.moves || [];
  const branch = getActiveBranch();
  if (!branch) {
    return { moves: mainMoves, isBranch: false, branch: null };
  }
  return {
    moves: [...mainMoves.slice(0, branch.anchorPly), ...branch.moves],
    isBranch: true,
    branch
  };
}

function getCurrentFen() {
  const { moves } = getActiveLine();
  if (state.currentPly > 0 && moves[state.currentPly - 1]) {
    return moves[state.currentPly - 1].afterFen;
  }
  return moves[0]?.beforeFen || START_FEN;
}

function clearSelection() {
  state.selectedSquare = null;
  state.legalTargets = new Map();
}

function enterSandboxMode() {
  state.selectedGame = {
    id: '__sandbox__',
    isSandbox: true,
    opponent_username: 'Serbest Çalışma',
    white_username: 'Beyaz',
    black_username: 'Siyah',
    white_rating: null,
    black_rating: null,
    player_color: 'white',
    opening_name: 'Boş Tahta · İki Taraf İçin Çalışma',
    eco: '',
    time_class: 'serbest',
    result: 'draw',
    moves: [],
    analyzed: false
  };
  state.flipped = false;
  state.currentPly = 0;
  state.branches = [];
  state.activeBranchId = null;
  clearSelection();
  clearDrawings();

  $('#noGameSelected').classList.add('hidden');
  $('#gameDetailContent').classList.remove('hidden');
  $('#sandboxBtn').classList.add('active');

  renderGamesList();
  renderGameDetail(state.selectedGame, null);
  document.querySelector('[data-subtab="moves"]')?.click();
}

async function selectGame(gameId) {
  const data = await api(`/api/games/${encodeURIComponent(gameId)}`);
  state.selectedGame = hydrateMovesFromPgn(data.game);
  state.flipped = data.game.player_color === 'black';
  state.currentPly = 0;
  state.branches = [];
  state.activeBranchId = null;
  clearSelection();
  clearDrawings();

  $('#noGameSelected').classList.add('hidden');
  $('#gameDetailContent').classList.remove('hidden');
  $('#sandboxBtn').classList.remove('active');

  renderGamesList();
  renderGameDetail(state.selectedGame, data.reflection);
}

function renderGameDetail(game, reflection) {
  const isSandbox = Boolean(game.isSandbox);
  $('#sandboxResetBtn').classList.toggle('hidden', !isSandbox);
  $('#analyzeBtn').classList.toggle('hidden', isSandbox);
  $('#aiCoachBtn').classList.toggle('hidden', isSandbox);

  if (isSandbox) {
    $('#detailTitle').textContent = 'Serbest Çalışma Tahtası';
    $('#detailMeta').textContent = 'Taşları iki taraf için oynat; Tilki her hamlede en iyi yanıtı önersin.';
    $('#topPlayerTag').textContent = state.flipped ? 'Beyaz' : 'Siyah';
    $('#bottomPlayerTag').textContent = state.flipped ? 'Siyah' : 'Beyaz';
  } else {
    const resText = game.result === 'win' ? 'Galibiyet' : game.result === 'draw' ? 'Berabere' : 'Mağlubiyet';
    $('#detailTitle').textContent = `${game.opponent_username} (${game.opponent_rating || '?'}) · ${resText}`;
    $('#detailMeta').textContent = `${game.opening_name} (${game.eco || 'ECO?'}) · ${game.time_class}`;

    const whiteLabel = `${game.white_username || 'Beyaz'} (${game.white_rating || '?'})`;
    const blackLabel = `${game.black_username || 'Siyah'} (${game.black_rating || '?'})`;
    $('#topPlayerTag').textContent = state.flipped ? whiteLabel : blackLabel;
    $('#bottomPlayerTag').textContent = state.flipped ? blackLabel : whiteLabel;
  }

  $('#perceivedMistake').value = reflection?.perceived_mistake || '';
  $('#missedThings').value = reflection?.missed_things || '';
  $('#moodTag').value = reflection?.mood_tag || '';
  $('#reflectionStatusBadge').textContent = reflection ? 'Kayıtlı' : 'Bekliyor';

  renderBranchBar();
  renderMovesTable(getActiveLine().moves);
  renderEvalGraph(getActiveLine().moves);
  renderCoachBox(game.aiSummary, game);
  setPly(state.currentPly, { silent: true });
}

function renderBranchBar() {
  const bar = $('#branchBar');
  if (!state.branches.length) {
    bar.classList.add('hidden');
    bar.innerHTML = '';
    return;
  }

  bar.classList.remove('hidden');
  const mainActive = state.activeBranchId === null ? 'active' : '';
  const branchPills = state.branches
    .map((b) => {
      const cls = state.activeBranchId === b.id ? 'active' : '';
      return `<button type="button" class="branch-pill ${cls}" data-branch-id="${escapeHtml(b.id)}">${escapeHtml(b.name)}</button>`;
    })
    .join('');

  bar.innerHTML = `
    <button type="button" class="branch-pill ${mainActive}" data-branch-id="main">main</button>
    ${branchPills}
    ${state.activeBranchId !== null ? '<button type="button" class="branch-return-btn" id="returnMainBtn">Ana Oyuna Dön</button>' : ''}
  `;

  bar.querySelectorAll('.branch-pill').forEach((btn) => {
    btn.addEventListener('click', () => {
      const id = btn.dataset.branchId;
      if (id === 'main') {
        switchToMain();
      } else {
        switchToBranch(id);
      }
    });
  });

  $('#returnMainBtn')?.addEventListener('click', switchToMain);
}

function switchToMain() {
  const activeBranch = getActiveBranch();
  const returnPly = activeBranch ? activeBranch.anchorPly : state.currentPly;
  state.activeBranchId = null;
  clearSelection();
  const { moves } = getActiveLine();
  renderBranchBar();
  renderMovesTable(moves);
  renderEvalGraph(moves);
  setPly(Math.min(returnPly, moves.length), { silent: true });
}

function switchToBranch(branchId) {
  const b = state.branches.find((item) => item.id === branchId);
  if (!b) return;
  state.activeBranchId = b.id;
  clearSelection();
  const { moves } = getActiveLine();
  renderBranchBar();
  renderMovesTable(moves);
  renderEvalGraph(moves);
  setPly(moves.length, { silent: true });
}

function renderFoxAdvisor(move, game) {
  const el = $('#foxAdvisorBody');
  const { moves, isBranch } = getActiveLine();

  if (!moves.length) {
    el.innerHTML = 'Tahtadaki taşları oynatarak kendi varyantını test edebilir veya <strong>Analiz Et</strong> ile tüm maçı inceleyebilirsin.';
    return;
  }

  if (!move) {
    const scoredPlayerMoves = moves.filter((m) => m.isPlayerMove && !m.unscored);
    const worst = [...scoredPlayerMoves].sort((a, b) => b.cpLoss - a.cpLoss)[0];
    if (worst && worst.cpLoss >= 70) {
      el.innerHTML = `
        <div>Başlangıç pozisyonundasın. Bu maçta en kritik kırılma <strong>${worst.moveNumber}${worst.color === 'white' ? '.' : '...'} ${escapeHtml(worst.san)}</strong> hamlesindeydi (-${worst.cpLoss} cp).</div>
        <div class="fox-advisor-actions">
          <button type="button" class="fox-link-btn" id="foxJumpWorstBtn">Kritik Ana Git</button>
        </div>
      `;
      $('#foxJumpWorstBtn')?.addEventListener('click', () => setPly(worst.ply));
    } else {
      el.textContent = 'Hamlelere tıklayarak analizleri görebilir veya taşları hareket ettirerek farazi bir dal (branch) açabilirsin.';
    }
    return;
  }

  if (move.evaluating) {
    el.innerHTML = `<div><code>${escapeHtml(move.san)}</code> hamlesi Stockfish ile hesaplanıyor...</div>`;
    return;
  }

  if (move.unscored && !move.isBranchMove) {
    el.innerHTML = `<div><code>${escapeHtml(move.san)}</code> oynandı. Detaylı puanlama için <strong>Analiz Et</strong> butonuna basabilir veya tahtadan taş oynatabilirsin.</div>`;
    return;
  }

  const sideText = move.color === 'white' ? 'Beyazlar' : 'Siyahlar';
  const oppText = move.color === 'white' ? 'Siyahlar' : 'Beyazlar';
  const san = escapeHtml(move.san);
  const bestSan = escapeHtml(move.bestMoveSan || move.bestMove || '');
  const hasBetter = Boolean(move.bestMove && move.bestMove !== move.lan && bestSan);

  let text = '';
  if (move.classification === 'brilliant') {
    text = `<strong>${sideText}</strong> için <code>${san}</code> tam bir dahiyane feda hamlesiydi!`;
  } else if (move.classification === 'great') {
    text = `<strong>${sideText}</strong> için <code>${san}</code> bu konumda neredeyse tek doğru yoldu.`;
  } else if (move.classification === 'best') {
    text = `<strong>${sideText}</strong> için <code>${san}</code> en iyi hamleydi.`;
  } else if (move.classification === 'excellent' || move.classification === 'good') {
    text = `<code>${san}</code> sağlam bir tercih.${hasBetter ? ` <strong>${sideText}</strong> için <code>${bestSan}</code> de güçlü bir alternatifti.` : ''}`;
  } else if (move.classification === 'inaccuracy') {
    text = `<code>${san}</code> biraz pasif kaldı.${hasBetter ? ` <strong>${sideText}</strong> için en iyi hamle <code>${bestSan}</code> olabilirdi.` : ''}`;
  } else if (move.classification === 'mistake') {
    text = `<code>${san}</code> oynamak bir hataydı (-${move.cpLoss} cp).${hasBetter ? ` <strong>${sideText}</strong> için en iyi hamle <code>${bestSan}</code> olabilirdi.` : ''}`;
  } else {
    text = `<code>${san}</code> oynamak büyük bir hataydı (-${move.cpLoss} cp)!${hasBetter ? ` <strong>${sideText}</strong> için en iyi hamle <code>${bestSan}</code> olabilirdi.` : ''}`;
  }

  const replySan = escapeHtml(move.replyBestMoveSan || '');
  const replyLine = replySan
    ? `<div><strong>${oppText}</strong> için en iyi yanıt: <code>${replySan}</code></div>`
    : '';

  const actions = [];
  if (hasBetter) {
    actions.push(`<button type="button" class="fox-link-btn" id="foxShowBestBtn">${bestSan} Hamlesini Göster</button>`);
  }
  if (move.replyBestMove && replySan) {
    actions.push(`<button type="button" class="fox-link-btn" id="foxPlayReplyBtn">${oppText} İçin ${replySan} Oyna</button>`);
  }

  el.innerHTML = `
    <div>${isBranch || move.isBranchMove ? '<strong>[Branch]</strong> ' : ''}${text}</div>
    ${replyLine}
    ${actions.length ? `<div class="fox-advisor-actions">${actions.join('')}</div>` : ''}
  `;

  if (hasBetter) {
    $('#foxShowBestBtn')?.addEventListener('click', () => {
      const from = move.bestMove.slice(0, 2);
      const to = move.bestMove.slice(2, 4);
      setPly(move.ply - 1, { silent: true, keepDrawings: false });
      state.arrows = [{ from, to, color: 'green' }];
      renderArrows();
      el.innerHTML = `<div>Bu konumda <strong>${sideText}</strong> için önerilen hamle: <code>${bestSan}</code> (tahtada yeşil ok ile gösterildi).</div>`;
    });
  }

  if (move.replyBestMove && replySan) {
    $('#foxPlayReplyBtn')?.addEventListener('click', () => {
      const from = move.replyBestMove.slice(0, 2);
      const to = move.replyBestMove.slice(2, 4);
      const promo = move.replyBestMove.length > 4 ? move.replyBestMove[4] : 'q';
      tryPlayUserMove(from, to, promo);
    });
  }
}

function renderMovesTable(moves) {
  const el = $('#movesTable');
  if (!moves.length) {
    el.innerHTML = '<div class="muted" style="grid-column: 1 / -1;">Analiz için "Analiz Et" butonuna basabilirsin.</div>';
    return;
  }

  let html = '';
  for (let i = 0; i < moves.length; i += 2) {
    const w = moves[i];
    const b = moves[i + 1];
    html += `<div class="move-num">${w.moveNumber}.</div>`;
    html += renderMoveCell(w);
    html += b ? renderMoveCell(b) : '<div></div>';
  }
  el.innerHTML = html;

  el.querySelectorAll('.move-cell').forEach((cell) => {
    cell.addEventListener('click', () => setPly(Number(cell.dataset.ply)));
  });
}

function renderMoveCell(m) {
  const meta = m.evaluating
    ? { icon: '…', cls: 'cls-good' }
    : m.unscored && !m.isBranchMove
    ? { icon: '', cls: '' }
    : (CLS_META[m.classification] || CLS_META.good);
  const active = state.currentPly === m.ply ? 'active' : '';
  return `
    <div class="move-cell ${active}" data-ply="${m.ply}">
      <span>${escapeHtml(m.san)}</span>
      <span class="${meta.cls}">${meta.icon}</span>
    </div>
  `;
}

function renderEvalGraph(moves) {
  const svg = $('#evalGraph');
  if (!moves.length) {
    svg.innerHTML = '';
    return;
  }
  const width = 400;
  const height = 68;
  const mid = height / 2;
  const points = moves.map((m, idx) => {
    const x = (idx / Math.max(1, moves.length - 1)) * width;
    const clamped = Math.max(-700, Math.min(700, m.whiteCpAfter));
    const y = mid - (clamped / 700) * (mid - 4);
    return `${x.toFixed(1)},${y.toFixed(1)}`;
  });

  svg.innerHTML = `
    <line x1="0" y1="${mid}" x2="${width}" y2="${mid}" stroke="#35302a" stroke-width="1" />
    <polyline fill="none" stroke="#e67e36" stroke-width="2" points="${points.join(' ')}" />
  `;
}

function setPly(ply, { silent = false, keepDrawings = false } = {}) {
  const { moves } = getActiveLine();
  const nextPly = Math.max(0, Math.min(moves.length, ply));
  const changed = nextPly !== state.currentPly;
  state.currentPly = nextPly;

  if (changed) {
    clearSelection();
  }
  if (changed && !keepDrawings) {
    clearDrawings();
  }

  const move = state.currentPly > 0 ? moves[state.currentPly - 1] : null;
  const fen = move ? move.afterFen : (moves[0]?.beforeFen || START_FEN);

  if (changed && !silent && move) {
    soundPlayer.playForMove(move.san);
  }

  renderBoard(fen, move);
  renderArrows();
  $('#moveCounter').textContent = `${state.currentPly} / ${moves.length}`;

  const cp = move ? (move.whiteCpAfter ?? 0) : 0;
  const clamped = Math.max(-900, Math.min(900, cp));
  const pct = 50 + (clamped / 900) * 50;
  $('#evalFill').style.height = `${pct.toFixed(1)}%`;
  $('#evalScore').textContent = move?.mateAfter !== null && move?.mateAfter !== undefined
    ? `M${Math.abs(move.mateAfter)}`
    : move?.unscored && !move?.isBranchMove
    ? '—'
    : `${(cp / 100).toFixed(1)}`;

  document.querySelectorAll('.move-cell').forEach((c) => {
    const isActive = Number(c.dataset.ply) === state.currentPly;
    c.classList.toggle('active', isActive);
    if (isActive) c.scrollIntoView({ block: 'nearest' });
  });

  renderFoxAdvisor(move, state.selectedGame);
}

function fenToGrid(fen) {
  const boardPart = fen.split(' ')[0];
  const rows = boardPart.split('/');
  const grid = [];
  for (const row of rows) {
    const out = [];
    for (const ch of row) {
      if (/\d/.test(ch)) {
        for (let i = 0; i < Number(ch); i++) out.push('');
      } else {
        out.push(ch);
      }
    }
    grid.push(out);
  }
  return grid;
}

function renderBoard(fen, activeMove) {
  const boardEl = $('#chessBoard');
  const grid = fenToGrid(fen);
  const toSq = activeMove?.lan?.slice(2, 4) || '';
  const fromSq = activeMove?.lan?.slice(0, 2) || '';
  const meta = activeMove && !activeMove.unscored ? CLS_META[activeMove.classification] : null;

  let html = '';
  for (let rIdx = 0; rIdx < 8; rIdx++) {
    const r = state.flipped ? 7 - rIdx : rIdx;
    for (let cIdx = 0; cIdx < 8; cIdx++) {
      const c = state.flipped ? 7 - cIdx : cIdx;
      const fileChar = 'abcdefgh'[c];
      const rankChar = String(8 - r);
      const sqName = `${fileChar}${rankChar}`;
      const isLight = (r + c) % 2 === 0;
      const piece = grid[r][c];
      const lastMoveCls = sqName === toSq || sqName === fromSq ? 'last-move' : '';
      const markedCls = state.markedSquares.has(sqName) ? 'user-marked' : '';
      const selectedCls = state.selectedSquare === sqName ? 'selected-sq' : '';
      const legalMove = state.legalTargets.get(sqName);
      const interactiveCls = (piece || legalMove) ? 'interactive' : '';
      const rankCoord = cIdx === 0 ? `<span class="coord-rank">${rankChar}</span>` : '';
      const fileCoord = rIdx === 7 ? `<span class="coord-file">${fileChar}</span>` : '';
      const legalIndicator = legalMove
        ? (legalMove.captured || piece ? '<span class="legal-ring"></span>' : '<span class="legal-dot"></span>')
        : '';
      const badge = sqName === toSq && meta
        ? `<span class="sq-badge ${meta.bg}">${meta.icon}</span>`
        : '';

      html += `
        <div class="sq ${isLight ? 'light' : 'dark'} ${lastMoveCls} ${markedCls} ${selectedCls} ${interactiveCls}" data-sq="${sqName}">
          ${rankCoord}
          ${fileCoord}
          ${piece ? pieceSvg(piece) : ''}
          ${legalIndicator}
          ${badge}
        </div>
      `;
    }
  }
  boardEl.innerHTML = html;
}

// Right-click Arrow Drawing & Square Marking
function squareCenter(sqName) {
  const fileIdx = 'abcdefgh'.indexOf(sqName[0]);
  const rankIdx = 8 - Number(sqName[1]);
  const visCol = state.flipped ? 7 - fileIdx : fileIdx;
  const visRow = state.flipped ? 7 - rankIdx : rankIdx;
  return {
    x: visCol * 100 + 50,
    y: visRow * 100 + 50
  };
}

function renderArrows() {
  const svg = $('#arrowOverlay');
  const defs = svg.querySelector('defs').outerHTML;
  const colorMap = {
    amber: { stroke: 'rgba(235, 149, 50, 0.86)', marker: 'url(#arrowHeadAmber)' },
    green: { stroke: 'rgba(96, 178, 92, 0.86)', marker: 'url(#arrowHeadGreen)' },
    red: { stroke: 'rgba(224, 82, 82, 0.86)', marker: 'url(#arrowHeadRed)' }
  };

  const lines = state.arrows.map((a) => {
    const p1 = squareCenter(a.from);
    const p2 = squareCenter(a.to);
    const dx = p2.x - p1.x;
    const dy = p2.y - p1.y;
    const len = Math.hypot(dx, dy) || 1;
    const ux = dx / len;
    const uy = dy / len;
    const x1 = p1.x + ux * 16;
    const y1 = p1.y + uy * 16;
    const x2 = p2.x - ux * 22;
    const y2 = p2.y - uy * 22;
    const style = colorMap[a.color] || colorMap.amber;
    return `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="${style.stroke}" stroke-width="14" stroke-linecap="round" marker-end="${style.marker}" />`;
  });

  svg.innerHTML = defs + lines.join('');
}

function clearDrawings() {
  state.arrows = [];
  state.markedSquares.clear();
  renderArrows();
  document.querySelectorAll('.sq.user-marked').forEach((el) => el.classList.remove('user-marked'));
}

function selectPieceSquare(sqName) {
  const fen = getCurrentFen();
  try {
    const chess = new Chess(fen);
    const legal = chess.moves({ square: sqName, verbose: true });
    if (!legal.length) {
      clearSelection();
      renderBoard(fen, getActiveLine().moves[state.currentPly - 1] || null);
      return false;
    }
    state.selectedSquare = sqName;
    state.legalTargets = new Map();
    for (const m of legal) {
      state.legalTargets.set(m.to, m);
    }
    renderBoard(fen, getActiveLine().moves[state.currentPly - 1] || null);
    return true;
  } catch {
    return false;
  }
}

async function tryPlayUserMove(fromSq, toSq, promotion = 'q') {
  const fen = getCurrentFen();
  let moveObj;
  let afterFen;
  try {
    const chess = new Chess(fen);
    moveObj = chess.move({ from: fromSq, to: toSq, promotion });
    if (!moveObj) return false;
    afterFen = chess.fen();
  } catch {
    return false;
  }

  clearSelection();
  clearDrawings();

  const mainMoves = state.selectedGame?.moves || [];
  const activeBranch = getActiveBranch();

  // If on main line and matches next mainline move, just advance
  if (!activeBranch && mainMoves[state.currentPly] && mainMoves[state.currentPly].lan === moveObj.lan) {
    setPly(state.currentPly + 1);
    return true;
  }

  // If already in a branch and matches next move in that branch, advance
  if (activeBranch) {
    const { moves } = getActiveLine();
    if (moves[state.currentPly] && moves[state.currentPly].lan === moveObj.lan) {
      setPly(state.currentPly + 1);
      return true;
    }
  }

  // Otherwise create or extend a Git-like variation branch
  const prevMove = getActiveLine().moves[state.currentPly - 1] || null;
  const ply = state.currentPly + 1;
  const moveNumber = Math.floor((ply - 1) / 2) + 1;
  const newMove = {
    ply,
    moveNumber,
    color: moveObj.color === 'w' ? 'white' : 'black',
    isPlayerMove: state.selectedGame ? (moveObj.color === (state.selectedGame.player_color === 'white' ? 'w' : 'b')) : true,
    san: moveObj.san,
    lan: moveObj.lan,
    beforeFen: fen,
    afterFen,
    bestMove: null,
    bestMoveSan: null,
    whiteCpBefore: prevMove?.whiteCpAfter ?? 0,
    whiteCpAfter: prevMove?.whiteCpAfter ?? 0,
    mateAfter: null,
    cpLoss: 0,
    classification: 'good',
    isBranchMove: true,
    evaluating: true
  };

  let targetBranch = activeBranch;
  if (!targetBranch) {
    if (state.selectedGame?.isSandbox && state.currentPly === mainMoves.length) {
      // In empty study board, extend main line directly when playing at the tip
      newMove.isBranchMove = false;
      mainMoves.push(newMove);
    } else {
      const branchNum = state.branches.length + 1;
      const label = `${moveNumber}${moveObj.color === 'w' ? '.' : '...'}${moveObj.san}`;
      targetBranch = {
        id: `branch-${Date.now()}-${branchNum}`,
        name: label,
        anchorPly: state.currentPly,
        moves: [newMove]
      };
      state.branches.push(targetBranch);
      state.activeBranchId = targetBranch.id;
    }
  } else {
    const branchOffset = state.currentPly - targetBranch.anchorPly;
    if (branchOffset === targetBranch.moves.length) {
      targetBranch.moves.push(newMove);
    } else {
      const prefix = targetBranch.moves.slice(0, Math.max(0, branchOffset));
      const branchNum = state.branches.length + 1;
      const label = `${moveNumber}${moveObj.color === 'w' ? '.' : '...'}${moveObj.san}`;
      targetBranch = {
        id: `branch-${Date.now()}-${branchNum}`,
        name: label,
        anchorPly: targetBranch.anchorPly,
        moves: [...prefix, newMove]
      };
      state.branches.push(targetBranch);
      state.activeBranchId = targetBranch.id;
    }
  }

  soundPlayer.playForMove(newMove.san);
  const { moves: updatedMoves } = getActiveLine();
  state.currentPly = ply;
  renderBranchBar();
  renderMovesTable(updatedMoves);
  renderEvalGraph(updatedMoves);
  setPly(ply, { silent: true });

  // Evaluate hypothetical branch move with Stockfish on backend
  try {
    const prevEval = prevMove && !prevMove.unscored && prevMove.afterEval
      ? prevMove.afterEval
      : (prevMove && !prevMove.unscored && prevMove.whiteCpAfter !== undefined
          ? { whiteCp: prevMove.whiteCpAfter, bestMove: null, pv2WhiteCp: null }
          : null);

    const evalRes = await api('/api/evaluate', {
      method: 'POST',
      body: JSON.stringify({
        beforeFen: newMove.beforeFen,
        afterFen: newMove.afterFen,
        lan: newMove.lan,
        san: newMove.san,
        ply: newMove.ply,
        piece: moveObj.piece,
        isCapture: Boolean(moveObj.captured),
        prevEval
      })
    });

    Object.assign(newMove, {
      evaluating: false,
      classification: evalRes.classification,
      cpLoss: evalRes.cpLoss,
      bestMove: evalRes.bestMove,
      bestMoveSan: evalRes.bestMoveSan,
      whiteCpBefore: evalRes.whiteCpBefore,
      whiteCpAfter: evalRes.whiteCpAfter,
      mateAfter: evalRes.mateAfter,
      replyBestMove: evalRes.replyBestMove,
      replyBestMoveSan: evalRes.replyBestMoveSan,
      replySide: evalRes.replySide,
      afterEval: evalRes.afterEval
    });

    const lineNow = getActiveLine().moves;
    renderMovesTable(lineNow);
    renderEvalGraph(lineNow);
    if (getCurrentFen() === newMove.afterFen) {
      setPly(state.currentPly, { silent: true, keepDrawings: true });
    }
  } catch (err) {
    newMove.evaluating = false;
    showToast(err.message);
  }

  return true;
}

function setupBoardDrawing() {
  const wrap = $('#boardCanvasWrap');
  wrap.addEventListener('contextmenu', (e) => e.preventDefault());

  let dragPiece = null;

  function cleanupDrag() {
    if (!dragPiece) return;
    if (dragPiece.ghostEl) dragPiece.ghostEl.remove();
    if (dragPiece.hoverEl) dragPiece.hoverEl.classList.remove('drag-hover');
    document.querySelectorAll('.sq.dragging-origin').forEach((el) => el.classList.remove('dragging-origin'));
    document.body.classList.remove('is-dragging');
    dragPiece = null;
  }

  wrap.addEventListener('mousedown', (e) => {
    const sqEl = e.target.closest('.sq');
    if (e.button === 0) {
      if (state.arrows.length || state.markedSquares.size) {
        clearDrawings();
      }
      if (!sqEl) return;
      const sqName = sqEl.dataset.sq;

      // If clicking a legal target of an already selected piece, play immediately
      if (state.selectedSquare && state.legalTargets.has(sqName)) {
        tryPlayUserMove(state.selectedSquare, sqName);
        return;
      }

      const fen = getCurrentFen();
      try {
        const chess = new Chess(fen);
        const piece = chess.get(sqName);
        const legal = chess.moves({ square: sqName, verbose: true });
        if (!piece || !legal.length) {
          clearSelection();
          renderBoard(fen, getActiveLine().moves[state.currentPly - 1] || null);
          return;
        }

        const wasSame = state.selectedSquare === sqName;
        const pieceCode = piece.color === 'w' ? piece.type.toUpperCase() : piece.type.toLowerCase();
        const rect = sqEl.getBoundingClientRect();

        state.selectedSquare = sqName;
        state.legalTargets = new Map();
        for (const m of legal) state.legalTargets.set(m.to, m);
        renderBoard(fen, getActiveLine().moves[state.currentPly - 1] || null);

        dragPiece = {
          fromSq: sqName,
          pieceCode,
          startX: e.clientX,
          startY: e.clientY,
          size: rect.width,
          wasSame,
          active: false,
          ghostEl: null,
          hoverEl: null
        };
      } catch {
        // ignore
      }
      return;
    }
    if (e.button === 2 && sqEl) {
      state.dragStartSq = sqEl.dataset.sq;
    }
  });

  window.addEventListener('mousemove', (e) => {
    if (!dragPiece) return;
    const dist = Math.hypot(e.clientX - dragPiece.startX, e.clientY - dragPiece.startY);
    if (!dragPiece.active && dist > 4) {
      dragPiece.active = true;
      document.body.classList.add('is-dragging');
      const originEl = document.querySelector(`.sq[data-sq="${dragPiece.fromSq}"]`);
      if (originEl) originEl.classList.add('dragging-origin');

      const ghost = document.createElement('div');
      ghost.className = 'drag-ghost';
      ghost.style.width = `${dragPiece.size}px`;
      ghost.style.height = `${dragPiece.size}px`;
      ghost.innerHTML = pieceSvg(dragPiece.pieceCode);
      document.body.appendChild(ghost);
      dragPiece.ghostEl = ghost;
    }

    if (dragPiece.active && dragPiece.ghostEl) {
      const half = dragPiece.size / 2;
      dragPiece.ghostEl.style.transform = `translate3d(${(e.clientX - half).toFixed(1)}px, ${(e.clientY - half).toFixed(1)}px, 0) scale(1.14)`;

      const underEl = document.elementFromPoint(e.clientX, e.clientY)?.closest('.sq');
      if (dragPiece.hoverEl && dragPiece.hoverEl !== underEl) {
        dragPiece.hoverEl.classList.remove('drag-hover');
        dragPiece.hoverEl = null;
      }
      if (underEl && state.legalTargets.has(underEl.dataset.sq)) {
        underEl.classList.add('drag-hover');
        dragPiece.hoverEl = underEl;
      }
    }
  });

  window.addEventListener('mouseup', (e) => {
    if (e.button === 0 && dragPiece) {
      const { fromSq, active, wasSame } = dragPiece;
      const sqEl = document.elementFromPoint(e.clientX, e.clientY)?.closest('.sq');
      const endSq = sqEl?.dataset.sq || null;
      cleanupDrag();

      if (active) {
        if (endSq && endSq !== fromSq && state.legalTargets.has(endSq)) {
          tryPlayUserMove(fromSq, endSq);
        } else {
          renderBoard(getCurrentFen(), getActiveLine().moves[state.currentPly - 1] || null);
        }
        return;
      }

      // Click without drag: toggle selection off if same square was already selected
      if (wasSame) {
        clearSelection();
        renderBoard(getCurrentFen(), getActiveLine().moves[state.currentPly - 1] || null);
      }
      return;
    }

    if (e.button !== 2 || !state.dragStartSq) return;
    const startSq = state.dragStartSq;
    state.dragStartSq = null;

    const sqEl = document.elementFromPoint(e.clientX, e.clientY)?.closest('.sq');
    if (!sqEl) return;
    const endSq = sqEl.dataset.sq;

    if (startSq === endSq) {
      if (state.markedSquares.has(endSq)) {
        state.markedSquares.delete(endSq);
        sqEl.classList.remove('user-marked');
      } else {
        state.markedSquares.add(endSq);
        sqEl.classList.add('user-marked');
      }
      return;
    }

    const color = e.shiftKey ? 'green' : (e.ctrlKey || e.altKey) ? 'red' : 'amber';
    const existingIdx = state.arrows.findIndex((a) => a.from === startSq && a.to === endSq);
    if (existingIdx >= 0) {
      state.arrows.splice(existingIdx, 1);
    } else {
      state.arrows.push({ from: startSq, to: endSq, color });
    }
    renderArrows();
  });
}

function renderCoachBox(aiSummary, game) {
  const box = $('#coachOutput');
  const badge = $('#coachProviderBadge');
  if (!aiSummary) {
    badge.textContent = 'Bekliyor';
    box.innerHTML = '<p class="muted">Maç analiz edildikten sonra aşama bazlı Elo ve kritik hamle özeti burada yer alır.</p>';
    return;
  }

  badge.textContent = `${aiSummary.provider} · ${aiSummary.tokensUsed || 0} token`;
  const tipsHtml = (aiSummary.tips || []).map((t) => `<li>${escapeHtml(t)}</li>`).join('');
  box.innerHTML = `
    <p><strong>${escapeHtml(aiSummary.summary)}</strong></p>
    ${game.estimated_elo ? `<p class="muted">Açılış: ~${game.opening_elo ?? '—'} · Orta: ~${game.middlegame_elo ?? '—'} · Son: ~${game.endgame_elo ?? '—'}</p>` : ''}
    <ul>${tipsHtml}</ul>
    <p class="muted"><strong>Açılış & Varyant Tavsiyesi:</strong> ${escapeHtml(aiSummary.openingAdvice || '')}</p>
  `;
}

async function loadOpenings() {
  const data = await api('/api/openings');
  $('#openingStyleBadge').textContent = `${data.summary.detectedStyle} · ${data.summary.preferredWhiteMove}`;

  const recEl = $('#openingRecommendations');
  recEl.innerHTML = data.recommendations
    .map(
      (r) => `
      <div class="rec-card">
        <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;">
          <h4>${escapeHtml(r.name)} (${escapeHtml(r.eco)})</h4>
          <span class="badge">${r.color === 'white' ? 'Beyaz' : 'Siyah'}</span>
        </div>
        <p class="muted" style="margin:4px 0 8px;">${escapeHtml(r.reason)}</p>
        <div style="font-size:0.82rem;margin-bottom:8px;">
          ${r.variants
            .map(
              (v) => `<div>• <strong>${escapeHtml(v.name)}:</strong> <code>${escapeHtml(v.line)}</code> — ${escapeHtml(v.idea)}</div>`
            )
            .join('')}
        </div>
        <button class="btn btn-secondary btn-sm add-rec-variant"
          data-name="${escapeHtml(r.name)}"
          data-eco="${escapeHtml(r.eco)}"
          data-color="${r.color}"
          data-line="${escapeHtml(r.pgnLine)}"
          data-notes="${escapeHtml(r.reason)}">
          Varyant Defterime Ekle
        </button>
      </div>
    `
    )
    .join('');

  recEl.querySelectorAll('.add-rec-variant').forEach((btn) => {
    btn.addEventListener('click', async () => {
      await api('/api/variants', {
        method: 'POST',
        body: JSON.stringify({
          openingName: btn.dataset.name,
          eco: btn.dataset.eco,
          color: btn.dataset.color,
          pgnLine: btn.dataset.line,
          notes: btn.dataset.notes
        })
      });
      showToast('Varyant defterine eklendi.');
      loadOpenings();
    });
  });

  renderSavedVariants(data.savedVariants);

  const tbody = $('#openingsTableBody');
  tbody.innerHTML = data.openings.length
    ? data.openings
        .map(
          (o) => `
        <tr>
          <td>${escapeHtml(o.openingName)} <span class="muted">${escapeHtml(o.eco)}</span></td>
          <td>${o.color === 'white' ? 'Beyaz' : 'Siyah'}</td>
          <td>${o.games} (${o.wins}G/${o.draws}B/${o.losses}M)</td>
          <td>%${o.winRate}</td>
          <td>${o.avgAccuracy !== null ? `%${o.avgAccuracy}` : '—'}</td>
          <td>${o.avgAcpl ?? '—'}</td>
        </tr>
      `
        )
        .join('')
    : '<tr><td colspan="6" class="muted">Henüz maç verisi yok.</td></tr>';
}

function renderSavedVariants(variants) {
  const listEl = $('#savedVariantsList');
  if (!variants.length) {
    listEl.innerHTML = '<div class="empty-state">Henüz kayıtlı varyantın yok. Soldaki önerilerden ekleyebilir veya kendin yazabilirsin.</div>';
    return;
  }

  listEl.innerHTML = variants
    .map(
      (v) => `
      <div class="var-card">
        <div style="display:flex;justify-content:space-between;align-items:center;">
          <h4>${v.mastered ? '[Öğrenildi] ' : ''}${escapeHtml(v.opening_name)}</h4>
          <div style="display:flex;gap:6px;">
            <button class="btn btn-sm toggle-var" data-id="${v.id}" data-mastered="${v.mastered ? 0 : 1}">
              ${v.mastered ? 'Öğrenildi' : 'Çalışılıyor'}
            </button>
            <button class="btn btn-sm del-var" data-id="${v.id}">Sil</button>
          </div>
        </div>
        <div style="margin:4px 0;"><code>${escapeHtml(v.pgn_line)}</code></div>
        ${v.notes ? `<div class="muted">${escapeHtml(v.notes)}</div>` : ''}
      </div>
    `
    )
    .join('');

  listEl.querySelectorAll('.toggle-var').forEach((btn) => {
    btn.addEventListener('click', async () => {
      await api(`/api/variants/${btn.dataset.id}`, {
        method: 'PATCH',
        body: JSON.stringify({ mastered: Number(btn.dataset.mastered) === 1 })
      });
      loadOpenings();
    });
  });

  listEl.querySelectorAll('.del-var').forEach((btn) => {
    btn.addEventListener('click', async () => {
      await api(`/api/variants/${btn.dataset.id}`, { method: 'DELETE' });
      loadOpenings();
    });
  });
}

function renderTrackingCharts(dashboard) {
  const svg = $('#eloChart');
  const timeline = dashboard.eloTimeline || [];
  if (timeline.length < 2) {
    svg.innerHTML = '<text x="20" y="110" fill="#9e9589" font-size="14">Elo grafiği için en az 2 analiz edilmiş maç gerekli.</text>';
  } else {
    const ratings = timeline.flatMap((t) => [t.chesscomRating, t.estimatedElo]).filter((v) => v != null);
    const minElo = Math.min(...ratings) - 40;
    const maxElo = Math.max(...ratings) + 40;
    const w = 800;
    const h = 220;
    const toPt = (idx, val) => {
      const x = 30 + (idx / (timeline.length - 1)) * (w - 60);
      const y = h - 25 - ((val - minElo) / Math.max(1, maxElo - minElo)) * (h - 50);
      return `${x.toFixed(1)},${y.toFixed(1)}`;
    };

    const chessPts = timeline.map((t, i) => toPt(i, t.chesscomRating || minElo)).join(' ');
    const estPts = timeline.map((t, i) => toPt(i, t.estimatedElo || minElo)).join(' ');

    svg.innerHTML = `
      <polyline fill="none" stroke="#6aa4e8" stroke-width="2" points="${chessPts}" />
      <polyline fill="none" stroke="#e67e36" stroke-width="2.5" points="${estPts}" />
      <text x="30" y="18" fill="#6aa4e8" font-size="12">— Chess.com Puanı</text>
      <text x="180" y="18" fill="#e67e36" font-size="12">— FoxCheck Tahmini Elo</text>
      <text x="30" y="210" fill="#9e9589" font-size="11">Alt: ${minElo} · Üst: ${maxElo}</text>
    `;
  }

  const best = dashboard.insights?.bestHour;
  const worst = dashboard.insights?.worstHour;
  $('#hourlyInsightText').textContent = best && worst
    ? `En verimli saat: ${best.label} (%${best.winRate}) · En riskli: ${worst.label} (%${worst.winRate})`
    : 'Saatlik içgörü için daha fazla maç verisi birikmeli.';

  $('#hourlyGrid').innerHTML = (dashboard.hourly || [])
    .map((h) => {
      const bg = h.games === 0
        ? ''
        : h.winRate >= 55
        ? 'border-color: rgba(91,179,104,0.6);'
        : h.winRate <= 40
        ? 'border-color: rgba(224,93,82,0.6);'
        : '';
      return `
        <div class="hour-cell" style="${bg}">
          <div><strong>${h.label}</strong></div>
          <div>${h.games} maç</div>
          <div class="muted">${h.winRate !== null ? `%${h.winRate}` : '—'}</div>
        </div>
      `;
    })
    .join('');

  const moodEl = $('#moodStatsBox');
  moodEl.innerHTML = (dashboard.moodStats || []).length
    ? dashboard.moodStats
        .map((m) => `<span class="badge">${escapeHtml(m.mood)}: ${m.games} maç (%${m.winRate} G, Doğruluk: ${m.avgAccuracy ?? '—'}%)</span>`)
        .join('')
    : '<span class="muted">Maç sonu notlarında ruh hali seçtikçe burada performans korelasyonu oluşur.</span>';

  $('#activityLogList').innerHTML = (dashboard.recentLogs || [])
    .map((l) => {
      const t = new Date(l.created_at).toLocaleString('tr-TR');
      return `<div class="log-row"><span class="muted">[${t}]</span> ${escapeHtml(l.message)}</div>`;
    })
    .join('');
}

function toggleProviderFields() {
  const val = $('#settingAiProvider').value;
  $('#deepseekFields').classList.toggle('hidden', val !== 'deepseek');
  $('#ollamaFields').classList.toggle('hidden', val !== 'ollama');
}

// Init & Event Listeners
setupTabs();
setupBoardDrawing();

$('#syncForm').addEventListener('submit', async (e) => {
  e.preventDefault();
  const username = $('#usernameInput').value.trim();
  if (!username) return showToast('Chess.com kullanıcı adı girmelisin.');
  const btn = $('#syncBtn');
  btn.disabled = true;
  btn.textContent = 'Çekiliyor...';
  try {
    const res = await api('/api/sync', {
      method: 'POST',
      body: JSON.stringify({ username, monthsBack: Number($('#monthsSelect').value), maxGames: 60 })
    });
    showToast(`${res.username}: ${res.totalFetched} maç tarandı, ${res.newlyInserted} yeni maç eklendi.`);
    await Promise.all([loadState(), loadGames({ autoSelectFirst: true })]);
    autoAnalyzeRecentGames(10);
  } catch (err) {
    showToast(err.message);
  } finally {
    btn.disabled = false;
    btn.textContent = 'Maçları Çek';
  }
});

$('#gameFilter').addEventListener('change', () => loadGames());

$('#analyzeBtn').addEventListener('click', async () => {
  if (!state.selectedGame) return;
  const btn = $('#analyzeBtn');
  btn.disabled = true;
  btn.textContent = 'Analiz...';
  try {
    const data = await api(`/api/games/${encodeURIComponent(state.selectedGame.id)}/analyze`, {
      method: 'POST',
      body: JSON.stringify({ force: Boolean(state.selectedGame.analyzed) })
    });
    state.selectedGame = data.game;
    renderGameDetail(data.game, data.reflection);
    await Promise.all([loadState(), loadGames()]);
    showToast(`Analiz tamamlandı. Tahmini Elo: ${data.game.estimated_elo}`);
  } catch (err) {
    showToast(err.message);
  } finally {
    btn.disabled = false;
    btn.textContent = 'Analiz Et';
  }
});

$('#aiCoachBtn').addEventListener('click', async () => {
  if (!state.selectedGame) return;
  const btn = $('#aiCoachBtn');
  btn.disabled = true;
  btn.textContent = 'Koç...';
  try {
    const useExternalAi = state.settings?.ai_provider && state.settings.ai_provider !== 'none';
    const data = await api(`/api/games/${encodeURIComponent(state.selectedGame.id)}/coach`, {
      method: 'POST',
      body: JSON.stringify({ useExternalAi })
    });
    state.selectedGame.aiSummary = data.aiSummary;
    renderCoachBox(data.aiSummary, state.selectedGame);
    document.querySelector('[data-subtab="coach"]').click();
    showToast(`Koç yorumu hazır (${data.aiSummary.provider}).`);
  } catch (err) {
    showToast(err.message);
  } finally {
    btn.disabled = false;
    btn.textContent = 'Koç Özeti';
  }
});

$('#reflectionForm').addEventListener('submit', async (e) => {
  e.preventDefault();
  if (!state.selectedGame) return;
  try {
    const data = await api(`/api/games/${encodeURIComponent(state.selectedGame.id)}/reflection`, {
      method: 'POST',
      body: JSON.stringify({
        perceivedMistake: $('#perceivedMistake').value,
        missedThings: $('#missedThings').value,
        moodTag: $('#moodTag').value
      })
    });
    if (data.aiSummary) {
      state.selectedGame.aiSummary = data.aiSummary;
    }
    renderGameDetail(state.selectedGame, data.reflection);
    await Promise.all([loadState(), loadGames()]);
    showToast('Değerlendirme notun kaydedildi.');
  } catch (err) {
    showToast(err.message);
  }
});

$('#variantForm').addEventListener('submit', async (e) => {
  e.preventDefault();
  try {
    await api('/api/variants', {
      method: 'POST',
      body: JSON.stringify({
        openingName: $('#varOpeningName').value,
        color: $('#varColor').value,
        pgnLine: $('#varPgnLine').value,
        notes: $('#varNotes').value
      })
    });
    $('#variantForm').reset();
    showToast('Varyant notu kaydedildi.');
    loadOpenings();
  } catch (err) {
    showToast(err.message);
  }
});

$('#settingDepth').addEventListener('input', (e) => {
  $('#settingDepthValue').textContent = e.target.value;
});

$('#settingAiProvider').addEventListener('change', toggleProviderFields);

$('#settingsForm').addEventListener('submit', async (e) => {
  e.preventDefault();
  try {
    await api('/api/settings', {
      method: 'POST',
      body: JSON.stringify({
        analysis_depth: Number($('#settingDepth').value),
        ai_provider: $('#settingAiProvider').value,
        deepseek_api_key: $('#settingDeepseekKey').value,
        ollama_url: $('#settingOllamaUrl').value,
        ollama_model: $('#settingOllamaModel').value
      })
    });
    $('#settingDeepseekKey').value = '';
    await loadState();
    showToast('Ayarlar kaydedildi.');
  } catch (err) {
    showToast(err.message);
  }
});

$('#sandboxBtn').addEventListener('click', enterSandboxMode);
$('#sandboxResetBtn').addEventListener('click', enterSandboxMode);

$('#btnStart').addEventListener('click', () => setPly(0));
$('#btnPrev').addEventListener('click', () => setPly(state.currentPly - 1));
$('#btnNext').addEventListener('click', () => setPly(state.currentPly + 1));
$('#btnEnd').addEventListener('click', () => setPly(getActiveLine().moves.length));
$('#btnFlip').addEventListener('click', () => {
  state.flipped = !state.flipped;
  if (state.selectedGame) {
    const g = state.selectedGame;
    const whiteLabel = g.isSandbox ? 'Beyaz' : `${g.white_username || 'Beyaz'} (${g.white_rating || '?'})`;
    const blackLabel = g.isSandbox ? 'Siyah' : `${g.black_username || 'Siyah'} (${g.black_rating || '?'})`;
    $('#topPlayerTag').textContent = state.flipped ? whiteLabel : blackLabel;
    $('#bottomPlayerTag').textContent = state.flipped ? blackLabel : whiteLabel;
  }
  setPly(state.currentPly, { silent: true });
});

$('#btnSound').addEventListener('click', () => {
  soundPlayer.enabled = !soundPlayer.enabled;
  $('#btnSound').classList.toggle('active', soundPlayer.enabled);
  showToast(soundPlayer.enabled ? 'Taş sesleri açıldı.' : 'Taş sesleri kapatıldı.');
});

document.addEventListener('keydown', (e) => {
  if (!state.selectedGame) return;
  if (['INPUT', 'TEXTAREA', 'SELECT'].includes(document.activeElement?.tagName)) return;
  if (e.key === 'ArrowLeft') setPly(state.currentPly - 1);
  if (e.key === 'ArrowRight') setPly(state.currentPly + 1);
});

// Boot: load state, games, render empty board immediately, and auto-analyze up to last 10 games if needed
renderBoard(START_FEN, null);
Promise.all([loadState(), loadGames({ autoSelectFirst: true })])
  .then(() => autoAnalyzeRecentGames(10))
  .catch((err) => showToast(err.message));
