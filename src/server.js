import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { openDatabase, getAllSettings, getSetting, setSetting, logActivity } from './db.js';
import { syncChessComGames } from './chesscom.js';
import { analyzeGame, formatStoredAnalysis, evaluateBranchMove, evaluateSinglePosition } from './analyzer.js';
import { generateCoaching } from './coach.js';
import { buildOpeningReport } from './openings.js';
import { buildDashboardStats, exportGamesCsv } from './analytics.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const PUBLIC_DIR = path.resolve(__dirname, '..', 'public');
const CHESS_JS_ESM = path.resolve(__dirname, '..', 'node_modules', 'chess.js', 'dist', 'esm', 'chess.js');

const MIME_TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png'
};

function sendJson(res, status, data) {
  const payload = JSON.stringify(data);
  res.writeHead(status, {
    'Content-Type': 'application/json; charset=utf-8',
    'Content-Length': Buffer.byteLength(payload)
  });
  res.end(payload);
}

function sendError(res, err) {
  const status = err.status || 500;
  sendJson(res, status, { error: err.message || 'Beklenmeyen sunucu hatası.' });
}

async function readJsonBody(req) {
  const chunks = [];
  let total = 0;
  for await (const chunk of req) {
    total += chunk.length;
    if (total > 2 * 1024 * 1024) {
      const err = new Error('İstek boyutu çok büyük.');
      err.status = 413;
      throw err;
    }
    chunks.push(chunk);
  }
  const raw = Buffer.concat(chunks).toString('utf8').trim();
  if (!raw) return {};
  try {
    return JSON.parse(raw);
  } catch {
    const err = new Error('Geçersiz JSON gövdesi.');
    err.status = 400;
    throw err;
  }
}

function serveStatic(reqPath, res) {
  const safePath = reqPath === '/' ? '/index.html' : reqPath;
  const fullPath = path.resolve(PUBLIC_DIR, `.${safePath}`);
  if (!fullPath.startsWith(PUBLIC_DIR)) {
    res.writeHead(403);
    res.end('Forbidden');
    return;
  }
  if (!fs.existsSync(fullPath) || fs.statSync(fullPath).isDirectory()) {
    res.writeHead(404);
    res.end('Not Found');
    return;
  }
  const ext = path.extname(fullPath);
  res.writeHead(200, { 'Content-Type': MIME_TYPES[ext] || 'application/octet-stream' });
  fs.createReadStream(fullPath).pipe(res);
}

