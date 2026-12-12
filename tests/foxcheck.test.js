import test from 'node:test';
import assert from 'node:assert/strict';
import { openDatabase } from '../src/db.js';
import { parsePgnHeaders, extractOpeningName, normalizeResult } from '../src/chesscom.js';
import { classifyMove, estimateEloFromStats, analyzeGame, getSharedAnalyzer } from '../src/analyzer.js';
import { generateCoaching } from '../src/coach.js';
import { buildOpeningReport } from '../src/openings.js';
import { buildDashboardStats, exportGamesCsv } from '../src/analytics.js';
import { createFoxCheckApp } from '../src/server.js';

const SAMPLE_PGN = `[Event "Live Chess"]
[Site "Chess.com"]
[ECO "C50"]
[ECOUrl "https://www.chess.com/openings/Italian-Game"]
[Termination "white won by checkmate"]

1. e4 e5 2. Bc4 Nc6 3. Qh5 Nf6 4. Qxf7# 1-0`;

test('parsePgnHeaders and extractOpeningName extract ECO and opening name', () => {
  const headers = parsePgnHeaders(SAMPLE_PGN);
  assert.equal(headers.ECO, 'C50');
  assert.equal(extractOpeningName(headers), 'Italian Game');
  assert.equal(normalizeResult('white', 'win', 'checkmated'), 'win');
  assert.equal(normalizeResult('black', 'win', 'checkmated'), 'loss');
  assert.equal(normalizeResult('white', 'stalemate', 'stalemate'), 'draw');
});

test('classifyMove classifies brilliant, best, and blunder moves properly', () => {
  const brilliant = classifyMove({
    ply: 12,
    playedLan: 'f7e8',
    bestMove: 'f7e8',
    winProbBefore: 55,
    winLoss: 0,
    secondBestGapWin: 14,
    materialBefore: 0,
    materialAfter: -3,
    isCapture: false,
    piece: 'n'
  });
  assert.equal(brilliant, 'brilliant');

  const best = classifyMove({
    ply: 4,
    playedLan: 'e2e4',
    bestMove: 'e2e4',
    winProbBefore: 52,
    winLoss: 0.4,
    secondBestGapWin: 2,
    materialBefore: 0,
    materialAfter: 0,
    isCapture: false,
    piece: 'p'
  });
  assert.equal(best, 'best');

  const blunder = classifyMove({
    ply: 10,
    playedLan: 'd1h5',
    bestMove: 'g1f3',
    winProbBefore: 60,
    winLoss: 35,
    secondBestGapWin: 5,
    materialBefore: 0,
    materialAfter: 0,
    isCapture: false,
    piece: 'q'
  });
  assert.equal(blunder, 'blunder');
});

test('estimateEloFromStats stays within realistic chess range', () => {
  const strong = estimateEloFromStats(15, 92, 2000);
  const weak = estimateEloFromStats(110, 52, 800);
  assert.ok(strong > 1900 && strong <= 2900);
  assert.ok(weak >= 300 && weak < 1200);
});

test('analyzeGame runs Stockfish on a real PGN and stores analysis + reflection + coaching', async () => {
  const db = openDatabase(':memory:');
  db.prepare(`
    INSERT INTO games (
      id, username, url, pgn, white_username, black_username,
      white_rating, black_rating, player_color, player_rating,
      opponent_rating, opponent_username, result, termination,
      time_class, time_control, end_time, eco, opening_name, move_count
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `).run(
    'test-game-1',
    'kitsunesgh',
    'https://chess.com/game/1',
    SAMPLE_PGN,
    'kitsunesgh',
    'opponent1',
    1200,
    1180,
    'white',
    1200,
    1180,
    'opponent1',
    'win',
    'checkmate',
    'blitz',
    '180',
    Math.floor(Date.now() / 1000),
    'C50',
    'Italian Game',
    5
  );

  const analyzed = await analyzeGame(db, 'test-game-1', { depth: 7 });
  assert.equal(analyzed.analyzed, 1);
  assert.equal(analyzed.moves.length, 7);
  assert.ok(analyzed.moves[0].bestMoveSan && analyzed.moves[0].bestMoveSan.length <= 5);
  assert.ok(analyzed.estimated_elo > 300);

  db.prepare(`
    INSERT INTO reflections (game_id, perceived_mistake, missed_things, mood_tag, created_at, updated_at)
    VALUES (?, ?, ?, ?, ?, ?)
  `).run('test-game-1', 'Erken vezir çıktım', 'Rakip savunabilirdi', 'focused', Date.now(), Date.now());

  const coaching = await generateCoaching(db, 'test-game-1', { useExternalAi: false });
  assert.equal(coaching.provider, 'local-rules');
  assert.equal(coaching.tokensUsed, 0);
  assert.ok(coaching.tips.length >= 1);

  const openings = buildOpeningReport(db, 'kitsunesgh');
  assert.equal(openings.summary.totalGames, 1);
  assert.ok(openings.recommendations.length >= 1);

  const dashboard = buildDashboardStats(db, 'kitsunesgh');
  assert.equal(dashboard.overview.analyzedCount, 1);
  assert.equal(dashboard.overview.reflectionCount, 1);

  const csv = exportGamesCsv(db, 'kitsunesgh');
  assert.ok(csv.includes('Italian Game'));

  db.close();
});

test('HTTP server serves state, variants CRUD, and exports cleanly', async () => {
  const { server, db } = createFoxCheckApp({ dbPath: ':memory:' });
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  const addr = server.address();
  const baseUrl = `http://127.0.0.1:${addr.port}`;

  try {
    const stateRes = await fetch(`${baseUrl}/api/state`);
    assert.equal(stateRes.status, 200);
    const stateJson = await stateRes.json();
    assert.equal(stateJson.dashboard.overview.totalGames, 0);

    const varRes = await fetch(`${baseUrl}/api/variants`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        openingName: 'Caro-Kann',
        eco: 'B12',
        color: 'black',
        pgnLine: '1. e4 c6 2. d4 d5',
        notes: 'Sağlam merkez'
      })
    });
    assert.equal(varRes.status, 201);
    const varData = await varRes.json();
    assert.equal(varData.variant.opening_name, 'Caro-Kann');

    const csvRes = await fetch(`${baseUrl}/api/export/csv`);
    assert.equal(csvRes.status, 200);
    const csvText = await csvRes.text();
    assert.ok(csvText.startsWith('id,date,color'));

    const vendorRes = await fetch(`${baseUrl}/vendor/chess.js`);
    assert.equal(vendorRes.status, 200);

    const evalRes = await fetch(`${baseUrl}/api/evaluate`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        beforeFen: 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1',
        afterFen: 'rnbqkbnr/pppppppp/8/8/4P3/8/PPPP1PPP/RNBQKBNR b KQkq - 0 1',
        lan: 'e2e4',
        san: 'e4',
        ply: 1,
        piece: 'p',
        depth: 7
      })
    });
    assert.equal(evalRes.status, 200);
    const evalJson = await evalRes.json();
    assert.ok(evalJson.classification);
    assert.ok(evalJson.replyBestMoveSan);
    assert.equal(evalJson.replySide, 'black');
  } finally {
    await new Promise((resolve) => server.close(resolve));
    db.close();
  }
});

test.after(() => {
  getSharedAnalyzer().terminate();
});
