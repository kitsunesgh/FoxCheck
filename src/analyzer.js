import { createRequire } from 'node:module';
import { spawn } from 'node:child_process';
import readline from 'node:readline';
import { Chess } from 'chess.js';
import { logActivity } from './db.js';

const require = createRequire(import.meta.url);
const stockfishPkg = require('stockfish');

const PIECE_VALUES = { p: 1, n: 3, b: 3, r: 5, q: 9, k: 0 };

export function cpToWinProb(cp) {
  const clamped = Math.max(-1500, Math.min(1500, cp));
  return 50 + 50 * (2 / (1 + Math.exp(-0.00368208 * clamped)) - 1);
}

export function scoreToCp(score) {
  if (!score) return 0;
  if (score.type === 'mate') {
    const sign = score.value >= 0 ? 1 : -1;
    return sign * (10000 - Math.min(99, Math.abs(score.value)) * 50);
  }
  return score.value;
}

export function moveAccuracyFromWinLoss(winLoss) {
  const loss = Math.max(0, winLoss);
  const acc = 103.1668 * Math.exp(-0.04354 * loss) - 3.1669;
  return Math.max(0, Math.min(100, acc));
}

export function nonPawnMaterial(fen) {
  const boardPart = fen.split(' ')[0];
  let total = 0;
  for (const ch of boardPart) {
    const lower = ch.toLowerCase();
    if (lower === 'n' || lower === 'b') total += 3;
    else if (lower === 'r') total += 5;
    else if (lower === 'q') total += 9;
  }
  return total;
}

export function detectPhase(ply, fen) {
  const mat = nonPawnMaterial(fen);
  if (ply <= 20 && mat >= 44) return 'opening';
  if (mat <= 22) return 'endgame';
  return 'middlegame';
}

export function materialBalance(fen, color) {
  const boardPart = fen.split(' ')[0];
  let white = 0;
  let black = 0;
  for (const ch of boardPart) {
    const lower = ch.toLowerCase();
    const val = PIECE_VALUES[lower];
    if (!val) continue;
    if (ch === ch.toUpperCase()) white += val;
    else black += val;
  }
  return color === 'w' ? white - black : black - white;
}

export function classifyMove({
  ply,
  playedLan,
  bestMove,
  winProbBefore,
  winLoss,
  secondBestGapWin,
  materialBefore,
  materialAfter,
  isCapture,
  piece
}) {
  const isEngineTop = playedLan === bestMove;
  const sacrificedMaterial =
    piece !== 'p' &&
    ((materialAfter < materialBefore - 1) || (!isCapture && materialAfter <= materialBefore));

  if (
    ply >= 8 &&
    isEngineTop &&
    sacrificedMaterial &&
    winProbBefore >= 35 &&
    winProbBefore <= 85 &&
    secondBestGapWin >= 5
  ) {
    return 'brilliant';
  }

  if (
    ply >= 6 &&
    isEngineTop &&
    winProbBefore >= 25 &&
    winProbBefore <= 88 &&
    secondBestGapWin >= 12
  ) {
    return 'great';
  }

  if (isEngineTop || winLoss <= 1.5) return 'best';
  if (winLoss <= 4) return 'excellent';
  if (winLoss <= 8) return 'good';
  if (winLoss <= 15) return 'inaccuracy';
  if (winLoss <= 28) return 'mistake';
  return 'blunder';
}

export function estimateEloFromStats(acpl, accuracy, opponentRating = null) {
  const safeAcpl = Math.max(8, Math.min(250, acpl || 50));
  const rawEngineElo = Math.round(2800 - 760 * Math.log(safeAcpl / 8));
  const clampedEngine = Math.max(350, Math.min(2850, rawEngineElo));

  if (opponentRating && Number.isFinite(opponentRating)) {
    const perfAdj = opponentRating + (accuracy - 72) * 14;
    return Math.round(Math.max(300, Math.min(2900, clampedEngine * 0.65 + perfAdj * 0.35)));
  }
  return clampedEngine;
}

