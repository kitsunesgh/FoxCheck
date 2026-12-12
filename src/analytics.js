export function buildDashboardStats(db, username = null) {
  const whereClause = username ? 'WHERE username = ?' : '';
  const params = username ? [username.toLowerCase()] : [];

  const games = db
    .prepare(`SELECT g.*, r.mood_tag, r.perceived_mistake, r.missed_things
              FROM games g
              LEFT JOIN reflections r ON r.game_id = g.id
              ${whereClause ? 'WHERE g.username = ?' : ''}
              ORDER BY g.end_time DESC`)
    .all(...params);

  const totalGames = games.length;
  let wins = 0;
  let draws = 0;
  let losses = 0;

  const analyzedGames = [];
  const hourly = Array.from({ length: 24 }, (_, hour) => ({
    hour,
    games: 0,
    wins: 0,
    blunders: 0,
    accSum: 0,
    accCount: 0
  }));

  const dailyMap = new Map();
  const moodMap = new Map();
  const totalsCounts = {
    brilliant: 0,
    great: 0,
    best: 0,
    excellent: 0,
    good: 0,
    inaccuracy: 0,
    mistake: 0,
    blunder: 0
  };

  for (const g of games) {
    if (g.result === 'win') wins += 1;
    else if (g.result === 'draw') draws += 1;
    else losses += 1;

    const dt = new Date((g.end_time || 0) * 1000);
    const hour = dt.getHours();
    const dayKey = dt.toISOString().slice(0, 10);

    hourly[hour].games += 1;
    if (g.result === 'win') hourly[hour].wins += 1;

    if (!dailyMap.has(dayKey)) {
      dailyMap.set(dayKey, { date: dayKey, games: 0, wins: 0, losses: 0, draws: 0 });
    }
    const dayBucket = dailyMap.get(dayKey);
    dayBucket.games += 1;
    if (g.result === 'win') dayBucket.wins += 1;
    else if (g.result === 'draw') dayBucket.draws += 1;
    else dayBucket.losses += 1;

    if (g.mood_tag) {
      if (!moodMap.has(g.mood_tag)) {
        moodMap.set(g.mood_tag, { mood: g.mood_tag, games: 0, wins: 0, accSum: 0, accCount: 0 });
      }
      const mb = moodMap.get(g.mood_tag);
      mb.games += 1;
      if (g.result === 'win') mb.wins += 1;
      if (g.analyzed && g.player_accuracy !== null) {
        mb.accSum += g.player_accuracy;
        mb.accCount += 1;
      }
    }

    if (g.analyzed) {
      analyzedGames.push(g);
      if (g.player_accuracy !== null) {
        hourly[hour].accSum += g.player_accuracy;
        hourly[hour].accCount += 1;
      }
      if (g.counts_json) {
        const c = JSON.parse(g.counts_json);
        hourly[hour].blunders += c.blunder || 0;
        for (const k of Object.keys(totalsCounts)) {
          totalsCounts[k] += c[k] || 0;
        }
      }
    }
  }

  const avg = (arr) => (arr.length ? arr.reduce((a, b) => a + b, 0) / arr.length : null);
  const avgAccuracy = avg(analyzedGames.map((g) => g.player_accuracy).filter((v) => v !== null));
  const avgAcpl = avg(analyzedGames.map((g) => g.player_acpl).filter((v) => v !== null));
  const avgEstimatedElo = avg(analyzedGames.map((g) => g.estimated_elo).filter((v) => v !== null));
  const avgOpeningElo = avg(analyzedGames.map((g) => g.opening_elo).filter((v) => v !== null));
  const avgMiddlegameElo = avg(analyzedGames.map((g) => g.middlegame_elo).filter((v) => v !== null));
  const avgEndgameElo = avg(analyzedGames.map((g) => g.endgame_elo).filter((v) => v !== null));

  const eloTimeline = [...analyzedGames]
    .reverse()
    .map((g) => ({
      gameId: g.id,
      date: new Date((g.end_time || 0) * 1000).toISOString().slice(0, 10),
      chesscomRating: g.player_rating,
      estimatedElo: g.estimated_elo,
      accuracy: g.player_accuracy,
      opponent: g.opponent_username,
      result: g.result
    }));

  const hourlyFormatted = hourly.map((h) => ({
    hour: h.hour,
    label: `${String(h.hour).padStart(2, '0')}:00`,
    games: h.games,
    winRate: h.games ? Number(((h.wins / h.games) * 100).toFixed(1)) : null,
    avgAccuracy: h.accCount ? Number((h.accSum / h.accCount).toFixed(1)) : null,
    blundersPerGame: h.accCount ? Number((h.blunders / h.accCount).toFixed(2)) : null
  }));

  const activeHours = hourlyFormatted.filter((h) => h.games >= 2);
  const bestHour = activeHours.length
    ? [...activeHours].sort((a, b) => (b.winRate || 0) - (a.winRate || 0))[0]
    : null;
  const worstHour = activeHours.length
    ? [...activeHours].sort((a, b) => (a.winRate || 0) - (b.winRate || 0))[0]
    : null;

  const recentLogs = db
    .prepare('SELECT * FROM activity_logs ORDER BY created_at DESC LIMIT 40')
    .all()
    .map((l) => ({
      ...l,
      meta: l.meta_json ? JSON.parse(l.meta_json) : null
    }));

  const reflectionCount = db.prepare('SELECT COUNT(*) as cnt FROM reflections').get().cnt;

  return {
    overview: {
      totalGames,
      analyzedCount: analyzedGames.length,
      reflectionCount,
      wins,
      draws,
      losses,
      winRate: totalGames ? Number(((wins / totalGames) * 100).toFixed(1)) : 0,
      avgAccuracy: avgAccuracy !== null ? Number(avgAccuracy.toFixed(1)) : null,
      avgAcpl: avgAcpl !== null ? Number(avgAcpl.toFixed(1)) : null,
      estimatedElo: avgEstimatedElo !== null ? Math.round(avgEstimatedElo) : null,
      latestChessComRating: games[0]?.player_rating || null,
      phaseElo: {
        opening: avgOpeningElo !== null ? Math.round(avgOpeningElo) : null,
        middlegame: avgMiddlegameElo !== null ? Math.round(avgMiddlegameElo) : null,
        endgame: avgEndgameElo !== null ? Math.round(avgEndgameElo) : null
      }
    },
    counts: totalsCounts,
    eloTimeline,
    hourly: hourlyFormatted,
    insights: {
      bestHour,
      worstHour
    },
    dailyActivity: [...dailyMap.values()].sort((a, b) => a.date.localeCompare(b.date)),
    moodStats: [...moodMap.values()].map((m) => ({
      mood: m.mood,
      games: m.games,
      winRate: Number(((m.wins / m.games) * 100).toFixed(1)),
      avgAccuracy: m.accCount ? Number((m.accSum / m.accCount).toFixed(1)) : null
    })),
    recentLogs
  };
}