export function createFoxCheckApp({ dbPath } = {}) {
  const db = openDatabase(dbPath);

  const server = http.createServer(async (req, res) => {
    const url = new URL(req.url || '/', 'http://localhost');
    const pathname = url.pathname;

    try {
      if (req.method === 'GET' && pathname === '/vendor/chess.js') {
        res.writeHead(200, { 'Content-Type': 'application/javascript; charset=utf-8' });
        fs.createReadStream(CHESS_JS_ESM).pipe(res);
        return;
      }

      if (req.method === 'POST' && pathname === '/api/evaluate') {
        const body = await readJsonBody(req);
        const depth = Math.max(6, Math.min(14, Number(body.depth || getSetting(db, 'analysis_depth', '10')) || 10));
        if (body.beforeFen && body.afterFen && body.lan) {
          const result = await evaluateBranchMove({
            beforeFen: body.beforeFen,
            afterFen: body.afterFen,
            lan: body.lan,
            san: body.san,
            ply: Number(body.ply || 1),
            piece: body.piece || 'p',
            isCapture: Boolean(body.isCapture),
            prevEval: body.prevEval || null,
            depth
          });
          return sendJson(res, 200, result);
        }
        if (body.fen) {
          const result = await evaluateSinglePosition(body.fen, depth);
          return sendJson(res, 200, result);
        }
        return sendJson(res, 400, { error: 'fen veya beforeFen/afterFen/lan gerekli.' });
      }

      if (req.method === 'GET' && pathname === '/api/health') {
        return sendJson(res, 200, { ok: true, service: 'FoxCheck' });
      }

      if (req.method === 'GET' && pathname === '/api/state') {
        const rawSettings = getAllSettings(db);
        const username = rawSettings.chess_username || '';
        const player = username
          ? db.prepare('SELECT * FROM players WHERE username = ?').get(username.toLowerCase())
          : null;

        const safeSettings = {
          chess_username: username,
          ai_provider: rawSettings.ai_provider || 'none',
          ollama_url: rawSettings.ollama_url || 'http://localhost:11434',
          ollama_model: rawSettings.ollama_model || 'qwen2.5:7b',
          analysis_depth: Number(rawSettings.analysis_depth || 10),
          hasDeepSeekKey: Boolean(rawSettings.deepseek_api_key || process.env.DEEPSEEK_API_KEY)
        };

        const dashboard = buildDashboardStats(db, username || null);
        return sendJson(res, 200, {
          settings: safeSettings,
          player: player ? { ...player, stats: player.stats_json ? JSON.parse(player.stats_json) : {} } : null,
          dashboard
        });
      }

      if (req.method === 'POST' && pathname === '/api/settings') {
        const body = await readJsonBody(req);
        if (body.chess_username !== undefined) setSetting(db, 'chess_username', String(body.chess_username).trim().toLowerCase());
        if (body.ai_provider !== undefined) setSetting(db, 'ai_provider', String(body.ai_provider));
        if (body.deepseek_api_key !== undefined && body.deepseek_api_key !== '') {
          setSetting(db, 'deepseek_api_key', String(body.deepseek_api_key).trim());
        }
        if (body.clear_deepseek_key) setSetting(db, 'deepseek_api_key', '');
        if (body.ollama_url !== undefined) setSetting(db, 'ollama_url', String(body.ollama_url).trim());
        if (body.ollama_model !== undefined) setSetting(db, 'ollama_model', String(body.ollama_model).trim());
        if (body.analysis_depth !== undefined) {
          const d = Math.max(6, Math.min(16, Number(body.analysis_depth) || 10));
          setSetting(db, 'analysis_depth', d);
        }
        logActivity(db, 'settings', 'Uygulama ayarları güncellendi.');
        return sendJson(res, 200, { ok: true });
      }

      if (req.method === 'POST' && pathname === '/api/sync') {
        const body = await readJsonBody(req);
        const username = (body.username || getSetting(db, 'chess_username', '')).trim().toLowerCase();
        if (!username) {
          return sendJson(res, 400, { error: 'Lütfen bir Chess.com kullanıcı adı gir.' });
        }
        setSetting(db, 'chess_username', username);
        const result = await syncChessComGames(db, username, {
          monthsBack: Number(body.monthsBack || 2),
          maxGames: Number(body.maxGames || 50)
        });
        return sendJson(res, 200, result);
      }

      if (req.method === 'GET' && pathname === '/api/games') {
        const username = (url.searchParams.get('username') || getSetting(db, 'chess_username', '')).trim().toLowerCase();
        const filter = url.searchParams.get('filter') || 'all';
        const limit = Math.max(1, Math.min(200, Number(url.searchParams.get('limit') || 60)));

        const clauses = [];
        const params = [];
        if (username) {
          clauses.push('g.username = ?');
          params.push(username);
        }
        if (filter === 'analyzed') clauses.push('g.analyzed = 1');
        else if (filter === 'unanalyzed') clauses.push('g.analyzed = 0');
        else if (filter === 'unreflected') clauses.push('r.id IS NULL');

        const whereSql = clauses.length ? `WHERE ${clauses.join(' AND ')}` : '';
        params.push(limit);

        const rows = db
          .prepare(`
            SELECT g.id, g.username, g.url, g.player_color, g.player_rating, g.opponent_username,
                   g.opponent_rating, g.result, g.termination, g.time_class, g.time_control,
                   g.end_time, g.eco, g.opening_name, g.move_count, g.chesscom_accuracy,
                   g.analyzed, g.player_accuracy, g.player_acpl, g.estimated_elo,
                   g.opening_elo, g.middlegame_elo, g.endgame_elo, g.counts_json,
                   r.id as reflection_id, r.mood_tag, r.perceived_mistake, r.missed_things
            FROM games g
            LEFT JOIN reflections r ON r.game_id = g.id
            ${whereSql}
            ORDER BY g.end_time DESC
            LIMIT ?
          `)
          .all(...params);

        const games = rows.map((r) => ({
          ...r,
          counts: r.counts_json ? JSON.parse(r.counts_json) : null,
          hasReflection: Boolean(r.reflection_id)
        }));
        return sendJson(res, 200, { games });
      }

      const gameDetailMatch = pathname.match(/^\/api\/games\/([^/]+)$/);
      if (req.method === 'GET' && gameDetailMatch) {
        const gameId = decodeURIComponent(gameDetailMatch[1]);
        const row = db.prepare('SELECT * FROM games WHERE id = ?').get(gameId);
        if (!row) return sendJson(res, 404, { error: 'Maç bulunamadı.' });
        const reflection = db.prepare('SELECT * FROM reflections WHERE game_id = ?').get(gameId) || null;
        return sendJson(res, 200, {
          game: formatStoredAnalysis(row),
          reflection
        });
      }

      const analyzeMatch = pathname.match(/^\/api\/games\/([^/]+)\/analyze$/);
      if (req.method === 'POST' && analyzeMatch) {
        const gameId = decodeURIComponent(analyzeMatch[1]);
        const body = await readJsonBody(req);
        const defaultDepth = Number(getSetting(db, 'analysis_depth', '10')) || 10;
        const depth = Math.max(6, Math.min(15, Number(body.depth || defaultDepth)));
        const analyzed = await analyzeGame(db, gameId, { depth, force: Boolean(body.force) });
        const coaching = await generateCoaching(db, gameId, { useExternalAi: false });
        const reflection = db.prepare('SELECT * FROM reflections WHERE game_id = ?').get(gameId) || null;
        return sendJson(res, 200, {
          game: { ...analyzed, aiSummary: coaching },
          reflection
        });
      }

      const coachMatch = pathname.match(/^\/api\/games\/([^/]+)\/coach$/);
      if (req.method === 'POST' && coachMatch) {
        const gameId = decodeURIComponent(coachMatch[1]);
        const body = await readJsonBody(req);
        const coaching = await generateCoaching(db, gameId, { useExternalAi: Boolean(body.useExternalAi) });
        return sendJson(res, 200, { aiSummary: coaching });
      }

      const reflectionMatch = pathname.match(/^\/api\/games\/([^/]+)\/reflection$/);
      if (req.method === 'POST' && reflectionMatch) {
        const gameId = decodeURIComponent(reflectionMatch[1]);
        const body = await readJsonBody(req);
        const game = db.prepare('SELECT id, opponent_username, analyzed FROM games WHERE id = ?').get(gameId);
        if (!game) return sendJson(res, 404, { error: 'Maç bulunamadı.' });

        const now = Date.now();
        db.prepare(`
          INSERT INTO reflections (game_id, perceived_mistake, missed_things, mood_tag, created_at, updated_at)
          VALUES (?, ?, ?, ?, ?, ?)
          ON CONFLICT(game_id) DO UPDATE SET
            perceived_mistake = excluded.perceived_mistake,
            missed_things = excluded.missed_things,
            mood_tag = excluded.mood_tag,
            updated_at = excluded.updated_at
        `).run(
          gameId,
          (body.perceivedMistake || '').trim(),
          (body.missedThings || '').trim(),
          (body.moodTag || '').trim() || null,
          now,
          now
        );

        logActivity(db, 'reflection', `${game.opponent_username} maçı için değerlendirme notu kaydedildi.`, {
          gameId,
          moodTag: body.moodTag || null
        });

        let aiSummary = null;
        if (game.analyzed) {
          aiSummary = await generateCoaching(db, gameId, { useExternalAi: false });
        }

        const reflection = db.prepare('SELECT * FROM reflections WHERE game_id = ?').get(gameId);
        return sendJson(res, 200, { reflection, aiSummary });
      }

      if (req.method === 'GET' && pathname === '/api/openings') {
        const username = (url.searchParams.get('username') || getSetting(db, 'chess_username', '')).trim().toLowerCase();
        return sendJson(res, 200, buildOpeningReport(db, username || null));
      }

      if (req.method === 'POST' && pathname === '/api/variants') {
        const body = await readJsonBody(req);
        if (!body.openingName || !body.pgnLine) {
          return sendJson(res, 400, { error: 'Açılış adı ve hamle dizisi zorunludur.' });
        }
        const info = db
          .prepare(`
            INSERT INTO variant_notes (opening_name, eco, color, pgn_line, notes, mastered, created_at)
            VALUES (?, ?, ?, ?, ?, 0, ?)
          `)
          .run(
            String(body.openingName).trim(),
            body.eco ? String(body.eco).trim() : null,
            body.color ? String(body.color).trim() : 'white',
            String(body.pgnLine).trim(),
            body.notes ? String(body.notes).trim() : '',
            Date.now()
          );
        const created = db.prepare('SELECT * FROM variant_notes WHERE id = ?').get(info.lastInsertRowid);
        logActivity(db, 'variant', `Yeni varyant notu eklendi: ${created.opening_name}`);
        return sendJson(res, 201, { variant: created });
      }

      const variantMatch = pathname.match(/^\/api\/variants\/(\d+)$/);
      if (variantMatch && req.method === 'PATCH') {
        const id = Number(variantMatch[1]);
        const body = await readJsonBody(req);
        const existing = db.prepare('SELECT * FROM variant_notes WHERE id = ?').get(id);
        if (!existing) return sendJson(res, 404, { error: 'Varyant bulunamadı.' });
        db.prepare('UPDATE variant_notes SET mastered = ?, notes = ? WHERE id = ?').run(
          body.mastered !== undefined ? (body.mastered ? 1 : 0) : existing.mastered,
          body.notes !== undefined ? String(body.notes) : existing.notes,
          id
        );
        return sendJson(res, 200, { variant: db.prepare('SELECT * FROM variant_notes WHERE id = ?').get(id) });
      }

      if (variantMatch && req.method === 'DELETE') {
        const id = Number(variantMatch[1]);
        db.prepare('DELETE FROM variant_notes WHERE id = ?').run(id);
        return sendJson(res, 200, { ok: true });
      }

      if (req.method === 'GET' && pathname === '/api/export/csv') {
        const username = (url.searchParams.get('username') || getSetting(db, 'chess_username', '')).trim().toLowerCase();
        const csv = exportGamesCsv(db, username || null);
        res.writeHead(200, {
          'Content-Type': 'text/csv; charset=utf-8',
          'Content-Disposition': 'attachment; filename="foxcheck-log.csv"'
        });
        return res.end(csv);
      }

      if (req.method === 'GET' && pathname === '/api/export/json') {
        const username = (url.searchParams.get('username') || getSetting(db, 'chess_username', '')).trim().toLowerCase();
        const payload = {
          exportedAt: new Date().toISOString(),
          dashboard: buildDashboardStats(db, username || null),
          openings: buildOpeningReport(db, username || null)
        };
        res.writeHead(200, {
          'Content-Type': 'application/json; charset=utf-8',
          'Content-Disposition': 'attachment; filename="foxcheck-log.json"'
        });
        return res.end(JSON.stringify(payload, null, 2));
      }

      if (req.method === 'GET') {
        return serveStatic(pathname, res);
      }

      res.writeHead(404);
      res.end('Not Found');
    } catch (err) {
      sendError(res, err);
    }
  });

  return { server, db };
}

const isDirectRun = process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url);
if (isDirectRun) {
  const port = Number(process.env.PORT || 3470);
  const { server } = createFoxCheckApp();
  server.listen(port, '127.0.0.1', () => {
    console.log(`FoxCheck calisiyor: http://127.0.0.1:${port}`);
  });
}
