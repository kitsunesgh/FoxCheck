import { logActivity } from './db.js';

const USER_AGENT = 'FoxCheck/0.1 (local chess tracker; https://github.com/kitsunesgh/FoxCheck)';

async function fetchJson(url) {
  const res = await fetch(url, {
    headers: {
      'User-Agent': USER_AGENT,
      'Accept': 'application/json'
    }
  });
  if (res.status === 404) {
    const err = new Error(`Chess.com hesabı veya kaynak bulunamadı: ${url}`);
    err.status = 404;
    throw err;
  }
  if (res.status === 429) {
    const err = new Error('Chess.com API hız sınırına (rate limit) ulaşıldı, biraz sonra tekrar dene.');
    err.status = 429;
    throw err;
  }
  if (!res.ok) {
    const err = new Error(`Chess.com API hatası (${res.status}): ${res.statusText}`);
    err.status = res.status;
    throw err;
  }
  return res.json();
}

export function parsePgnHeaders(pgn) {
  const headers = {};
  if (!pgn) return headers;
  const regex = /^\[(\w+)\s+"(.*)"\]$/gm;
  let match;
  while ((match = regex.exec(pgn)) !== null) {
    headers[match[1]] = match[2];
  }
  return headers;
}

export function extractOpeningName(headers) {
  if (headers.ECOUrl) {
    const slug = headers.ECOUrl.split('/').pop() || '';
    if (slug) {
      return slug.replace(/-/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase());
    }
  }
  if (headers.Opening) return headers.Opening;
  if (headers.ECO) return `ECO ${headers.ECO}`;
  return 'Bilinmeyen Açılış';
}

export function normalizeResult(playerColor, whiteResult, blackResult) {
  const own = playerColor === 'white' ? whiteResult : blackResult;
  if (own === 'win') return 'win';
  const draws = new Set(['agreed', 'repetition', 'stalemate', 'insufficient', '50move', 'timevsinsufficient']);
  if (draws.has(own)) return 'draw';
  return 'loss';
}

export function countMovesFromPgn(pgn) {
  if (!pgn) return 0;
  const body = pgn.replace(/^\[.*\]$/gm, '').replace(/\{[^}]*\}/g, '').trim();
  const matches = body.match(/\b\d+\./g);
  return matches ? matches.length : 0;
}

export async function fetchPlayerProfile(username) {
  const clean = username.trim().toLowerCase();
  const [profile, stats] = await Promise.all([
    fetchJson(`https://api.chess.com/pub/player/${encodeURIComponent(clean)}`),
    fetchJson(`https://api.chess.com/pub/player/${encodeURIComponent(clean)}/stats`).catch(() => ({}))
  ]);
  return { clean, profile, stats };
}

export async function syncChessComGames(db, username, { monthsBack = 2, maxGames = 60 } = {}) {
  const clean = username.trim().toLowerCase();
  const { profile, stats } = await fetchPlayerProfile(clean);

  db.prepare(`
    INSERT INTO players (username, avatar, title, country, stats_json, last_synced_at)
    VALUES (?, ?, ?, ?, ?, ?)
    ON CONFLICT(username) DO UPDATE SET
      avatar = excluded.avatar,
      title = excluded.title,
      country = excluded.country,
      stats_json = excluded.stats_json,
      last_synced_at = excluded.last_synced_at
  `).run(
    clean,
    profile.avatar || null,
    profile.title || null,
    profile.country ? profile.country.split('/').pop() : null,
    JSON.stringify(stats),
    Date.now()
  );

  const archivesData = await fetchJson(`https://api.chess.com/pub/player/${encodeURIComponent(clean)}/games/archives`);
  const archives = Array.isArray(archivesData.archives) ? archivesData.archives : [];
  const selectedArchives = archives.slice(-Math.max(1, monthsBack)).reverse();

  const insertStmt = db.prepare(`
    INSERT INTO games (
      id, username, url, pgn, white_username, black_username,
      white_rating, black_rating, player_color, player_rating,
      opponent_rating, opponent_username, result, termination,
      time_class, time_control, end_time, eco, eco_url, opening_name,
      move_count, chesscom_accuracy
    ) VALUES (
      ?, ?, ?, ?, ?, ?,
      ?, ?, ?, ?,
      ?, ?, ?, ?,
      ?, ?, ?, ?, ?, ?,
      ?, ?
    )
    ON CONFLICT(id) DO UPDATE SET
      chesscom_accuracy = COALESCE(games.chesscom_accuracy, excluded.chesscom_accuracy),
      opening_name = CASE WHEN games.opening_name = 'Bilinmeyen Açılış' THEN excluded.opening_name ELSE games.opening_name END
  `);

  let totalFetched = 0;
  let newlyInserted = 0;

  for (const archiveUrl of selectedArchives) {
    if (totalFetched >= maxGames) break;
    const data = await fetchJson(archiveUrl);
    const games = Array.isArray(data.games) ? [...data.games].reverse() : [];

    for (const g of games) {
      if (totalFetched >= maxGames) break;
      if (!g.pgn || g.rules !== 'chess') continue;

      const whiteUser = (g.white?.username || '').toLowerCase();
      const blackUser = (g.black?.username || '').toLowerCase();
      const playerColor = whiteUser === clean ? 'white' : 'black';
      const playerObj = playerColor === 'white' ? g.white : g.black;
      const oppObj = playerColor === 'white' ? g.black : g.white;

      const headers = parsePgnHeaders(g.pgn);
      const openingName = extractOpeningName(headers);
      const result = normalizeResult(playerColor, g.white?.result, g.black?.result);
      const gameId = g.uuid || g.url;
      const chesscomAcc = g.accuracies ? Number(g.accuracies[playerColor]) || null : null;

      const existing = db.prepare('SELECT 1 FROM games WHERE id = ?').get(gameId);
      insertStmt.run(
        gameId,
        clean,
        g.url || null,
        g.pgn,
        g.white?.username || '',
        g.black?.username || '',
        g.white?.rating || null,
        g.black?.rating || null,
        playerColor,
        playerObj?.rating || null,
        oppObj?.rating || null,
        oppObj?.username || '',
        result,
        headers.Termination || playerObj?.result || '',
        g.time_class || 'unknown',
        g.time_control || '',
        g.end_time || 0,
        headers.ECO || null,
        headers.ECOUrl || null,
        openingName,
        countMovesFromPgn(g.pgn),
        chesscomAcc
      );

      totalFetched += 1;
      if (!existing) newlyInserted += 1;
    }
  }

  logActivity(db, 'sync', `${clean} hesabından ${totalFetched} maç tarandı (${newlyInserted} yeni maç eklendi).`, {
    username: clean,
    totalFetched,
    newlyInserted
  });

  return {
    username: clean,
    profile,
    stats,
    totalFetched,
    newlyInserted
  };
}
