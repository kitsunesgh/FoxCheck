import { getAllSettings, logActivity } from './db.js';
import { formatStoredAnalysis } from './analyzer.js';

function buildCompactGameContext(game, reflection) {
  const moves = game.moves || [];
  const playerMoves = moves.filter((m) => m.isPlayerMove);
  const criticalMistakes = [...playerMoves]
    .filter((m) => ['blunder', 'mistake', 'inaccuracy'].includes(m.classification))
    .sort((a, b) => b.cpLoss - a.cpLoss)
    .slice(0, 4)
    .map((m) => ({
      move: `${m.moveNumber}${m.color === 'white' ? '.' : '...'} ${m.san}`,
      bestMove: m.bestMoveSan || m.bestMove,
      type: m.classification,
      cpLoss: m.cpLoss,
      phase: m.phase
    }));

  const brilliantOrGreat = playerMoves
    .filter((m) => m.classification === 'brilliant' || m.classification === 'great')
    .slice(0, 3)
    .map((m) => `${m.moveNumber}${m.color === 'white' ? '.' : '...'} ${m.san} (${m.classification})`);

  return {
    color: game.player_color,
    result: game.result,
    opening: game.opening_name,
    eco: game.eco,
    playerRating: game.player_rating,
    opponentRating: game.opponent_rating,
    accuracy: game.player_accuracy,
    acpl: game.player_acpl,
    estimatedElo: game.estimated_elo,
    phaseElo: {
      opening: game.opening_elo,
      middlegame: game.middlegame_elo,
      endgame: game.endgame_elo
    },
    counts: game.counts,
    criticalMistakes,
    highlights: brilliantOrGreat,
    userReflection: reflection
      ? {
          perceivedMistake: reflection.perceived_mistake,
          missedThings: reflection.missed_things,
          mood: reflection.mood_tag
        }
      : null
  };
}

export function generateRuleBasedCoaching(game, reflection = null) {
  const ctx = buildCompactGameContext(game, reflection);
  const tips = [];

  if (ctx.phaseElo.opening && ctx.phaseElo.middlegame && ctx.phaseElo.endgame) {
    const phases = [
      { name: 'Açılış', elo: ctx.phaseElo.opening },
      { name: 'Oyun Ortası', elo: ctx.phaseElo.middlegame },
      { name: 'Oyun Sonu', elo: ctx.phaseElo.endgame }
    ].sort((a, b) => a.elo - b.elo);

    tips.push(
      `Bu maçta en zayıf aşaman ${phases[0].name} (~${phases[0].elo} Elo), en güçlü aşaman ise ${phases[2].name} (~${phases[2].elo} Elo).`
    );
  }

  if (ctx.criticalMistakes.length > 0) {
    const top = ctx.criticalMistakes[0];
    tips.push(
      `En kritik kırılma anı ${top.move} hamlesi oldu (${top.cpLoss} cp kayıp, ${top.type}). Motorun önerisi: ${top.bestMove || 'daha sağlam gelişim'}.`
    );
  } else {
    tips.push('Maç boyunca büyük bir taktik kırılma yaşamadın; istikrarlı bir oyun çıkardın.');
  }

  if (ctx.highlights.length > 0) {
    tips.push(`Öne çıkan parlak/güçlü hamlelerin: ${ctx.highlights.join(', ')}.`);
  }

  if (ctx.userReflection && (ctx.userReflection.perceivedMistake || ctx.userReflection.missedThings)) {
    const topPhase = ctx.criticalMistakes[0]?.phase;
    const phaseTr = topPhase === 'opening' ? 'açılışta' : topPhase === 'endgame' ? 'oyun sonunda' : 'oyun ortasında';
    tips.push(
      `Kendi değerlendirmende "${ctx.userReflection.perceivedMistake || ctx.userReflection.missedThings}" notunu düşmüşsün; Stockfish verisi de özellikle ${phaseTr} puan kaybı yaşandığını gösteriyor.`
    );
  }

  const openingAdvice =
    (ctx.counts?.blunder || 0) >= 2 && (ctx.phaseElo.opening || 1500) < (ctx.playerRating || 1200)
      ? `${ctx.opening} hattında erken piyon/taktik kayıpları görünüyor. Daha sağlam yapılı bir varyantı (ör. ${ctx.color === 'white' ? 'Londra Sistemi veya Giuoco Pianissimo' : 'Caro-Kann veya QGD'}) repertuvarına eklemek Elo istikrarını artırabilir.`
      : `${ctx.opening} ile genel uyumun dengeli. Kritik varyantları varyant defterine kaydedip tekrar ederek oyun ortasına daha rahat geçebilirsin.`;

  return {
    provider: 'local-rules',
    tokensUsed: 0,
    summary: `Maç doğruluk oranın %${ctx.accuracy} (ACPL: ${ctx.acpl}). Oynayışına göre tahmini performans Elo'n: ${ctx.estimatedElo}.`,
    tips,
    openingAdvice,
    reflectionPrompt:
      ctx.userReflection
        ? 'Yansıtma notun kaydedildi ve analizle eşleştirildi.'
        : 'Sence bu maçta neyi yanlış yaptın veya tahtada eksik gördüğün bir plan var mıydı?'
  };
}