export class StockfishAnalyzer {
  constructor() {
    this.engine = null;
    this.queue = Promise.resolve();
    this.activeListener = null;
  }

  async init() {
    if (this.engine) return;
    const enginePath = stockfishPkg.findEngine('lite-single');
    const child = spawn(process.execPath, [enginePath], { stdio: ['pipe', 'pipe', 'pipe'] });
    const rl = readline.createInterface({ input: child.stdout });
    rl.on('line', (line) => {
      if (this.activeListener) this.activeListener(line);
    });
    child.on('exit', () => {
      this.engine = null;
    });

    this.engine = {
      processCommand: (cmd) => {
        if (child.stdin.writable) {
          child.stdin.write(`${cmd}\n`);
        }
      },
      terminate: () => {
        rl.close();
        child.kill();
      }
    };

    await this._sendAndWait('uci', (line) => line === 'uciok');
    this.engine.processCommand('setoption name MultiPV value 2');
    await this._sendAndWait('isready', (line) => line === 'readyok');
  }

  _sendAndWait(command, predicate, onLine = null) {
    return new Promise((resolve, reject) => {
      const timeout = setTimeout(() => {
        this.activeListener = null;
        reject(new Error(`Stockfish zaman aşımı: ${command}`));
      }, 25000);

      this.activeListener = (line) => {
        if (onLine) onLine(line);
        if (predicate(line)) {
          clearTimeout(timeout);
          this.activeListener = null;
          resolve(line);
        }
      };

      this.engine.processCommand(command);
    });
  }

  evaluateFen(fen, depth = 11) {
    const job = this.queue.then(async () => {
      await this.init();
      const pvMap = new Map();
      let bestMove = null;

      this.engine.processCommand(`position fen ${fen}`);

      await this._sendAndWait(
        `go depth ${depth}`,
        (line) => line.startsWith('bestmove'),
        (line) => {
          if (line.startsWith('info ') && line.includes(' score ')) {
            const mpvMatch = line.match(/\bmultipv\s+(\d+)/);
            const mpv = mpvMatch ? Number(mpvMatch[1]) : 1;
            const mateMatch = line.match(/\bscore mate\s+(-?\d+)/);
            const cpMatch = line.match(/\bscore cp\s+(-?\d+)/);
            const pvMatch = line.match(/\bpv\s+([a-h][1-8][a-h][1-8][qrbn]?)/);

            const score = mateMatch
              ? { type: 'mate', value: Number(mateMatch[1]) }
              : cpMatch
              ? { type: 'cp', value: Number(cpMatch[1]) }
              : null;

            if (score) {
              pvMap.set(mpv, {
                score,
                cp: scoreToCp(score),
                move: pvMatch ? pvMatch[1] : null
              });
            }
          } else if (line.startsWith('bestmove')) {
            const m = line.match(/^bestmove\s+(\S+)/);
            bestMove = m && m[1] !== '(none)' ? m[1] : null;
          }
        }
      );

      const pv1 = pvMap.get(1) || { score: { type: 'cp', value: 0 }, cp: 0, move: bestMove };
      const pv2 = pvMap.get(2) || null;
      return {
        bestMove: bestMove || pv1.move,
        pv1,
        pv2
      };
    });

    this.queue = job.catch(() => {});
    return job;
  }

  terminate() {
    if (this.engine) {
      try {
        this.engine.terminate();
      } catch {
        // ignore
      }
      this.engine = null;
    }
  }
}

let sharedAnalyzer = null;
export function getSharedAnalyzer() {
  if (!sharedAnalyzer) {
    sharedAnalyzer = new StockfishAnalyzer();
  }
  return sharedAnalyzer;
}

function evalPositionWhiteCp(fen, sideToMove, evalResult) {
  // Stockfish returns cp from side-to-move perspective
  const stmCp = evalResult.pv1.cp;
  return sideToMove === 'w' ? stmCp : -stmCp;
}

