import { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useDuvidoStore } from '../../../store/duvidoStore';
import { generateDuvidoThemes, generateSingleTheme } from '../../../services/groq';
import { getUsedThemes } from '../../../utils/usedTopics';
import { Button } from '../../../components/ui/Button';
import { Card } from '../../../components/ui/Card';
import { ProgressBar } from '../../../components/ui/ProgressBar';

const TEAM_COLORS = ['#b347ff', '#4dd9ff', '#ff4dbe', '#4dff91', '#ffd94d', '#ff6b4d'];

import type { DuvidoTeam } from '../../../types/duvido';

function teamColor(teams: DuvidoTeam[], id: string) {
  const idx = teams.findIndex((t: DuvidoTeam) => t.id === id);
  return TEAM_COLORS[Math.max(0, idx) % TEAM_COLORS.length];
}

export default function DuvidoGame() {
  const navigate = useNavigate();
  const store = useDuvidoStore();
  const {
    teams, totalRounds, categories,
    phase, currentRound, currentTheme, currentBid,
    activeBidTeamId, doubtTeamId, challengeSuccess, rounds,
    setThemesQueue, beginRound, replaceCurrentTheme, increaseBid, decreaseBid,
    setActiveBidTeam, startChallenge, resolveChallenge, nextRound, setPhase,
    getReadingTeam, getReaderName, getSpeakerName,
  } = store;

  // ── local states ─────────────────────────────────────────────────────
  const [loadError, setLoadError] = useState<string | null>(null);
  const [themeRevealed, setThemeRevealed] = useState(false);
  const [selectingDoubt, setSelectingDoubt] = useState(false);
  const [pendingDoubtTeamId, setPendingDoubtTeamId] = useState<string | null>(null);
  const [timeLeft, setTimeLeft] = useState(60);
  const [timerRunning, setTimerRunning] = useState(false);
  const intervalRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const [regenerating, setRegenerating] = useState(false);
  const [regenError, setRegenError] = useState<string | null>(null);

  // ── redirect guards ──────────────────────────────────────────────────
  useEffect(() => {
    if (currentRound === 0) navigate('/duvido/setup');
    if (phase === 'finished') navigate('/duvido/scoreboard');
  }, [currentRound, phase, navigate]);

  // ── generate all themes on game start ───────────────────────────────
  useEffect(() => {
    if (phase !== 'loading') return;
    if (useDuvidoStore.getState().themesQueue.length > 0) return;
    generateDuvidoThemes(categories, totalRounds, getUsedThemes())
      .then((themes) => { setThemesQueue(themes); beginRound(); })
      .catch((err) => setLoadError(err instanceof Error ? err.message : 'Erro ao gerar temas.'));
  }, [phase, categories, totalRounds, setThemesQueue, beginRound]);

  // ── reset per-round local state ──────────────────────────────────────
  useEffect(() => {
    setThemeRevealed(false);
    setSelectingDoubt(false);
    setPendingDoubtTeamId(null);
    setRegenerating(false);
    setRegenError(null);
  }, [currentRound]);

  const handleRegenerate = async () => {
    setRegenerating(true);
    setRegenError(null);
    setThemeRevealed(false); // hide again until new theme is revealed
    try {
      const used = getUsedThemes();
      if (currentTheme) used.push(currentTheme.categoria);
      const theme = await generateSingleTheme(categories, used);
      replaceCurrentTheme(theme);
    } catch (err) {
      setRegenError(err instanceof Error ? err.message : 'Erro ao gerar novo tema.');
    } finally {
      setRegenerating(false);
    }
  };

  // ── timer ─────────────────────────────────────────────────────────────
  useEffect(() => {
    if (phase === 'countdown') { setTimeLeft(60); setTimerRunning(true); }
    else { setTimerRunning(false); if (intervalRef.current) clearInterval(intervalRef.current); }
  }, [phase]);

  useEffect(() => {
    if (!timerRunning) return;
    intervalRef.current = setInterval(() => {
      setTimeLeft((t) => {
        if (t <= 1) {
          clearInterval(intervalRef.current!);
          setTimerRunning(false);
          setPhase('result');
          return 0;
        }
        return t - 1;
      });
    }, 1000);
    return () => { if (intervalRef.current) clearInterval(intervalRef.current); };
  }, [timerRunning, setPhase]);

  // ── helpers ───────────────────────────────────────────────────────────
  const readingTeam = getReadingTeam();
  const readerName = getReaderName();
  const sortedTeams = [...teams].sort((a, b) => b.score - a.score);
  const timerPct = (timeLeft / 60) * 100;
  const timerColor = timeLeft > 20 ? '#4dff91' : timeLeft > 10 ? '#ffd94d' : '#ff4dbe';

  // ── LOADING ───────────────────────────────────────────────────────────
  if (loadError) {
    return (
      <div className="min-h-screen flex items-center justify-center px-4">
        <Card className="max-w-sm w-full text-center">
          <div className="text-5xl mb-4">😕</div>
          <h2 className="text-lg font-bold text-white mb-2">Erro ao gerar temas</h2>
          <p className="text-red-400 text-sm mb-6">{loadError}</p>
          <Button onClick={() => navigate('/duvido/setup')} variant="secondary" className="w-full">← Voltar ao Setup</Button>
        </Card>
      </div>
    );
  }

  if (phase === 'loading') {
    return (
      <div className="min-h-screen flex items-center justify-center px-4">
        <div className="text-center">
          <div className="relative w-24 h-24 mx-auto mb-6">
            <div className="w-24 h-24 rounded-full border-4 border-cyan-500/30 border-t-cyan-400 animate-spin" />
            <div className="absolute inset-0 flex items-center justify-center text-4xl">🤖</div>
          </div>
          <h2 className="text-xl font-bold text-white mb-2">Preparando temas...</h2>
          <p className="text-white/40 text-sm">A IA está criando {totalRounds} temas com respostas</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen flex flex-col px-3 pt-5 pb-8 relative overflow-hidden">
      <div className="absolute inset-0 pointer-events-none">
        <div className="absolute top-0 left-0 right-0 h-64 bg-gradient-to-b from-cyan-900/20 to-transparent" />
      </div>

      <div className="max-w-lg w-full mx-auto relative z-10 flex flex-col flex-1">

        {/* ── Top Bar ── */}
        <div className="flex items-center justify-between mb-3">
          <div className="flex items-center gap-2">
            <span className="text-xl">🤔</span>
            <div>
              <h1 className="text-base font-black text-white leading-tight" style={{ fontFamily: 'Outfit, sans-serif' }}>Duvido</h1>
              <p className="text-white/40 text-xs">Rodada {currentRound}/{totalRounds}</p>
            </div>
          </div>
          <div className="flex gap-1.5 overflow-x-auto scrollbar-hide flex-shrink-0 max-w-[60%]">
            {sortedTeams.map((t, i) => (
              <div key={t.id} className="flex items-center gap-1 px-2 py-1 rounded-full flex-shrink-0" style={{ backgroundColor: `${teamColor(teams, t.id)}18`, border: `1px solid ${teamColor(teams, t.id)}35` }}>
                {i === 0 && <span className="text-xs">👑</span>}
                <span className="text-white text-xs font-semibold truncate max-w-[60px]">{t.name}</span>
                <span className="text-xs font-bold" style={{ color: teamColor(teams, t.id) }}>{t.score}</span>
              </div>
            ))}
          </div>
        </div>

        <ProgressBar current={currentRound - 1} total={totalRounds} />
        <div className="mb-5" />

        {/* ════════════════════════════════════════════════════
            PHASE: preparing — partner looks away, reveal theme
        ════════════════════════════════════════════════════ */}
        {phase === 'preparing' && readingTeam && currentTheme && (
          <div className="flex flex-col gap-4 flex-1">

            {/* Who reads / who speaks — this round's reading team */}
            <Card>
              <p className="text-white/40 text-xs uppercase tracking-wider mb-2">Vez de ler</p>
              <div className="flex items-center gap-2 mb-2">
                <div className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: readingTeam.color }} />
                <span className="text-white font-bold">{readingTeam.name}</span>
              </div>
              <div className="flex gap-4 text-sm">
                <div>
                  <p className="text-white/40 text-xs">Lê e lança</p>
                  <p className="text-white font-semibold">{readerName}</p>
                </div>
                <div className="w-px bg-white/10" />
                <div>
                  <p className="text-white/40 text-xs">Fala se desafiados</p>
                  <p className="font-semibold" style={{ color: '#ffd94d' }}>{getSpeakerName(readingTeam.id)}</p>
                </div>
              </div>
            </Card>

            {/* Warning: ALL partners must look away (any team can be challenged) */}
            <div className="rounded-2xl p-4 border" style={{ backgroundColor: '#ffd94d0d', borderColor: '#ffd94d35' }}>
              <p className="text-yellow-300 font-bold text-sm text-center mb-3">
                🙈 Estes jogadores devem olhar para o outro lado!
              </p>
              <div className="flex flex-wrap gap-2 justify-center">
                {teams.map((t) => {
                  const speaker = getSpeakerName(t.id);
                  const color = teamColor(teams, t.id);
                  return (
                    <div
                      key={t.id}
                      className="flex items-center gap-1.5 px-3 py-1.5 rounded-full text-sm font-semibold"
                      style={{ backgroundColor: `${color}20`, border: `1px solid ${color}50`, color: '#fff' }}
                    >
                      <span style={{ color }}>{speaker}</span>
                      <span className="text-white/40 text-xs">({t.name})</span>
                    </div>
                  );
                })}
              </div>
              <p className="text-yellow/40 text-xs text-center mt-2 text-yellow-200/40">
                Qualquer dupla pode ser desafiada — todos os parceiros ficam fora!
              </p>
            </div>

            {/* Theme — covered until revealed */}
            {!themeRevealed ? (
              <button
                onClick={() => setThemeRevealed(true)}
                className="w-full rounded-2xl p-8 text-center transition-all active:scale-95"
                style={{
                  background: 'linear-gradient(135deg, #0d2340 0%, #1a3a5c 50%, #0d2340 100%)',
                  border: '2px solid #4dd9ff35',
                  boxShadow: '0 0 40px rgba(77, 217, 255, 0.1)',
                }}
              >
                <div className="text-5xl mb-3">🔒</div>
                <p className="text-cyan-300 font-black text-lg mb-1">Tema Secreto</p>
                <p className="text-white/40 text-sm mb-4">
                  Confirme que <span className="text-yellow-300 font-semibold">{getSpeakerName(readingTeam.id)}</span> não está olhando
                </p>
                <div
                  className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full font-bold text-sm"
                  style={{ background: 'linear-gradient(135deg, #4dd9ff, #4d6fff)', color: '#fff' }}
                >
                  👁 Revelar Tema
                </div>
              </button>
            ) : (
              <Card glow className="border-cyan-500/30">
                <p className="text-cyan-400/60 text-xs uppercase tracking-wider mb-2">Tema da rodada</p>
                <p className="font-black text-white leading-tight mb-3" style={{ fontSize: 'clamp(1.3rem, 6vw, 2rem)' }}>
                  {currentTheme.categoria}
                </p>
                <div className="flex items-start gap-2 p-3 rounded-xl" style={{ backgroundColor: '#4dd9ff10' }}>
                  <span className="text-lg flex-shrink-0">💡</span>
                  <p className="text-white/60 text-sm italic">{currentTheme.dica}</p>
                </div>
              </Card>
            )}

            {/* Regenerate button — visible when theme is revealed (before starting auction) */}
            {themeRevealed && (
              <div className="text-center">
                {regenError && <p className="text-red-400 text-xs mb-1">{regenError}</p>}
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
                  {regenerating ? 'Gerando novo tema...' : 'Tema repetido ou estranho? Gerar outro'}
                </button>
              </div>
            )}

            <Button
              size="lg"
              className="w-full mt-auto"
              disabled={!themeRevealed || regenerating}
              onClick={() => setPhase('auction')}
              style={themeRevealed && !regenerating ? { background: 'linear-gradient(135deg, #4dd9ff, #4d6fff)' } : {}}
            >
              {regenerating ? 'Aguarde...' : themeRevealed ? '🎯 Iniciar Leilão' : 'Revele o tema primeiro'}
            </Button>
          </div>
        )}

        {/* ════════════════════════════════════════════════════
            PHASE: auction — bidding
        ════════════════════════════════════════════════════ */}
        {phase === 'auction' && currentTheme && (
          <div className="flex flex-col gap-4 flex-1">

            {/* Compact theme + regenerate */}
            <div className="flex items-center gap-3 px-4 py-3 rounded-xl" style={{ backgroundColor: '#4dd9ff0d', border: '1px solid #4dd9ff25' }}>
              <div className="flex-1 min-w-0">
                <p className="text-white font-bold text-sm truncate">{currentTheme.categoria}</p>
                <p className="text-white/40 text-xs italic truncate">💡 {currentTheme.dica}</p>
              </div>
              <button
                onClick={handleRegenerate}
                disabled={regenerating}
                title="Gerar novo tema"
                className="flex-shrink-0 text-white/30 hover:text-cyan-300 transition-colors disabled:opacity-40 text-lg"
              >
                {regenerating ? (
                  <svg className="w-4 h-4 animate-spin" viewBox="0 0 24 24" fill="none">
                    <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"/>
                    <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z"/>
                  </svg>
                ) : '🔄'}
              </button>
            </div>

            {/* Bid counter */}
            <Card glow className="text-center">
              <p className="text-white/50 text-sm mb-3">Lance atual</p>
              <div className="flex items-center justify-center gap-5 mb-2">
                <button onClick={decreaseBid} className="w-14 h-14 rounded-2xl card-glass text-white text-3xl font-bold active:scale-90 transition-all flex items-center justify-center">−</button>
                <span className="font-black text-white leading-none" style={{ fontSize: 'clamp(3.5rem, 18vw, 5.5rem)' }}>{currentBid}</span>
                <button onClick={increaseBid} className="w-14 h-14 rounded-2xl active:scale-90 transition-all flex items-center justify-center text-3xl font-bold text-white" style={{ background: 'linear-gradient(135deg, #4dd9ff, #4d6fff)' }}>+</button>
              </div>
              <p className="text-white/40 text-sm">itens em 1 minuto</p>
            </Card>

            {/* Who holds the bid */}
            <Card>
              <p className="text-white/60 text-xs font-semibold mb-2">
                {activeBidTeamId ? 'Lance pertence a:' : 'Quem está com o lance?'}
              </p>
              <div className="flex flex-wrap gap-2">
                {teams.map((t) => {
                  const color = teamColor(teams, t.id);
                  const isActive = activeBidTeamId === t.id;
                  return (
                    <button key={t.id} onClick={() => setActiveBidTeam(t.id)}
                      className="flex items-center gap-2 px-3 py-2 rounded-xl border transition-all active:scale-95 text-sm font-semibold"
                      style={{ backgroundColor: isActive ? `${color}30` : `${color}10`, borderColor: isActive ? `${color}80` : `${color}30`, color: isActive ? '#fff' : 'rgba(255,255,255,0.5)' }}
                    >
                      <div className="w-2 h-2 rounded-full" style={{ backgroundColor: color }} />
                      {t.name}
                      {isActive && <span className="text-xs">✓</span>}
                    </button>
                  );
                })}
              </div>
              {activeBidTeamId && (
                <p className="text-white/35 text-xs mt-2">
                  Se desafiados: <span className="text-yellow-300/80 font-semibold">{getSpeakerName(activeBidTeamId)}</span> deve falar
                </p>
              )}
            </Card>

            {/* Doubt button */}
            {!selectingDoubt ? (
              <button
                onClick={() => setSelectingDoubt(true)}
                disabled={!activeBidTeamId}
                className="w-full py-4 rounded-2xl font-black text-xl tracking-wide transition-all active:scale-95 disabled:opacity-30 disabled:cursor-not-allowed"
                style={{ background: 'linear-gradient(135deg, #ff4dbe, #ff4d6b)' }}
              >
                🤔 DUVIDO!
              </button>
            ) : (
              <Card>
                <p className="text-white font-bold text-center mb-3 text-sm">Qual dupla está duvidando?</p>
                <div className="flex flex-col gap-2 mb-3">
                  {teams.filter((t) => t.id !== activeBidTeamId).map((t) => {
                    const color = teamColor(teams, t.id);
                    return (
                      <button key={t.id}
                        onClick={() => { setPendingDoubtTeamId(t.id); setSelectingDoubt(false); }}
                        className="flex items-center gap-3 w-full p-3 rounded-xl border transition-all active:scale-95"
                        style={{ backgroundColor: `${color}20`, borderColor: `${color}50` }}
                      >
                        <div className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: color }} />
                        <span className="text-white font-semibold">{t.name}</span>
                        <span className="ml-auto text-white/40 text-sm">duvidou →</span>
                      </button>
                    );
                  })}
                </div>
                <button onClick={() => setSelectingDoubt(false)} className="w-full text-white/30 hover:text-white/60 text-sm py-2 transition-colors">Cancelar</button>
              </Card>
            )}
          </div>
        )}

        {/* ════════════════════════════════════════════════════
            CHALLENGE CONFIRMATION OVERLAY
        ════════════════════════════════════════════════════ */}
        {pendingDoubtTeamId && activeBidTeamId && currentTheme && (
          <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-4" style={{ backgroundColor: 'rgba(0,0,0,0.8)', backdropFilter: 'blur(8px)' }}>
            <div className="w-full max-w-sm">
              <Card className="text-center" style={{ border: '1px solid #ff4dbe50' }}>
                <div className="text-5xl mb-4">🚨</div>
                <p className="text-white/50 text-sm mb-1">
                  <span className="font-bold" style={{ color: teamColor(teams, pendingDoubtTeamId) }}>
                    {teams.find((t) => t.id === pendingDoubtTeamId)?.name}
                  </span>{' '}duvidou!
                </p>

                {/* Speaker info */}
                <div className="my-4 p-4 rounded-xl" style={{ backgroundColor: '#ffd94d10', border: '1px solid #ffd94d30' }}>
                  <p className="text-white/50 text-xs mb-1">Agora fala:</p>
                  <p className="text-yellow-300 font-black text-2xl">{getSpeakerName(activeBidTeamId)}</p>
                  <p className="text-white/40 text-xs">{teams.find((t) => t.id === activeBidTeamId)?.name}</p>
                </div>

                <p className="text-white text-sm mb-6">
                  Deve falar{' '}
                  <span className="font-black text-cyan-300 text-lg">{currentBid}</span>
                  {' '}itens de{' '}
                  <span className="font-bold text-cyan-300">"{currentTheme.categoria}"</span>
                  {' '}em 1 minuto!
                </p>

                <button
                  onClick={() => { startChallenge(pendingDoubtTeamId); setPendingDoubtTeamId(null); }}
                  className="w-full py-4 rounded-2xl font-black text-xl tracking-wide transition-all active:scale-95 mb-3"
                  style={{ background: 'linear-gradient(135deg, #ff4d6b, #ff4dbe)', boxShadow: '0 0 30px rgba(255,77,190,0.4)' }}
                >
                  🚨 INICIAR DESAFIO!
                </button>
                <button onClick={() => setPendingDoubtTeamId(null)} className="w-full text-white/30 hover:text-white/60 text-sm py-2 transition-colors">
                  Cancelar — continuar leilão
                </button>
              </Card>
            </div>
          </div>
        )}

        {/* ════════════════════════════════════════════════════
            PHASE: countdown — 60s timer
        ════════════════════════════════════════════════════ */}
        {phase === 'countdown' && currentTheme && activeBidTeamId && (() => {
          const bidTeam = teams.find((t) => t.id === activeBidTeamId);
          const doubtTeam = teams.find((t) => t.id === doubtTeamId);
          const speakerName = getSpeakerName(activeBidTeamId);
          return (
            <div className="flex flex-col items-center justify-center flex-1 gap-4">
              <div className="text-center">
                <p className="text-white/50 text-sm mb-1">Falando agora:</p>
                <h2 className="text-3xl font-black text-white" style={{ fontFamily: 'Outfit, sans-serif' }}>{speakerName}</h2>
                <p className="text-white/40 text-xs mt-0.5">{bidTeam?.name}</p>
              </div>

              {/* Theme shown to speaker */}
              <div className="w-full rounded-2xl p-4 text-center border" style={{ backgroundColor: '#4dd9ff12', borderColor: '#4dd9ff40' }}>
                <p className="text-cyan-300/60 text-xs uppercase tracking-wider mb-1">Tema</p>
                <p className="font-black text-white leading-tight mb-2" style={{ fontSize: 'clamp(1.2rem, 6vw, 1.8rem)' }}>{currentTheme.categoria}</p>
                <p className="text-white/40 text-xs italic">💡 {currentTheme.dica}</p>
                <div className="mt-2 inline-block px-3 py-1 rounded-full text-sm font-bold" style={{ backgroundColor: '#4dd9ff25', color: '#4dd9ff' }}>
                  Meta: {currentBid} itens
                </div>
              </div>

              {/* Circular timer */}
              <div className="relative flex items-center justify-center">
                <svg className="w-36 h-36 -rotate-90" viewBox="0 0 120 120">
                  <circle cx="60" cy="60" r="54" fill="none" stroke="#ffffff10" strokeWidth="8" />
                  <circle cx="60" cy="60" r="54" fill="none" stroke={timerColor} strokeWidth="8" strokeLinecap="round"
                    strokeDasharray={`${2 * Math.PI * 54}`}
                    strokeDashoffset={`${2 * Math.PI * 54 * (1 - timerPct / 100)}`}
                    style={{ transition: 'stroke-dashoffset 1s linear, stroke 0.5s' }}
                  />
                </svg>
                <div className="absolute text-center">
                  <span className="font-black leading-none" style={{ fontSize: 'clamp(2.5rem, 12vw, 3.5rem)', color: timerColor }}>{timeLeft}</span>
                  <p className="text-white/40 text-xs">seg</p>
                </div>
              </div>

              {doubtTeam && <p className="text-white/40 text-sm">Duvidou: <span className="font-semibold text-white/70">{doubtTeam.name}</span></p>}

              <Button variant="secondary" size="md" onClick={() => { if (intervalRef.current) clearInterval(intervalRef.current); setTimerRunning(false); setPhase('result'); }} className="w-full max-w-xs">
                ⏹ Parar timer
              </Button>
            </div>
          );
        })()}

        {/* ════════════════════════════════════════════════════
            PHASE: result — show answers + host decides
        ════════════════════════════════════════════════════ */}
        {phase === 'result' && activeBidTeamId && currentTheme && (() => {
          const bidTeam = teams.find((t) => t.id === activeBidTeamId);
          const doubtTeam = teams.find((t) => t.id === doubtTeamId);
          const speakerName = getSpeakerName(activeBidTeamId);
          return (
            <div className="flex flex-col gap-4 flex-1">
              {/* Header */}
              <Card className="text-center py-5">
                <div className="text-4xl mb-2">{timeLeft === 0 ? '⏰' : '⏹'}</div>
                <h2 className="text-lg font-bold text-white mb-1">
                  {timeLeft === 0 ? 'Tempo esgotado!' : 'Timer parado'}
                </h2>
                <p className="text-white/50 text-sm">
                  <span className="text-white font-semibold">{speakerName}</span> ({bidTeam?.name}) conseguiu falar{' '}
                  <span className="font-bold text-cyan-300">{currentBid} itens</span>?
                </p>
                {doubtTeam && <p className="text-white/35 text-xs mt-1">Duvidou: {doubtTeam.name}</p>}
              </Card>

              {/* Valid answers list */}
              {currentTheme.respostas.length > 0 && (
                <Card>
                  <div className="flex items-center gap-2 mb-3">
                    <p className="text-white/60 text-xs font-semibold uppercase tracking-wider">
                      Respostas válidas
                    </p>
                    <span className="px-2 py-0.5 rounded-full text-xs font-bold" style={{ backgroundColor: '#4dd9ff20', color: '#4dd9ff' }}>
                      {currentTheme.respostas.length >= 25
                        ? '25+ conhecidas'
                        : `${currentTheme.respostas.length} conhecidas`}
                    </span>
                  </div>
                  <div className="flex flex-wrap gap-1.5 max-h-40 overflow-y-auto">
                    {currentTheme.respostas.map((r, i) => (
                      <span key={i} className="px-2.5 py-1 rounded-lg text-xs font-medium" style={{ backgroundColor: '#4dd9ff12', color: '#88e8ff', border: '1px solid #4dd9ff25' }}>
                        {r}
                      </span>
                    ))}
                    {currentTheme.respostas.length >= 25 && (
                      <span className="px-2.5 py-1 rounded-lg text-xs font-medium text-white/30 italic">
                        e mais...
                      </span>
                    )}
                  </div>
                </Card>
              )}

              {/* YES / NO decision */}
              <div className="grid grid-cols-2 gap-3">
                <button onClick={() => resolveChallenge(true)} className="py-5 rounded-2xl font-black text-xl active:scale-95 transition-all flex flex-col items-center" style={{ background: 'linear-gradient(135deg, #4dff91, #4dd9ff)' }}>
                  ✅ SIM
                  <span className="text-sm font-normal opacity-70">conseguiu!</span>
                </button>
                <button onClick={() => resolveChallenge(false)} className="py-5 rounded-2xl font-black text-xl active:scale-95 transition-all flex flex-col items-center" style={{ background: 'linear-gradient(135deg, #ff4d6b, #ff4dbe)' }}>
                  ❌ NÃO
                  <span className="text-sm font-normal opacity-70">não conseguiu</span>
                </button>
              </div>
            </div>
          );
        })()}

        {/* ════════════════════════════════════════════════════
            PHASE: scoring — show round result
        ════════════════════════════════════════════════════ */}
        {phase === 'scoring' && (() => {
          const lastRound = rounds.at(-1);
          const winner = lastRound ? teams.find((t) => t.id === lastRound.winnerId) : null;
          const winnerColor = winner ? teamColor(teams, winner.id) : '#fff';
          return (
            <div className="flex flex-col gap-4 flex-1">
              <Card glow className="text-center py-8">
                {winner ? (
                  <>
                    <div className="text-5xl mb-3">{challengeSuccess ? '🎉' : '🤔'}</div>
                    <p className="text-white/50 text-sm mb-1">{challengeSuccess ? 'Conseguiu! Ponto para:' : 'Não conseguiu! Ponto para:'}</p>
                    <h2 className="text-3xl font-black text-glow mb-1" style={{ color: winnerColor }}>{winner.name}</h2>
                    <p className="text-white/40 text-sm">{winner.score} {winner.score === 1 ? 'ponto' : 'pontos'}</p>
                  </>
                ) : (
                  <><div className="text-5xl mb-3">😅</div><h2 className="text-xl font-bold text-white/60">Rodada sem ponto</h2></>
                )}
              </Card>

              <Card>
                <h3 className="text-white/50 text-xs font-semibold uppercase tracking-wider mb-3">Placar</h3>
                <div className="space-y-2">
                  {sortedTeams.map((t, i) => {
                    const color = teamColor(teams, t.id);
                    return (
                      <div key={t.id} className="flex items-center gap-3">
                        <span className="text-white/30 text-xs w-4 text-center">{i + 1}</span>
                        <div className="w-2 h-2 rounded-full" style={{ backgroundColor: color }} />
                        <span className="text-white text-sm font-semibold flex-1 truncate">{t.name}</span>
                        <div className="flex gap-1">
                          {Array.from({ length: totalRounds }).map((_, si) => (
                            <div key={si} className="w-2 h-2 rounded-full" style={{ backgroundColor: si < t.score ? color : '#ffffff15' }} />
                          ))}
                        </div>
                        <span className="text-white/60 text-xs w-8 text-right">{t.score} pt</span>
                      </div>
                    );
                  })}
                </div>
              </Card>

              <Button size="lg" className="w-full mt-auto" onClick={nextRound} style={{ background: 'linear-gradient(135deg, #4dd9ff, #4d6fff)' }}>
                {currentRound >= totalRounds ? '🏁 Ver Resultado Final' : '➡️ Próxima Rodada'}
              </Button>
            </div>
          );
        })()}
      </div>
    </div>
  );
}