async function callDeepSeek(apiKey, compactCtx) {
  const prompt = [
    'Sen kısa ve net konuşan bir satranç koçusun. Türkçe yanıt ver.',
    'Sadece verilen JSON özetine göre en fazla 3 madde koçluk yorumu ve 1 cümle açılış/varyant önerisi yaz.',
    'JSON formatında dön: {"summary":"...","tips":["..."],"openingAdvice":"..."}',
    `Veri: ${JSON.stringify(compactCtx)}`
  ].join('\n');

  const res = await fetch('https://api.deepseek.com/chat/completions', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${apiKey}`
    },
    body: JSON.stringify({
      model: 'deepseek-chat',
      messages: [{ role: 'user', content: prompt }],
      temperature: 0.3,
      max_tokens: 350,
      response_format: { type: 'json_object' }
    })
  });

  if (!res.ok) {
    const txt = await res.text();
    throw new Error(`DeepSeek API hatası (${res.status}): ${txt.slice(0, 180)}`);
  }

  const data = await res.json();
  const content = data.choices?.[0]?.message?.content || '{}';
  const parsed = JSON.parse(content);
  return {
    provider: 'deepseek',
    tokensUsed: data.usage?.total_tokens || 0,
    summary: parsed.summary || '',
    tips: Array.isArray(parsed.tips) ? parsed.tips : [],
    openingAdvice: parsed.openingAdvice || ''
  };
}

async function callOllama(baseUrl, model, compactCtx) {
  const cleanUrl = (baseUrl || 'http://localhost:11434').replace(/\/+$/, '');
  const prompt = [
    'Sen kısa ve net konuşan bir satranç koçusun. Türkçe yanıt ver.',
    'JSON formatında dön: {"summary":"...","tips":["..."],"openingAdvice":"..."}',
    `Veri: ${JSON.stringify(compactCtx)}`
  ].join('\n');

  const res = await fetch(`${cleanUrl}/api/chat`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      model: model || 'qwen2.5:7b',
      messages: [{ role: 'user', content: prompt }],
      stream: false,
      format: 'json'
    })
  });

  if (!res.ok) {
    throw new Error(`Ollama hatası (${res.status})`);
  }

  const data = await res.json();
  const parsed = JSON.parse(data.message?.content || '{}');
  return {
    provider: `ollama:${model || 'local'}`,
    tokensUsed: (data.prompt_eval_count || 0) + (data.eval_count || 0),
    summary: parsed.summary || '',
    tips: Array.isArray(parsed.tips) ? parsed.tips : [],
    openingAdvice: parsed.openingAdvice || ''
  };
}

export async function generateCoaching(db, gameId, { useExternalAi = false } = {}) {
  const row = db.prepare('SELECT * FROM games WHERE id = ?').get(gameId);
  if (!row || !row.analyzed) {
    const err = new Error('Koçluk yorumu için önce maçın Stockfish analizini çalıştırmalısın.');
    err.status = 400;
    throw err;
  }

  const game = formatStoredAnalysis(row);
  const reflection = db.prepare('SELECT * FROM reflections WHERE game_id = ?').get(gameId) || null;
  const settings = getAllSettings(db);

  let result;
  if (useExternalAi) {
    const compactCtx = buildCompactGameContext(game, reflection);
    const provider = settings.ai_provider || 'none';
    const deepseekKey = settings.deepseek_api_key || process.env.DEEPSEEK_API_KEY || '';

    if (provider === 'deepseek' && deepseekKey) {
      result = await callDeepSeek(deepseekKey, compactCtx);
    } else if (provider === 'ollama') {
      result = await callOllama(settings.ollama_url, settings.ollama_model, compactCtx);
    } else {
      result = generateRuleBasedCoaching(game, reflection);
    }
  } else {
    result = generateRuleBasedCoaching(game, reflection);
  }

  db.prepare('UPDATE games SET ai_summary_json = ? WHERE id = ?').run(JSON.stringify(result), gameId);
  logActivity(db, 'ai_coach', `${game.opponent_username} maçı için koçluk özeti üretildi (${result.provider}, ${result.tokensUsed} token).`, {
    gameId,
    provider: result.provider,
    tokensUsed: result.tokensUsed
  });

  return result;
}