export function uciToSan(fen, uci) {
  if (!uci || uci.length < 4) return uci || null;
  try {
    const temp = new Chess(fen);
    const res = temp.move({
      from: uci.slice(0, 2),
      to: uci.slice(2, 4),
      promotion: uci.length > 4 ? uci[4] : undefined
    });
    return res ? res.san : uci;
  } catch {
    return uci;
  }
}

export async function analyzeGame(db, gameId, { depth = 10, force = false } = {}) {
  const game = db.prepare('SELECT * FROM games WHERE id = ?').get(gameId);
  if (!game) {
    const err = new Error('Maç bulunamadı.');
    err.status = 404;
    throw err;
  }

  if (game.analyzed && !force && game.moves_json) {
    return formatStoredAnalysis(game);
  }

  const chess = new Chess();
  chess.loadPgn(game.pgn);
  const history = chess.history({ verbose: true });

  if (history.length === 0) {
    const err = new Error('Bu maçta analiz edilecek hamle bulunamadı.');
    err.status = 400;
    throw err;
  }

  const analyzer = getSharedAnalyzer();
  const positions = [history[0].before, ...history.map((m) => m.after)];
  const posEvals = [];

  for (let i = 0; i < positions.length; i++) {
    const fen = positions[i];
    const board = new Chess(fen);
    const stm = board.turn();

    if (board.isCheckmate()) {
      const stmCp = -10000;
      const whiteCp = stm === 'w' ? stmCp : -stmCp;
      posEvals.push({
        bestMove: null,
        whiteCp,
        stmCp,
        pv2WhiteCp: null,
        mate: 0
      });
      continue;
    }
    if (board.isDraw()) {
      posEvals.push({
        bestMove: null,
        whiteCp: 0,
        stmCp: 0,
        pv2WhiteCp: null,
        mate: null
      });
      continue;
    }

    const res = await analyzer.evaluateFen(fen, depth);
    const whiteCp = evalPositionWhiteCp(fen, stm, res);
    const pv2WhiteCp = res.pv2 ? (stm === 'w' ? res.pv2.cp : -res.pv2.cp) : null;
    const mate = res.pv1.score?.type === 'mate' ? res.pv1.score.value : null;

    posEvals.push({
      bestMove: res.bestMove,
      whiteCp,
      stmCp: res.pv1.cp,
      pv2WhiteCp,
      mate
    });
  }

  const playerChar = game.player_color === 'white' ? 'w' : 'b';
  const counts = {
    brilliant: 0,
    great: 0,
    best: 0,
    excellent: 0,
    good: 0,
    inaccuracy: 0,
    mistake: 0,
    blunder: 0
  };

  const phaseBuckets = {
    opening: { losses: [], accs: [] },
    middlegame: { losses: [], accs: [] },
    endgame: { losses: [], accs: [] }
  };

  const playerLosses = [];
  const playerAccs = [];
  const analyzedMoves = [];

  for (let i = 0; i < history.length; i++) {
    const move = history[i];
    const evalBefore = posEvals[i];
    const evalAfter = posEvals[i + 1];

    const moverIsWhite = move.color === 'w';
    const moverCpBefore = moverIsWhite ? evalBefore.whiteCp : -evalBefore.whiteCp;
    const moverCpAfter = moverIsWhite ? evalAfter.whiteCp : -evalAfter.whiteCp;

    const winProbBefore = cpToWinProb(moverCpBefore);
    const winProbAfter = cpToWinProb(moverCpAfter);
    const winLoss = Math.max(0, winProbBefore - winProbAfter);
    const cpLoss = Math.max(0, Math.min(1000, moverCpBefore - moverCpAfter));

    let secondBestGapWin = 0;
    if (evalBefore.pv2WhiteCp !== null) {
      const pv2MoverCp = moverIsWhite ? evalBefore.pv2WhiteCp : -evalBefore.pv2WhiteCp;
      secondBestGapWin = Math.max(0, winProbBefore - cpToWinProb(pv2MoverCp));
    }

    const phase = detectPhase(i + 1, move.before);
    const classification = classifyMove({
      ply: i + 1,
      playedLan: move.lan,
      bestMove: evalBefore.bestMove,
      winProbBefore,
      winLoss,
      secondBestGapWin,
      materialBefore: materialBalance(move.before, move.color),
      materialAfter: materialBalance(move.after, move.color),
      isCapture: Boolean(move.captured),
      piece: move.piece
    });

    const acc = moveAccuracyFromWinLoss(winLoss);
    const isPlayerMove = move.color === playerChar;

    if (isPlayerMove) {
      counts[classification] = (counts[classification] || 0) + 1;
      playerLosses.push(cpLoss);
      playerAccs.push(acc);
      phaseBuckets[phase].losses.push(cpLoss);
      phaseBuckets[phase].accs.push(acc);
    }

    analyzedMoves.push({
      ply: i + 1,
      moveNumber: Math.floor(i / 2) + 1,
      color: move.color === 'w' ? 'white' : 'black',
      isPlayerMove,
      san: move.san,
      lan: move.lan,
      beforeFen: move.before,
      afterFen: move.after,
      bestMove: evalBefore.bestMove,
      bestMoveSan: uciToSan(move.before, evalBefore.bestMove),
      whiteCpBefore: evalBefore.whiteCp,
      whiteCpAfter: evalAfter.whiteCp,
      mateAfter: evalAfter.mate,
      cpLoss: Math.round(cpLoss),
      winLoss: Number(winLoss.toFixed(1)),
      accuracy: Number(acc.toFixed(1)),
      classification,
      phase
    });
  }

  const avg = (arr, fallback = 0) => (arr.length ? arr.reduce((a, b) => a + b, 0) / arr.length : fallback);
  const playerAccuracy = Number(avg(playerAccs, 75).toFixed(1));
  const playerAcpl = Number(avg(playerLosses, 35).toFixed(1));
  const estimatedElo = estimateEloFromStats(playerAcpl, playerAccuracy, game.opponent_rating);

  const phaseElo = (bucket) => {
    if (!bucket.losses.length) return null;
    return estimateEloFromStats(avg(bucket.losses), avg(bucket.accs), game.opponent_rating);
  };

  const openingElo = phaseElo(phaseBuckets.opening);
  const middlegameElo = phaseElo(phaseBuckets.middlegame);
  const endgameElo = phaseElo(phaseBuckets.endgame);
  const now = Date.now();

  db.prepare(`
    UPDATE games SET
      analyzed = 1,
      player_accuracy = ?,
      player_acpl = ?,
      estimated_elo = ?,
      opening_elo = ?,
      middlegame_elo = ?,
      endgame_elo = ?,
      counts_json = ?,
      moves_json = ?,
      analyzed_at = ?
    WHERE id = ?
  `).run(
    playerAccuracy,
    playerAcpl,
    estimatedElo,
    openingElo,
    middlegameElo,
    endgameElo,
    JSON.stringify(counts),
    JSON.stringify(analyzedMoves),
    now,
    gameId
  );

  logActivity(
    db,
    'analyze',
    `${game.opponent_username} maçı analiz edildi (Doğruluk: %${playerAccuracy}, Tahmini Elo: ${estimatedElo}).`,
    { gameId, playerAccuracy, playerAcpl, estimatedElo }
  );

  const updated = db.prepare('SELECT * FROM games WHERE id = ?').get(gameId);
  return formatStoredAnalysis(updated);
}

