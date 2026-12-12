const PIECE_UNICODE = {
  K: '♔', Q: '♕', R: '♖', B: '♗', N: '♘', P: '♙',
  k: '♚', q: '♛', r: '♜', b: '♝', n: '♞', p: '♟'
};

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

const START_FEN = 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1';

const state = {
  games: [],
  selectedGame: null,
  currentPly: 0,
  flipped: false,
  settings: null
};

const $ = (sel) => document.querySelector(sel);

function showToast(msg, duration = 3400) {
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
}

async function loadState() {
  const data = await api('/api/state');
  state.settings = data.settings;

  if (data.settings.chess_username && !$('#usernameInput').value) {
    $('#usernameInput').value = data.settings.chess_username;
  }

  $('#settingDepth').value = data.settings.analysis_depth || 10;
  $('#settingAiProvider').value = data.settings.ai_provider || 'none';
  $('#settingOllamaUrl').value = data.settings.ollama_url || 'http://localhost:11434';
  $('#settingOllamaModel').value = data.settings.ollama_model || 'qwen2.5:7b';
  $('#deepseekKeyStatus').textContent = data.settings.hasDeepSeekKey ? '(Kayıtlı anahtar mevcut)' : '(Anahtar girilmedi)';
  toggleProviderFields();

  const ov = data.dashboard.overview;
  $('#kpiChessComElo').textContent = ov.latestChessComRating ?? '—';
  $('#kpiEstimatedElo').textContent = ov.estimatedElo ?? '—';
  $('#kpiPhaseBreakdown').textContent =
    `Açılış: ${ov.phaseElo.opening ?? '—'} · Orta: ${ov.phaseElo.middlegame ?? '—'} · Son: ${ov.phaseElo.endgame ?? '—'}`;
  $('#kpiAccuracy').textContent = ov.avgAccuracy !== null ? `%${ov.avgAccuracy}` : '—';
  $('#kpiAcpl').textContent = `ACPL: ${ov.avgAcpl ?? '—'}`;
  $('#kpiCounts').textContent = `${ov.totalGames} / ${ov.reflectionCount}`;
  $('#kpiWinRate').textContent = `Kazanma: %${ov.winRate} (${ov.wins}G ${ov.draws}B ${ov.losses}M)`;

  renderTrackingCharts(data.dashboard);
}

async function loadGames() {
  const filter = $('#gameFilter').value;
  const data = await api(`/api/games?filter=${encodeURIComponent(filter)}&limit=80`);
  state.games = data.games;
  renderGamesList();
}

function renderGamesList() {
  const listEl = $('#gamesList');
  if (!state.games.length) {
    listEl.innerHTML = '<div class="empty-state">Gösterilecek maç yok. Yukarıdan Chess.com hesabını bağlayıp maç çekebilirsin.</div>';
    return;
  }

  listEl.innerHTML = state.games
    .map((g) => {
      const selected = state.selectedGame && state.selectedGame.id === g.id ? 'selected' : '';
      const resPill =
        g.result === 'win'
          ? '<span class="pill pill-win">Galibiyet</span>'
          : g.result === 'draw'
          ? '<span class="pill pill-draw">Berabere</span>'
          : '<span class="pill pill-loss">Mağlubiyet</span>';
      const dateStr = new Date((g.end_time || 0) * 1000).toLocaleDateString('tr-TR');
      const colorIcon = g.player_color === 'white' ? '⬜' : '⬛';
      const analyzedBadge = g.analyzed
        ? `<span class="pill pill-win">%${g.player_accuracy} · ~${g.estimated_elo}</span>`
        : '<span class="pill pill-draw">Analiz bekliyor</span>';
      const reflBadge = g.hasReflection ? '📝' : '<span class="pill pill-warn">Not yok</span>';

      return `
        <div class="game-item ${selected}" data-id="${escapeHtml(g.id)}">
          <div class="game-item-top">
            <span>${colorIcon} vs ${escapeHtml(g.opponent_username)} (${g.opponent_rating || '?'})</span>
            ${resPill}
          </div>
          <div class="game-item-sub">
            <span>${escapeHtml(g.opening_name || 'Açılış')}</span>
            <span>${dateStr}</span>
          </div>
          <div class="game-item-sub">
            <span>${analyzedBadge}</span>
            <span>${reflBadge}</span>
          </div>
        </div>
      `;
    })
    .join('');

  listEl.querySelectorAll('.game-item').forEach((el) => {
    el.addEventListener('click', () => selectGame(el.dataset.id));
  });
}

async function selectGame(gameId) {
  const data = await api(`/api/games/${encodeURIComponent(gameId)}`);
  state.selectedGame = data.game;
  state.flipped = data.game.player_color === 'black';
  state.currentPly = data.game.moves?.length ? 0 : 0;

  $('#noGameSelected').classList.add('hidden');
  $('#gameDetailContent').classList.remove('hidden');

  renderGamesList();
  renderGameDetail(data.game, data.reflection);
}