export function exportGamesCsv(db, username = null) {
  const whereClause = username ? 'WHERE g.username = ?' : '';
  const params = username ? [username.toLowerCase()] : [];
  const rows = db
    .prepare(`SELECT g.*, r.mood_tag, r.perceived_mistake, r.missed_things
              FROM games g
              LEFT JOIN reflections r ON r.game_id = g.id
              ${whereClause}
              ORDER BY g.end_time DESC`)
    .all(...params);

  const header = [
    'id',
    'date',
    'color',
    'result',
    'time_class',
    'player_rating',
    'opponent',
    'opponent_rating',
    'eco',
    'opening',
    'analyzed',
    'accuracy',
    'acpl',
    'estimated_elo',
    'mood_tag',
    'perceived_mistake',
    'missed_things'
  ];

  const escapeCsv = (val) => {
    const str = val === null || val === undefined ? '' : String(val);
    if (/[",\n\r]/.test(str)) return `"${str.replace(/"/g, '""')}"`;
    return str;
  };

  const lines = [header.join(',')];
  for (const r of rows) {
    lines.push(
      [
        r.id,
        new Date((r.end_time || 0) * 1000).toISOString(),
        r.player_color,
        r.result,
        r.time_class,
        r.player_rating,
        r.opponent_username,
        r.opponent_rating,
        r.eco,
        r.opening_name,
        r.analyzed,
        r.player_accuracy,
        r.player_acpl,
        r.estimated_elo,
        r.mood_tag,
        r.perceived_mistake,
        r.missed_things
      ]
        .map(escapeCsv)
        .join(',')
    );
  }
  return lines.join('\n');
}
