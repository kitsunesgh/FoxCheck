export const OPENING_CATALOG = [
  {
    id: 'italian-giuoco-piano',
    name: 'İtalyan Açılışı — Giuoco Piano / Evans Gambiti',
    eco: 'C50-C54',
    color: 'white',
    style: 'tactical',
    difficulty: 'Başlangıç - Orta',
    pgnLine: '1. e4 e5 2. Nf3 Nc6 3. Bc4 Bc5 4. c3 Nf6 5. d4',
    variants: [
      { name: 'Giuoco Pianissimo (d3)', line: '1. e4 e5 2. Nf3 Nc6 3. Bc4 Bc5 4. c3 Nf6 5. d3', idea: 'Sabırlı merkez kontrolü ve f7 baskısı.' },
      { name: 'Evans Gambiti (4. b4)', line: '1. e4 e5 2. Nf3 Nc6 3. Bc4 Bc5 4. b4 Bxb4 5. c3', idea: 'Piyon feda edip hızlı gelişim ve açık hatlar kazanmak.' }
    ],
    reason: '1. e4 oynarken hızlı gelişim, açık merkez ve taktik fırsatlar arayan oyuncular için ideal.'
  },
  {
    id: 'london-system',
    name: 'Londra Sistemi',
    eco: 'D02',
    color: 'white',
    style: 'solid',
    difficulty: 'Başlangıç - Orta',
    pgnLine: '1. d4 d5 2. Bf4 Nf6 3. e3 c5 4. c3 Nc6 5. Nd2',
    variants: [
      { name: 'Klasik Piramit (c3-e3-Bd3)', line: '1. d4 d5 2. Bf4 Nf6 3. e3 e6 4. Bd3 c5 5. c3', idea: 'Sağlam piyon yapısı, erken tuzaklara karşı yüksek direnç.' },
      { name: 'Jobava Londra (Nc3)', line: '1. d4 d5 2. Bf4 Nf6 3. Nc3 e6 4. e3', idea: 'c7 karesine Nb5 tehdidiyle daha agresif Londra.' }
    ],
    reason: 'Açılışta az hata yapmak ve neredeyse her rakip kurulumuna karşı tutarlı planla oynamak isteyenler için birebir.'
  },
  {
    id: 'vienna-gambit',
    name: 'Viyana Oyunu & Viyana Gambiti',
    eco: 'C25-C29',
    color: 'white',
    style: 'aggressive',
    difficulty: 'Orta',
    pgnLine: '1. e4 e5 2. Nc3 Nf6 3. f4 d5 4. fxe5 Nxe4 5. Nf3',
    variants: [
      { name: 'Viyana Gambiti (3. f4)', line: '1. e4 e5 2. Nc3 Nf6 3. f4 d5 4. fxe5 Nxe4 5. Qf3', idea: 'Rakibi teori dışına çıkarıp şah kanadından hızlı saldırı kurmak.' },
      { name: 'Copycat Varyantı (3. Bc4)', line: '1. e4 e5 2. Nc3 Nc6 3. Bc4 Bc5 4. Qg4', idea: 'g7 karesine ani baskı ile pratik tuzaklar üretmek.' }
    ],
    reason: '1. e4 e5 maçlarında rakibi hazırlıksız yakalayıp inisiyatifi erken almak istiyorsan çok keyifli.'
  },
  {
    id: 'scotch-game',
    name: 'İskoç Oyunu (Scotch Game)',
    eco: 'C44-C45',
    color: 'white',
    style: 'tactical',
    difficulty: 'Orta',
    pgnLine: '1. e4 e5 2. Nf3 Nc6 3. d4 exd4 4. Nxd4 Bc5',
    variants: [
      { name: 'Klasik 4...Bc5 5. Be3', line: '1. e4 e5 2. Nf3 Nc6 3. d4 exd4 4. Nxd4 Bc5 5. Be3 Qf6 6. c3', idea: 'Merkezi erken açıp dinamik taş oyunu kurmak.' },
      { name: 'İskoç Gambiti (4. Bc4)', line: '1. e4 e5 2. Nf3 Nc6 3. d4 exd4 4. Bc4', idea: 'Gelişim üstünlüğü için piyon feda eden keskin hat.' }
    ],
    reason: 'Ruy Lopez teorisini ezberlemeden açık ve net taktik pozisyonlara girmek için güçlü bir alternatif.'
  },
  {
    id: 'caro-kann-defense',
    name: 'Caro-Kann Savunması',
    eco: 'B10-B19',
    color: 'black',
    style: 'solid',
    difficulty: 'Başlangıç - Orta',
    pgnLine: '1. e4 c6 2. d4 d5 3. Nc3 dxe4 4. Nxe4 Bf5',
    variants: [
      { name: 'Klasik Varyant (4...Bf5)', line: '1. e4 c6 2. d4 d5 3. Nc3 dxe4 4. Nxe4 Bf5 5. Ng3 Bg6', idea: 'c8 filini zincirin dışına çıkarıp sağlam oyun sonuna gitmek.' },
      { name: 'İlerleme Varyantı (3. e5 Bf5)', line: '1. e4 c6 2. d4 d5 3. e5 Bf5 4. Nf3 e6', idea: 'c5 kırışıyla beyazın d4 merkezine baskı kurmak.' }
    ],
    reason: '1. e4 karşısında düşük blunder oranı ve net planlar isteyen oyuncular için en güvenilir savunma.'
  },
  {
    id: 'sicilian-kan-taimanov',
    name: 'Sicilya Savunması (Taimanov / Hızlandırılmış Dragon)',
    eco: 'B35-B49',
    color: 'black',
    style: 'tactical',
    difficulty: 'Orta - İleri',
    pgnLine: '1. e4 c5 2. Nf3 Nc6 3. d4 cxd4 4. Nxd4 g6',
    variants: [
      { name: 'Hızlandırılmış Dragon (4...g6)', line: '1. e4 c5 2. Nf3 Nc6 3. d4 cxd4 4. Nxd4 g6 5. Nc3 Bg7', idea: 'g7 filiyle uzun çaprazdan merkeze ve vezir kanadına baskı.' },
      { name: 'Taimanov (2...e6 4...Nc6)', line: '1. e4 c5 2. Nf3 e6 3. d4 cxd4 4. Nxd4 Nc6', idea: 'Esnek piyon yapısı ve karşı saldırı fırsatları.' }
    ],
    reason: 'Siyahla beraberliğe değil doğrudan kazanmaya oynamayı seviyorsan dinamik karşı oyun üretir.'
  },
  {
    id: 'kings-indian-setup',
    name: 'Şah Hint / Pirc Kurulumu',
    eco: 'E60-E99',
    color: 'black',
    style: 'aggressive',
    difficulty: 'Orta',
    pgnLine: '1. d4 Nf6 2. c4 g6 3. Nc3 Bg7 4. e4 d6 5. Nf3 O-O',
    variants: [
      { name: 'Klasik Şah Hint (e5 kırışı)', line: '1. d4 Nf6 2. c4 g6 3. Nc3 Bg7 4. e4 d6 5. Nf3 O-O 6. Be2 e5', idea: 'Merkezi kilitleyip f5-f4 ile şah kanadı atağı başlatmak.' },
      { name: 'c5 Kırışı', line: '1. d4 Nf6 2. c4 g6 3. Nc3 Bg7 4. e4 d6 5. Nf3 O-O 6. Be2 c5', idea: 'Benoni tarzı açık çapraz oyunu.' }
    ],
    reason: '1. d4 karşısında pasif savunma yapmak yerine şah kanadında karşı atak kurmak isteyenlere çok uygundur.'
  },
  {
    id: 'queens-gambit-declined',
    name: 'Vezir Gambiti Reddedildi (QGD - Tartakower / Ortodoks)',
    eco: 'D30-D69',
    color: 'black',
    style: 'solid',
    difficulty: 'Orta',
    pgnLine: '1. d4 d5 2. c4 e6 3. Nc3 Nf6 4. Bg5 Be7 5. e3 O-O',
    variants: [
      { name: 'Lasker / Ortodoks', line: '1. d4 d5 2. c4 e6 3. Nc3 Nf6 4. Bg5 Be7 5. e3 O-O 6. Nf3 h6', idea: 'Sağlam merkez tutuşu ve ...c5 / ...e5 özgürleştirme kırışları.' }
    ],
    reason: '1. d4 oyunlarında açılış felaketi yaşamadan klasik stratejik satranç öğrenmek için temel taş.'
  }
];

