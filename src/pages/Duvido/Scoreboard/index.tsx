import { useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useDuvidoStore } from '../../../store/duvidoStore';
import { Button } from '../../../components/ui/Button';
import { Card } from '../../../components/ui/Card';

const TEAM_COLORS = ['#b347ff', '#4dd9ff', '#ff4dbe', '#4dff91', '#ffd94d', '#ff6b4d'];
const PODIUM = ['🥇', '🥈', '🥉'];
const PODIUM_H = [130, 100, 75];

export default function DuvidoScoreboard() {
  const navigate = useNavigate();
  const { teams, totalRounds, rounds, resetGame } = useDuvidoStore();

  useEffect(() => {
    if (teams.length === 0) navigate('/');
  }, [teams, navigate]);

  const sorted = [...teams].sort((a, b) => b.score - a.score);
  const winner = sorted[0];

  const handlePlayAgain = () => { resetGame(); navigate('/duvido/setup'); };
  const handleHome = () => { resetGame(); navigate('/'); };

  return (
    <div className="min-h-screen px-4 py-8 relative overflow-hidden">
      <div className="absolute inset-0 pointer-events-none">
        <div className="absolute top-0 left-0 right-0 h-64 bg-gradient-to-b from-cyan-900/25 to-transparent" />
      </div>

      <div className="max-w-lg w-full mx-auto relative z-10">

        {/* Header */}
        <div className="text-center mb-8">
          <div className="text-6xl mb-3 animate-float">🏆</div>
          <h1
            className="text-4xl font-black text-transparent bg-clip-text mb-1"
            style={{ backgroundImage: 'linear-gradient(135deg, #4dd9ff, #b347ff)', fontFamily: 'Outfit, sans-serif' }}
          >
            Fim de jogo!
          </h1>
          {winner && (
            <p className="text-white/60 text-base">
              <span className="font-bold" style={{ color: TEAM_COLORS[teams.indexOf(winner) % TEAM_COLORS.length] }}>
                {winner.name}
              </span>{' '}é campeão!
            </p>
          )}
          <p className="text-white/30 text-xs mt-1">{totalRounds} rodadas jogadas</p>
        </div>

        {/* Podium */}
        {sorted.length >= 2 && (
          <div className="flex items-end justify-center gap-3 mb-6">
            {[sorted[1], sorted[0], sorted[2]].map((t, displayIdx) => {
              if (!t) return <div key={displayIdx} className="flex-1 max-w-[100px]" />;
              const rankIdx = displayIdx === 0 ? 1 : displayIdx === 1 ? 0 : 2;
              const color = TEAM_COLORS[teams.indexOf(t) % TEAM_COLORS.length];
              return (
                <div key={t.id} className="flex flex-col items-center flex-1 max-w-[120px]">
                  <span className="text-2xl mb-1">{PODIUM[rankIdx]}</span>
                  <div
                    className="w-full rounded-t-xl flex flex-col items-center justify-end pb-2 pt-3"
                    style={{ height: PODIUM_H[rankIdx], backgroundColor: `${color}22`, border: `2px solid ${color}${rankIdx === 0 ? '65' : '40'}` }}
                  >
                    <span className="text-white font-bold text-xs text-center px-1 w-full truncate">{t.name}</span>
                    <span className="text-white/50 text-xs">{t.score} pts</span>
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {/* Full rankings */}
        <Card className="mb-4">
          <h2 className="text-white/50 text-xs font-semibold uppercase tracking-wider mb-3">Classificação</h2>
          <div className="space-y-3">
            {sorted.map((t, i) => {
              const color = TEAM_COLORS[teams.indexOf(t) % TEAM_COLORS.length];
              return (
                <div key={t.id} className="flex items-center gap-3">
                  <span className="text-white/40 text-sm font-bold w-5 text-center">{i + 1}</span>
                  <div className="w-2.5 h-2.5 rounded-full flex-shrink-0" style={{ backgroundColor: color }} />
                  <div className="flex-1 min-w-0">
                    <p className="text-white font-semibold text-sm truncate">{t.name}</p>
                    <p className="text-white/35 text-xs">{t.player1} & {t.player2}</p>
                  </div>
                  <div className="flex gap-1">
                    {Array.from({ length: totalRounds }).map((_, si) => (
                      <div key={si} className="w-2 h-2 rounded-full" style={{ backgroundColor: si < t.score ? color : '#ffffff15' }} />
                    ))}
                  </div>
                  <span className="text-sm font-bold w-12 text-right" style={{ color: i === 0 ? '#4dd9ff' : 'rgba(255,255,255,0.5)' }}>
                    {t.score} pts
                  </span>
                </div>
              );
            })}
          </div>
        </Card>

        {/* Round history */}
        {rounds.length > 0 && (
          <Card className="mb-6">
            <h2 className="text-white/50 text-xs font-semibold uppercase tracking-wider mb-3">Histórico</h2>
            <div className="space-y-3">
              {rounds.map((r) => {
                const bidTeam = teams.find((t) => t.id === r.bidTeamId);
                const doubtTeam = teams.find((t) => t.id === r.doubtTeamId);
                const winTeam = teams.find((t) => t.id === r.winnerId);
                const winColor = winTeam ? TEAM_COLORS[teams.indexOf(winTeam) % TEAM_COLORS.length] : '#fff';
                return (
                  <div key={r.number} className="flex gap-2.5">
                    <span className="text-white/25 text-xs mt-0.5 flex-shrink-0">#{r.number}</span>
                    <div className="flex-1 min-w-0">
                      <p className="text-white/65 text-xs font-medium">{r.theme.categoria}</p>
                      <p className="text-white/35 text-xs">
                        Lance: {r.finalBid} · {r.speakerName} ({bidTeam?.name}) {r.success ? '✅' : '❌'} · Duvidou: {doubtTeam?.name}
                      </p>
                      {winTeam && (
                        <p className="text-xs font-semibold mt-0.5" style={{ color: winColor }}>
                          🏆 {winTeam.name}
                        </p>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </Card>
        )}

        <div className="flex flex-col gap-3">
          <Button
            size="lg"
            className="w-full"
            onClick={handlePlayAgain}
            style={{ background: 'linear-gradient(135deg, #4dd9ff, #4d6fff)' }}
          >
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