function renderGameDetail(game, reflection) {
  const resText = game.result === 'win' ? 'Galibiyet' : game.result === 'draw' ? 'Berabere' : 'Mağlubiyet';
  $('#detailTitle').textContent = `${game.player_color === 'white' ? 'Beyaz' : 'Siyah'} vs ${game.opponent_username} (${game.opponent_rating || '?'}) — ${resText}`;
  $('#detailMeta').textContent = `${game.opening_name} (${game.eco || 'ECO?'}) · ${game.time_class} · ${game.move_count} hamle`;

  $('#perceivedMistake').value = reflection?.perceived_mistake || '';
  $('#missedThings').value = reflection?.missed_things || '';
  $('#moodTag').value = reflection?.mood_tag || '';
  $('#reflectionStatusBadge').textContent = reflection ? 'Not Kayıtlı' : 'Not Bekliyor';

  renderMoveBadges(game.counts);
  renderMovesTable(game.moves || []);
  renderEvalGraph(game.moves || []);
  renderCoachBox(game.aiSummary, game);
  setPly(state.currentPly);
}

function renderMoveBadges(counts) {
  const el = $('#moveBadges');
  if (!counts) {
    el.innerHTML = '<span class="muted">Hamle etiketleri için Stockfish analizi çalıştır.</span>';
    return;
  }
  el.innerHTML = Object.entries(CLS_META)
    .map(([key, meta]) => {
      const count = counts[key] || 0;
      return `<span class="class-chip"><span class="${meta.cls}">${meta.icon}</span> ${meta.label}: <strong>${count}</strong></span>`;
    })
    .join('');
}