export function buildOpeningReport(db, username = null) {
  const whereClause = username ? 'WHERE username = ?' : '';
  const params = username ? [username.toLowerCase()] : [];
  const games = db.prepare(`SELECT * FROM games ${whereClause}`).all(...params);

  const byOpening = new Map();
  let whiteE4 = 0;
  let whiteD4 = 0;
  let totalAnalyzed = 0;
  let openingAccSum = 0;
  let openingAccCount = 0;
  let totalBlunders = 0;

  for (const g of games) {
    const name = g.opening_name || 'Bilinmeyen Açılış';
    const key = `${g.player_color}::${name}`;
    if (!byOpening.has(key)) {
      byOpening.set(key, {
        openingName: name,
        eco: g.eco || '',
        color: g.player_color,
        games: 0,
        wins: 0,
        draws: 0,
        losses: 0,
        accSum: 0,
        accCount: 0,
        acplSum: 0,
        acplCount: 0
      });
    }
    const bucket = byOpening.get(key);
    bucket.games += 1;
    if (g.result === 'win') bucket.wins += 1;
    else if (g.result === 'draw') bucket.draws += 1;
    else bucket.losses += 1;

    if (g.analyzed && g.player_accuracy !== null) {
      totalAnalyzed += 1;
      bucket.accSum += g.player_accuracy;
      bucket.accCount += 1;
      if (g.player_acpl !== null) {
        bucket.acplSum += g.player_acpl;
        bucket.acplCount += 1;
      }
      if (g.opening_elo !== null) {
        openingAccSum += g.opening_elo;
        openingAccCount += 1;
      }
      if (g.counts_json) {
        const c = JSON.parse(g.counts_json);
        totalBlunders += c.blunder || 0;
      }
    }

    if (g.player_color === 'white' && g.eco) {
      if (g.eco.startsWith('B') || g.eco.startsWith('C')) whiteE4 += 1;
      else if (g.eco.startsWith('D') || g.eco.startsWith('E') || g.eco.startsWith('A')) whiteD4 += 1;
    }
  }

  const openingStats = [...byOpening.values()]
    .map((o) => ({
      openingName: o.openingName,
      eco: o.eco,
      color: o.color,
      games: o.games,
      wins: o.wins,
      draws: o.draws,
      losses: o.losses,
      winRate: Number(((o.wins / o.games) * 100).toFixed(1)),
      avgAccuracy: o.accCount ? Number((o.accSum / o.accCount).toFixed(1)) : null,
      avgAcpl: o.acplCount ? Number((o.acplSum / o.acplCount).toFixed(1)) : null
    }))
    .sort((a, b) => b.games - a.games);

  const avgBlundersPerGame = totalAnalyzed ? totalBlunders / totalAnalyzed : 0;
  const preferredStyle = avgBlundersPerGame > 1.6 ? 'solid' : whiteE4 >= whiteD4 ? 'tactical' : 'solid';
  const playedNamesLower = new Set(openingStats.map((o) => o.openingName.toLowerCase()));

  const bestOpenings = openingStats
    .filter((o) => o.games >= 2 && o.winRate >= 55)
    .sort((a, b) => b.winRate - a.winRate)
    .slice(0, 5);

  const leakyOpenings = openingStats
    .filter((o) => o.games >= 2 && o.winRate <= 45)
    .sort((a, b) => a.winRate - b.winRate)
    .slice(0, 5);

  const recommendations = OPENING_CATALOG.filter((item) => {
    const alreadyMastered = [...playedNamesLower].some((p) => p.includes(item.name.split(' ')[0].toLowerCase()));
    return !alreadyMastered || item.style === preferredStyle;
  })
    .sort((a, b) => (a.style === preferredStyle ? -1 : 1) - (b.style === preferredStyle ? -1 : 1))
    .slice(0, 5);

  const savedVariants = db.prepare('SELECT * FROM variant_notes ORDER BY created_at DESC').all();

  return {
    summary: {
      totalGames: games.length,
      uniqueOpenings: openingStats.length,
      preferredWhiteMove: whiteE4 >= whiteD4 ? '1. e4' : '1. d4 / 1. c4',
      detectedStyle: preferredStyle === 'solid' ? 'Sağlam & Konumsal' : 'Taktik & Açık Oyun',
      avgOpeningElo: openingAccCount ? Math.round(openingAccSum / openingAccCount) : null
    },
    openings: openingStats,
    bestOpenings,
    leakyOpenings,
    recommendations,
    savedVariants
  };
}
