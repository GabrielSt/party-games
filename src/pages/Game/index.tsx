import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useGameStore } from '../../store/gameStore';
import { generateAllQuestions, generateSingleQuestion } from '../../services/groq';
import { getUsedQuestions } from '../../utils/usedTopics';
import { Button } from '../../components/ui/Button';
import { Card } from '../../components/ui/Card';
import { Badge } from '../../components/ui/Badge';
import { ProgressBar } from '../../components/ui/ProgressBar';

export default function Game() {
  const navigate = useNavigate();
  const {
    players,
    totalRounds,
    categories,
    currentRound,
    phase,
    rounds,
    currentQuestion,
    currentCategory,
    setPhase,
    setQuestionsQueue,
    revealCurrentQuestion,
    replaceCurrentQuestion,
    awardPoint,
    skipRound,
    nextRound,
  } = useGameStore();

  const [loadingQuestions, setLoadingQuestions] = useState(false);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [showCountdown, setShowCountdown] = useState(false);
  const [countdown, setCountdown] = useState(3);
  const [regenerating, setRegenerating] = useState(false);
  const [regenError, setRegenError] = useState<string | null>(null);

  // Redirect guards
  useEffect(() => {
    if (currentRound === 0) navigate('/setup');
    if (phase === 'finished') navigate('/scoreboard');
  }, [currentRound, phase, navigate]);

  // Generate all questions once on game start
  useEffect(() => {
    if (currentRound !== 1) return;
    if (useGameStore.getState().questionsQueue.length > 0) return;

    setLoadingQuestions(true);
    setLoadError(null);
    generateAllQuestions(categories, totalRounds, getUsedQuestions())
      .then((qs) => {
        setQuestionsQueue(qs);
        setLoadingQuestions(false);
      })
      .catch((err) => {
        setLoadError(err instanceof Error ? err.message : 'Erro ao gerar perguntas.');
        setLoadingQuestions(false);
      });
  }, [currentRound, categories, totalRounds, setQuestionsQueue]);

  // Reset reveal + regen state on new round
  useEffect(() => {
    setShowCountdown(false);
    setCountdown(3);
    setRegenerating(false);
    setRegenError(null);
  }, [currentRound]);

  const handleReveal = () => {
    setShowCountdown(true);
    setCountdown(3);
    let c = 3;
    const interval = setInterval(() => {
      c -= 1;
      setCountdown(c);
      if (c === 0) {
        clearInterval(interval);
        setShowCountdown(false);
        setPhase('revealing');
      }
    }, 1000);
  };

  const handleRegenerate = async () => {
    setRegenerating(true);
    setRegenError(null);
    try {
      const used = getUsedQuestions();
      if (currentQuestion) used.push(currentQuestion.pergunta);
      const q = await generateSingleQuestion(categories, used);
      replaceCurrentQuestion(q);
    } catch (err) {
      setRegenError(err instanceof Error ? err.message : 'Erro ao gerar nova pergunta.');
    } finally {
      setRegenerating(false);
    }
  };

  const sortedPlayers = [...players].sort((a, b) => b.score - a.score);

  // ── Loading all questions ────────────────────────────────────────────
  if (loadingQuestions) {
    return (
      <div className="min-h-screen flex items-center justify-center px-4">
        <div className="text-center">
          <div className="relative w-24 h-24 mx-auto mb-6">
            <div className="w-24 h-24 rounded-full border-4 border-purple-500/30 border-t-purple-400 animate-spin" />
            <div className="absolute inset-0 flex items-center justify-center text-4xl">🤖</div>
          </div>
          <h2 className="text-xl font-bold text-white mb-2">Preparando o jogo...</h2>
          <p className="text-white/40 text-sm">
            A IA está criando {totalRounds} perguntas únicas
          </p>
        </div>
      </div>
    );
  }

  // ── Error loading ────────────────────────────────────────────────────
  if (loadError) {
    return (
      <div className="min-h-screen flex items-center justify-center px-4">
        <Card className="max-w-sm w-full text-center">
          <div className="text-5xl mb-4">😕</div>
          <h2 className="text-lg font-bold text-white mb-2">Erro ao gerar perguntas</h2>
          <p className="text-red-400 text-sm mb-6">{loadError}</p>
          <Button onClick={() => navigate('/setup')} variant="secondary" className="w-full">
            ← Voltar ao Setup
          </Button>
        </Card>
      </div>
    );
  }

  return (
    <div className="min-h-screen flex flex-col px-3 pt-6 pb-8 relative overflow-hidden">
      {/* Background */}
      <div className="absolute inset-0 pointer-events-none">
        <div className="absolute top-0 left-1/2 -translate-x-1/2 w-full h-64 rounded-full bg-purple-900/20 blur-3xl" />
      </div>

      <div className="max-w-lg w-full mx-auto relative z-10 flex flex-col flex-1">

        {/* ── Top Bar ── */}
        <div className="flex items-center justify-between mb-3">
          <div className="flex items-center gap-2">
            <span className="text-xl">🎯</span>
            <div>
              <h1 className="text-base font-black text-white leading-tight" style={{ fontFamily: 'Outfit, sans-serif' }}>
                Palpite
              </h1>
              <p className="text-white/40 text-xs">Rodada {currentRound}/{totalRounds}</p>
            </div>
          </div>
          <Badge label={currentCategory} color="#b347ff" size="sm" />
        </div>

        {/* Progress */}
        <ProgressBar current={currentRound - 1} total={totalRounds} />

        {/* ── Mini Scoreboard ── */}
        <div className="flex gap-2 mt-3 mb-5 overflow-x-auto pb-1 scrollbar-hide">
          {sortedPlayers.map((p, i) => (
            <div
              key={p.id}
              className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-full whitespace-nowrap flex-shrink-0"
              style={{ backgroundColor: `${p.color}18`, border: `1px solid ${p.color}35` }}
            >
              {i === 0 && <span className="text-xs">👑</span>}
              <div className="w-1.5 h-1.5 rounded-full" style={{ backgroundColor: p.color }} />
              <span className="text-white text-xs font-semibold">{p.name}</span>
              <span className="text-xs font-bold" style={{ color: p.color }}>{p.score}</span>
            </div>
          ))}
        </div>

        {/* ═══════════════════════════════════════════════════════════════
            PHASE: idle — ready to show question
        ═══════════════════════════════════════════════════════════════ */}
        {phase === 'idle' && (
          <Card glow className="flex-1 flex flex-col items-center justify-center text-center py-10">
            <div className="text-6xl mb-5 animate-float">🎲</div>
            <h2 className="text-2xl font-bold text-white mb-1">Rodada {currentRound}</h2>
            <p className="text-white/50 text-sm mb-1">
              Categoria: <span className="text-purple-300 font-semibold">{currentCategory}</span>
            </p>
            <p className="text-white/35 text-sm mb-8 px-4">
              Preparem papel e caneta — sem mostrar um para o outro!
            </p>
            <Button size="lg" onClick={revealCurrentQuestion} className="w-full max-w-xs">
              📋 Ver Pergunta
            </Button>
          </Card>
        )}

        {/* ═══════════════════════════════════════════════════════════════
            PHASE: guessing — question shown, waiting for reveal
        ═══════════════════════════════════════════════════════════════ */}
        {phase === 'guessing' && currentQuestion && (
          <div className="flex flex-col gap-4 flex-1">
            <Card glow className="flex-1">
              <div className="flex items-center gap-2 mb-3">
                <Badge label={currentCategory} color="#b347ff" size="sm" />
              </div>
              <p className="text-white/70 text-sm leading-relaxed mb-4 italic border-l-2 border-purple-500/40 pl-3">
                {currentQuestion.contexto}
              </p>
              <div className="border-t border-white/10 pt-4">
                <p className="text-white font-semibold text-base leading-snug">
                  {currentQuestion.pergunta}
                </p>
              </div>
            </Card>

            <Card className="text-center py-5">
              <p className="text-white/50 text-sm mb-4">
                Todos já anotaram o palpite?
              </p>
              {showCountdown ? (
                <div
                  className="text-8xl font-black text-glow leading-none"
                  style={{ color: '#b347ff' }}
                >
                  {countdown}
                </div>
              ) : (
                <Button size="lg" onClick={handleReveal} className="w-full">
                  🔓 Revelar Resposta
                </Button>
              )}
            </Card>

            {/* Regenerate button */}
            {!showCountdown && (
              <div className="text-center">
                {regenError && (
                  <p className="text-red-400 text-xs mb-2">{regenError}</p>
                )}
                <button
                  onClick={handleRegenerate}
                  disabled={regenerating}
                  className="inline-flex items-center gap-1.5 text-white/35 hover:text-white/60 text-sm transition-colors disabled:opacity-40"
                >
                  {regenerating ? (
                    <svg className="w-3.5 h-3.5 animate-spin" viewBox="0 0 24 24" fill="none">
                      <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"/>
                      <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z"/>
                    </svg>
                  ) : '🔄'}
                  {regenerating ? 'Gerando nova pergunta...' : 'Pergunta muito estranha? Gerar outra'}
                </button>
              </div>
            )}
          </div>
        )}

        {/* ═══════════════════════════════════════════════════════════════
            PHASE: revealing — answer shown, pick winner
        ═══════════════════════════════════════════════════════════════ */}
        {phase === 'revealing' && currentQuestion && (
          <div className="flex flex-col gap-4 flex-1">
            {/* Answer */}
            <Card className="text-center py-6 border border-purple-500/30 glow-purple">
              <p className="text-white/40 text-xs uppercase tracking-widest mb-2">Resposta Oficial</p>
              <div className="flex items-baseline justify-center gap-2">
                <span
                  className="font-black text-glow leading-none"
                  style={{ fontSize: 'clamp(2.8rem, 14vw, 5rem)', color: '#b347ff' }}
                >
                  {currentQuestion.resposta.toLocaleString('pt-BR')}
                </span>
                <span className="text-white/60 text-lg">{currentQuestion.unidade}</span>
              </div>
            </Card>

            {/* Award */}
            <Card>
              <p className="text-white font-semibold text-sm text-center mb-3">
                🏆 Quem chegou mais perto?
              </p>
              <div className="grid grid-cols-2 gap-2 mb-4">
                {players.map((p) => (
                  <button
                    key={p.id}
                    onClick={() => awardPoint(p.id)}
                    className="flex items-center gap-2 p-3 rounded-xl border transition-all active:scale-95 min-h-[52px]"
                    style={{ backgroundColor: `${p.color}15`, borderColor: `${p.color}40` }}
                  >
                    <div className="w-2.5 h-2.5 rounded-full flex-shrink-0" style={{ backgroundColor: p.color }} />
                    <span className="text-white text-sm font-semibold truncate">{p.name}</span>
                  </button>
                ))}
              </div>
              <button
                onClick={skipRound}
                className="w-full text-white/30 hover:text-white/60 text-sm transition-colors py-2"
              >
                Ninguém chegou perto — pular
              </button>
            </Card>
          </div>
        )}

        {/* ═══════════════════════════════════════════════════════════════
            PHASE: scoring — result of round
        ═══════════════════════════════════════════════════════════════ */}
        {phase === 'scoring' && (() => {
          const lastRound = rounds.at(-1);
          const winner = lastRound?.winnerId
            ? players.find((p) => p.id === lastRound.winnerId)
            : null;
          return (
            <div className="flex flex-col gap-4 flex-1">
              {/* Winner announcement */}
              <Card glow className="text-center py-8">
                {winner ? (
                  <>
                    <div className="text-5xl mb-3">🏆</div>
                    <p className="text-white/50 text-sm mb-1">Ponto para</p>
                    <h2
                      className="text-3xl font-black text-glow mb-1"
                      style={{ color: winner.color }}
                    >
                      {winner.name}
                    </h2>
                    <p className="text-white/40 text-sm">
                      {winner.score} {winner.score === 1 ? 'ponto' : 'pontos'} no total
                    </p>
                  </>
                ) : (
                  <>
                    <div className="text-5xl mb-3">😅</div>
                    <h2 className="text-xl font-bold text-white/60">Rodada sem ponto</h2>
                  </>
                )}
              </Card>

              {/* Score dots */}
              <Card>
                <h3 className="text-white/50 text-xs font-semibold uppercase tracking-wider mb-3">
                  Placar
                </h3>
                <div className="space-y-2">
                  {sortedPlayers.map((p, i) => (
                    <div key={p.id} className="flex items-center gap-3">
                      <span className="text-white/30 text-xs w-4 text-right">{i + 1}</span>
                      <div className="w-2 h-2 rounded-full" style={{ backgroundColor: p.color }} />
                      <span className="text-white text-sm font-medium flex-1">{p.name}</span>
                      <div className="flex gap-1">
                        {Array.from({ length: totalRounds }).map((_, si) => (
                          <div
                            key={si}
                            className="w-2 h-2 rounded-full"
                            style={{ backgroundColor: si < p.score ? p.color : '#ffffff15' }}
                          />
                        ))}
                      </div>
                      <span className="text-white/60 text-xs w-8 text-right">{p.score} pt</span>
                    </div>
                  ))}
                </div>
              </Card>

              <Button size="lg" className="w-full mt-auto" onClick={nextRound}>
                {currentRound >= totalRounds ? '🏁 Ver Resultado Final' : '➡️ Próxima Rodada'}
              </Button>
            </div>
          );
        })()}
      </div>
    </div>
  );
}