export async function evaluateSinglePosition(fen, depth = 10) {
  const board = new Chess(fen);
  const stm = board.turn();

  if (board.isCheckmate()) {
    const whiteCp = stm === 'w' ? -10000 : 10000;
    return {
      sideToMove: stm === 'w' ? 'white' : 'black',
      whiteCp,
      pv2WhiteCp: null,
      mate: 0,
      bestMove: null,
      bestMoveSan: null
    };
  }

  if (board.isDraw()) {
    return {
      sideToMove: stm === 'w' ? 'white' : 'black',
      whiteCp: 0,
      pv2WhiteCp: null,
      mate: null,
      bestMove: null,
      bestMoveSan: null
    };
  }

  const analyzer = getSharedAnalyzer();
  const res = await analyzer.evaluateFen(fen, depth);
  const whiteCp = evalPositionWhiteCp(fen, stm, res);
  const pv2WhiteCp = res.pv2 ? (stm === 'w' ? res.pv2.cp : -res.pv2.cp) : null;
  const mate = res.pv1.score?.type === 'mate' ? res.pv1.score.value : null;

  return {
    sideToMove: stm === 'w' ? 'white' : 'black',
    whiteCp,
    pv2WhiteCp,
    mate,
    bestMove: res.bestMove,
    bestMoveSan: uciToSan(fen, res.bestMove)
  };
}