function renderMovesTable(moves) {
  const el = $('#movesTable');
  if (!moves.length) {
    el.innerHTML = '<div class="muted" style="grid-column: 1 / -1;">Henüz analiz edilmedi.</div>';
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
  const meta = CLS_META[m.classification] || CLS_META.good;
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
  const height = 70;
  const mid = height / 2;
  const points = moves.map((m, idx) => {
    const x = (idx / Math.max(1, moves.length - 1)) * width;
    const clamped = Math.max(-700, Math.min(700, m.whiteCpAfter));
    const y = mid - (clamped / 700) * (mid - 4);
    return `${x.toFixed(1)},${y.toFixed(1)}`;
  });

  svg.innerHTML = `
    <line x1="0" y1="${mid}" x2="${width}" y2="${mid}" stroke="#2c3540" stroke-width="1" />
    <polyline fill="none" stroke="#f0883e" stroke-width="2" points="${points.join(' ')}" />
  `;
}

function setPly(ply) {
  const moves = state.selectedGame?.moves || [];
  state.currentPly = Math.max(0, Math.min(moves.length, ply));
  const move = state.currentPly > 0 ? moves[state.currentPly - 1] : null;
  const fen = move ? move.afterFen : (moves[0]?.beforeFen || START_FEN);

  renderBoard(fen, move);
  $('#moveCounter').textContent = `${state.currentPly} / ${moves.length}`;

  const cp = move ? move.whiteCpAfter : 0;
  const clamped = Math.max(-900, Math.min(900, cp));
  const pct = 50 + (clamped / 900) * 50;
  $('#evalFill').style.height = `${pct.toFixed(1)}%`;
  $('#evalScore').textContent = move?.mateAfter !== null && move?.mateAfter !== undefined
    ? `M${Math.abs(move.mateAfter)}`
    : `${(cp / 100).toFixed(1)}`;

  document.querySelectorAll('.move-cell').forEach((c) => {
    c.classList.toggle('active', Number(c.dataset.ply) === state.currentPly);
  });

  const infoEl = $('#selectedMoveInfo');
  if (!move) {
    infoEl.textContent = 'Başlangıç pozisyonu.';
  } else {
    const meta = CLS_META[move.classification] || CLS_META.good;
    infoEl.innerHTML = `
      <strong>${move.moveNumber}${move.color === 'white' ? '.' : '...'} ${escapeHtml(move.san)}</strong>
      · <span class="${meta.cls}">${meta.icon} ${meta.label}</span>
      · Kayıp: ${move.cpLoss} cp
      ${move.bestMove ? `· Motor önerisi: <code>${escapeHtml(move.bestMove)}</code>` : ''}
    `;
  }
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
  const meta = activeMove ? CLS_META[activeMove.classification] : null;

  let html = '';
  for (let rIdx = 0; rIdx < 8; rIdx++) {
    const r = state.flipped ? 7 - rIdx : rIdx;
    for (let cIdx = 0; cIdx < 8; cIdx++) {
      const c = state.flipped ? 7 - cIdx : cIdx;
      const sqName = `${'abcdefgh'[c]}${8 - r}`;
      const isLight = (r + c) % 2 === 0;
      const piece = grid[r][c];
      const highlight = sqName === toSq || sqName === fromSq ? 'highlight' : '';
      const badge = sqName === toSq && meta
        ? `<span class="sq-badge ${meta.bg}">${meta.icon}</span>`
        : '';

      html += `<div class="sq ${isLight ? 'light' : 'dark'} ${highlight}">${piece ? PIECE_UNICODE[piece] : ''}${badge}</div>`;
    }
  }
  boardEl.innerHTML = html;
}

function renderCoachBox(aiSummary, game) {
  const box = $('#coachOutput');
  const badge = $('#coachProviderBadge');
  if (!aiSummary) {
    badge.textContent = 'Henüz üretilmedi';
    box.innerHTML = '<p class="muted">Stockfish analizinden sonra özet ve açılış önerisi burada görünür.</p>';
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
          <h4>${v.mastered ? '✅ ' : ''}${escapeHtml(v.opening_name)}</h4>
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
  // Elo chart
  const svg = $('#eloChart');
  const timeline = dashboard.eloTimeline || [];
  if (timeline.length < 2) {
    svg.innerHTML = '<text x="20" y="110" fill="#93a1b1" font-size="14">Elo grafiği için en az 2 analiz edilmiş maç gerekli.</text>';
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
      <polyline fill="none" stroke="#58a6ff" stroke-width="2" points="${chessPts}" />
      <polyline fill="none" stroke="#f0883e" stroke-width="2.5" points="${estPts}" />
      <text x="30" y="18" fill="#58a6ff" font-size="12">— Chess.com Puanı</text>
      <text x="180" y="18" fill="#f0883e" font-size="12">— FoxCheck Tahmini Elo</text>
      <text x="30" y="210" fill="#93a1b1" font-size="11">Alt: ${minElo} · Üst: ${maxElo}</text>
    `;
  }

  // Hourly grid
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
        ? 'border-color: rgba(63,185,80,0.6);'
        : h.winRate <= 40
        ? 'border-color: rgba(248,81,73,0.6);'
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

  // Mood stats
  const moodEl = $('#moodStatsBox');
  moodEl.innerHTML = (dashboard.moodStats || []).length
    ? dashboard.moodStats
        .map((m) => `<span class="badge">${escapeHtml(m.mood)}: ${m.games} maç (%${m.winRate} G, Doğruluk: ${m.avgAccuracy ?? '—'}%)</span>`)
        .join('')
    : '<span class="muted">Maç sonu notlarında ruh hali seçtikçe burada performans korelasyonu oluşur.</span>';

  // Activity log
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

// Event Listeners
setupTabs();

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
    await Promise.all([loadState(), loadGames()]);
  } catch (err) {
    showToast(err.message);
  } finally {
    btn.disabled = false;
    btn.textContent = 'Hesabı Bağla / Çek';
  }
});

$('#gameFilter').addEventListener('change', loadGames);

$('#analyzeBtn').addEventListener('click', async () => {
  if (!state.selectedGame) return;
  const btn = $('#analyzeBtn');
  btn.disabled = true;
  btn.textContent = 'Stockfish Analiz Ediyor...';
  try {
    const data = await api(`/api/games/${encodeURIComponent(state.selectedGame.id)}/analyze`, {
      method: 'POST',
      body: JSON.stringify({ force: Boolean(state.selectedGame.analyzed) })
    });
    state.selectedGame = data.game;
    renderGameDetail(data.game, data.reflection);
    await Promise.all([loadState(), loadGames()]);
    showToast(`Analiz tamamlandı! Tahmini Elo: ${data.game.estimated_elo}`);
  } catch (err) {
    showToast(err.message);
  } finally {
    btn.disabled = false;
    btn.textContent = 'Stockfish ile Analiz Et';
  }
});

$('#aiCoachBtn').addEventListener('click', async () => {
  if (!state.selectedGame) return;
  const btn = $('#aiCoachBtn');
  btn.disabled = true;
  btn.textContent = 'Koç Hazırlanıyor...';
  try {
    const useExternalAi = state.settings?.ai_provider && state.settings.ai_provider !== 'none';
    const data = await api(`/api/games/${encodeURIComponent(state.selectedGame.id)}/coach`, {
      method: 'POST',
      body: JSON.stringify({ useExternalAi })
    });
    state.selectedGame.aiSummary = data.aiSummary;
    renderCoachBox(data.aiSummary, state.selectedGame);
    showToast(`Koç yorumu hazır (${data.aiSummary.provider}).`);
  } catch (err) {
    showToast(err.message);
  } finally {
    btn.disabled = false;
    btn.textContent = 'Koç Yorumu Al';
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
    showToast('Değerlendirme notun kaydedildi!');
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

$('#btnStart').addEventListener('click', () => setPly(0));
$('#btnPrev').addEventListener('click', () => setPly(state.currentPly - 1));
$('#btnNext').addEventListener('click', () => setPly(state.currentPly + 1));
$('#btnEnd').addEventListener('click', () => setPly((state.selectedGame?.moves || []).length));
$('#btnFlip').addEventListener('click', () => {
  state.flipped = !state.flipped;
  setPly(state.currentPly);
});

document.addEventListener('keydown', (e) => {
  if (!state.selectedGame) return;
  if (['INPUT', 'TEXTAREA', 'SELECT'].includes(document.activeElement?.tagName)) return;
  if (e.key === 'ArrowLeft') setPly(state.currentPly - 1);
  if (e.key === 'ArrowRight') setPly(state.currentPly + 1);
});

// Init
Promise.all([loadState(), loadGames()]).catch((err) => showToast(err.message));
