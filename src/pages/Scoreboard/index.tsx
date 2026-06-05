import { useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useGameStore } from '../../store/gameStore';
import { Button } from '../../components/ui/Button';
import { Card } from '../../components/ui/Card';

const PODIUM_EMOJIS = ['🥇', '🥈', '🥉'];

export default function Scoreboard() {
  const navigate = useNavigate();
  const { players, totalRounds, rounds, resetGame } = useGameStore();

  useEffect(() => {
    if (players.length === 0) navigate('/');
  }, [players, navigate]);

  const sorted = [...players].sort((a, b) => b.score - a.score);
  const winner = sorted[0];

  const handlePlayAgain = () => {
    resetGame();
    navigate('/setup');
  };

  const handleHome = () => {
    resetGame();
    navigate('/');
  };

  return (
    <div className="min-h-screen px-4 py-8 relative overflow-hidden">
      <div className="absolute inset-0 pointer-events-none">
        <div className="absolute top-0 left-0 right-0 h-64 bg-gradient-to-b from-purple-900/30 to-transparent" />
      </div>

      <div className="max-w-lg w-full mx-auto relative z-10">

        {/* Header */}
        <div className="text-center mb-8">
          <div className="text-6xl mb-3 animate-float">🏆</div>
          <h1
            className="text-4xl font-black text-transparent bg-clip-text mb-1"
            style={{
              backgroundImage: 'linear-gradient(135deg, #ffd94d 0%, #ff6b4d 100%)',
              fontFamily: 'Outfit, sans-serif',
            }}
          >
            Fim de jogo!
          </h1>
          {winner && (
            <p className="text-white/60 text-base">
              <span className="font-bold" style={{ color: winner.color }}>{winner.name}</span>
              {' '}é o campeão!
            </p>
          )}
          <p className="text-white/30 text-xs mt-1">
            {totalRounds} {totalRounds === 1 ? 'rodada' : 'rodadas'} jogadas
          </p>
        </div>

        {/* Podium — responsive */}
        {sorted.length >= 2 && (
          <div className="flex items-end justify-center gap-3 mb-6">
            {/* 2nd */}
            {sorted[1] && (
              <div className="flex flex-col items-center flex-1 max-w-[100px]">
                <span className="text-2xl mb-1">{PODIUM_EMOJIS[1]}</span>
                <div
                  className="w-full rounded-t-xl flex flex-col items-center justify-end pb-2 pt-4"
                  style={{
                    height: 90,
                    backgroundColor: `${sorted[1].color}20`,
                    border: `2px solid ${sorted[1].color}45`,
                  }}
                >
                  <span className="text-white font-bold text-xs text-center px-1 w-full truncate text-center">{sorted[1].name}</span>
                  <span className="text-white/55 text-xs">{sorted[1].score} pts</span>
                </div>
              </div>
            )}

            {/* 1st */}
            <div className="flex flex-col items-center flex-1 max-w-[120px]">
              <span className="text-3xl mb-1">{PODIUM_EMOJIS[0]}</span>
              <div
                className="w-full rounded-t-xl flex flex-col items-center justify-end pb-2 pt-4 glow-purple"
                style={{
                  height: 120,
                  backgroundColor: `${sorted[0].color}25`,
                  border: `2px solid ${sorted[0].color}65`,
                }}
              >
                <span className="text-white font-bold text-xs text-center px-1 w-full truncate">{sorted[0].name}</span>
                <span className="text-white/55 text-xs">{sorted[0].score} pts</span>
              </div>
            </div>

            {/* 3rd */}
            {sorted[2] && (
              <div className="flex flex-col items-center flex-1 max-w-[100px]">
                <span className="text-2xl mb-1">{PODIUM_EMOJIS[2]}</span>
                <div
                  className="w-full rounded-t-xl flex flex-col items-center justify-end pb-2 pt-4"
                  style={{
                    height: 70,
                    backgroundColor: `${sorted[2].color}18`,
                    border: `2px solid ${sorted[2].color}35`,
                  }}
                >
                  <span className="text-white font-bold text-xs text-center px-1 w-full truncate">{sorted[2].name}</span>
                  <span className="text-white/55 text-xs">{sorted[2].score} pts</span>
                </div>
              </div>
            )}
          </div>
        )}

        {/* Full Rankings */}
        <Card className="mb-4">
          <h2 className="text-white/50 text-xs font-semibold uppercase tracking-wider mb-3">
            Classificação
          </h2>
          <div className="space-y-3">
            {sorted.map((p, i) => (
              <div key={p.id} className="flex items-center gap-3">
                <span className="text-white/40 text-sm font-bold w-5 text-center">{i + 1}</span>
                <div className="w-2.5 h-2.5 rounded-full flex-shrink-0" style={{ backgroundColor: p.color }} />
                <span className="text-white font-semibold flex-1 text-sm">{p.name}</span>
                <div className="flex gap-1">
                  {Array.from({ length: totalRounds }).map((_, si) => (
                    <div
                      key={si}
                      className="w-2 h-2 rounded-full"
                      style={{ backgroundColor: si < p.score ? p.color : '#ffffff15' }}
                    />
                  ))}
                </div>
                <span
                  className="text-sm font-bold w-12 text-right"
                  style={{ color: i === 0 ? '#ffd94d' : 'rgba(255,255,255,0.5)' }}
                >
                  {p.score} {p.score === 1 ? 'pt' : 'pts'}
                </span>
              </div>
            ))}
          </div>
        </Card>

        {/* Round History */}
        {rounds.length > 0 && (
          <Card className="mb-6">
            <h2 className="text-white/50 text-xs font-semibold uppercase tracking-wider mb-3">
              Perguntas da partida
            </h2>
            <div className="space-y-3">
              {rounds.map((r) => {
                const w = players.find((p) => p.id === r.winnerId);
                return (
                  <div key={r.number} className="flex gap-2.5">
                    <span className="text-white/25 text-xs mt-0.5 flex-shrink-0">#{r.number}</span>
                    <div className="flex-1 min-w-0">
                      <p className="text-white/65 text-xs leading-relaxed line-clamp-2">
                        {r.question.pergunta}
                      </p>
                      <div className="flex items-center gap-2 mt-1 flex-wrap">
                        <span className="text-white/35 text-xs">
                          {r.question.resposta.toLocaleString('pt-BR')} {r.question.unidade}
                        </span>
                        {w && (
                          <>
                            <span className="text-white/20 text-xs">·</span>
                            <span className="text-xs font-semibold" style={{ color: w.color }}>
                              🏆 {w.name}
                            </span>
                          </>
                        )}
                        {!w && (
                          <>
                            <span className="text-white/20 text-xs">·</span>
                            <span className="text-xs text-white/30">Sem ponto</span>
                          </>
                        )}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </Card>
        )}

        {/* Actions */}
        <div className="flex flex-col gap-3">
          <Button size="lg" className="w-full animate-pulse-glow" onClick={handlePlayAgain}>
            🔄 Jogar Novamente
          </Button>
          <Button variant="ghost" size="md" className="w-full" onClick={handleHome}>
            ← Início
          </Button>
        </div>
      </div>
    </div>
  );
}