export async function evaluateBranchMove({
  beforeFen,
  afterFen,
  lan,
  san,
  ply = 1,
  piece = 'p',
  isCapture = false,
  prevEval = null,
  depth = 10
}) {
  const beforeBoard = new Chess(beforeFen);
  const moverChar = beforeBoard.turn();
  const moverIsWhite = moverChar === 'w';

  const evalBefore = prevEval && prevEval.whiteCp !== undefined
    ? prevEval
    : await evaluateSinglePosition(beforeFen, depth);

  const evalAfter = await evaluateSinglePosition(afterFen, depth);

  const moverCpBefore = moverIsWhite ? evalBefore.whiteCp : -evalBefore.whiteCp;
  const moverCpAfter = moverIsWhite ? evalAfter.whiteCp : -evalAfter.whiteCp;

  const winProbBefore = cpToWinProb(moverCpBefore);
  const winProbAfter = cpToWinProb(moverCpAfter);
  const winLoss = Math.max(0, winProbBefore - winProbAfter);
  const cpLoss = Math.max(0, Math.min(1000, moverCpBefore - moverCpAfter));

  let secondBestGapWin = 0;
  if (evalBefore.pv2WhiteCp !== null && evalBefore.pv2WhiteCp !== undefined) {
    const pv2MoverCp = moverIsWhite ? evalBefore.pv2WhiteCp : -evalBefore.pv2WhiteCp;
    secondBestGapWin = Math.max(0, winProbBefore - cpToWinProb(pv2MoverCp));
  }

  const classification = classifyMove({
    ply,
    playedLan: lan,
    bestMove: evalBefore.bestMove,
    winProbBefore,
    winLoss,
    secondBestGapWin,
    materialBefore: materialBalance(beforeFen, moverChar),
    materialAfter: materialBalance(afterFen, moverChar),
    isCapture,
    piece
  });

  return {
    classification,
    cpLoss: Math.round(cpLoss),
    winLoss: Number(winLoss.toFixed(1)),
    bestMove: evalBefore.bestMove,
    bestMoveSan: evalBefore.bestMoveSan || uciToSan(beforeFen, evalBefore.bestMove),
    whiteCpBefore: evalBefore.whiteCp,
    whiteCpAfter: evalAfter.whiteCp,
    mateAfter: evalAfter.mate,
    replyBestMove: evalAfter.bestMove,
    replyBestMoveSan: evalAfter.bestMoveSan,
    replySide: evalAfter.sideToMove,
    afterEval: evalAfter
  };
}

export function formatStoredAnalysis(game) {
  const moves = game.moves_json
    ? JSON.parse(game.moves_json).map((m) =>
        m.bestMoveSan || !m.bestMove || !m.beforeFen
          ? m
          : { ...m, bestMoveSan: uciToSan(m.beforeFen, m.bestMove) }
      )
    : [];

  return {
    ...game,
    counts: game.counts_json ? JSON.parse(game.counts_json) : null,
    moves,
    aiSummary: game.ai_summary_json ? JSON.parse(game.ai_summary_json) : null
  };
}
