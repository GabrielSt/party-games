import { useState, type KeyboardEvent } from 'react';
import { useNavigate } from 'react-router-dom';
import { useDuvidoStore } from '../../../store/duvidoStore';
import { Button } from '../../../components/ui/Button';
import { Card } from '../../../components/ui/Card';
import { Badge } from '../../../components/ui/Badge';

const SUGGESTED_CATEGORIES = [
  'Países', 'Frutas', 'Animais', 'Esportes',
  'Futebol', 'Filmes', 'Músicas', 'Comidas',
];
const ROUND_OPTIONS = [3, 5, 7, 10];
const TEAM_COLORS = ['#b347ff', '#4dd9ff', '#ff4dbe', '#4dff91', '#ffd94d', '#ff6b4d'];

export default function DuvidoSetup() {
  const navigate = useNavigate();
  const { teams, addTeam, removeTeam, totalRounds, setTotalRounds, setCategories, startGame } =
    useDuvidoStore();

  const [p1, setP1] = useState('');
  const [p2, setP2] = useState('');
  const [teamName, setTeamName] = useState('');
  const [selectedCategories, setSelectedCategories] = useState<string[]>(['Geral']);
  const [customCat, setCustomCat] = useState('');

  const handleAddTeam = () => {
    if (!p1.trim() || !p2.trim() || teams.length >= 6) return;
    addTeam(p1, p2, teamName || undefined);
    setP1(''); setP2(''); setTeamName('');
  };

  const handleP2KeyDown = (e: KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter') handleAddTeam();
  };

  const toggleCategory = (cat: string) => {
    setSelectedCategories((prev) => {
      if (cat === 'Geral') return ['Geral'];
      const withoutGeral = prev.filter((c) => c !== 'Geral');
      if (withoutGeral.includes(cat)) {
        const next = withoutGeral.filter((c) => c !== cat);
        return next.length === 0 ? ['Geral'] : next;
      }
      return [...withoutGeral, cat];
    });
  };

  const addCustomCat = () => {
    const trimmed = customCat.trim();
    if (!trimmed) return;
    const withoutGeral = selectedCategories.filter((c) => c !== 'Geral');
    if (!selectedCategories.includes(trimmed)) {
      setSelectedCategories([...withoutGeral, trimmed]);
    }
    setCustomCat('');
  };

  const handleStart = () => {
    if (teams.length < 2) return;
    setCategories(selectedCategories);
    startGame();
    navigate('/duvido/game');
  };

  const canStart = teams.length >= 2;

  return (
    <div className="min-h-screen px-4 py-6 relative overflow-hidden">
      <div className="absolute inset-0 pointer-events-none">
        <div className="absolute -top-32 -left-32 w-72 h-72 rounded-full bg-pink-800/20 blur-3xl" />
        <div className="absolute -bottom-32 -right-32 w-72 h-72 rounded-full bg-blue-800/20 blur-3xl" />
      </div>

      <div className="max-w-lg mx-auto relative z-10">

        {/* Header */}
        <div className="flex items-center gap-3 mb-6">
          <button
            onClick={() => navigate('/')}
            className="w-9 h-9 flex items-center justify-center rounded-xl card-glass text-white/50 hover:text-white transition-colors text-lg"
          >
            ←
          </button>
          <div>
            <h1 className="text-xl font-black text-white flex items-center gap-2" style={{ fontFamily: 'Outfit, sans-serif' }}>
              <span>🤔</span> Duvido
            </h1>
            <p className="text-white/40 text-xs">Configure as duplas</p>
          </div>
        </div>

        {/* Add Team */}
        <Card className="mb-4">
          <div className="flex items-center justify-between mb-3">
            <h2 className="text-sm font-bold text-white flex items-center gap-1.5">
              👥 Duplas
            </h2>
            <Badge label={`${teams.length}/6`} color="#4dd9ff" size="sm" />
          </div>

          {/* Players + team name inputs */}
          <div className="space-y-2 mb-3">
            <div className="flex gap-2">
              <input
                type="text"
                value={p1}
                onChange={(e) => setP1(e.target.value)}
                placeholder="Jogador 1..."
                maxLength={20}
                className="flex-1 min-w-0 bg-white/5 border border-white/15 rounded-xl px-3 py-2.5 text-white text-sm placeholder:text-white/30 focus:outline-none focus:border-cyan-500/60 transition-colors"
              />
              <input
                type="text"
                value={p2}
                onChange={(e) => setP2(e.target.value)}
                onKeyDown={handleP2KeyDown}
                placeholder="Jogador 2..."
                maxLength={20}
                className="flex-1 min-w-0 bg-white/5 border border-white/15 rounded-xl px-3 py-2.5 text-white text-sm placeholder:text-white/30 focus:outline-none focus:border-cyan-500/60 transition-colors"
              />
            </div>
            <div className="flex gap-2">
              <input
                type="text"
                value={teamName}
                onChange={(e) => setTeamName(e.target.value)}
                placeholder={`Nome da dupla (opcional, ex: "Os Campeões")`}
                maxLength={24}
                className="flex-1 min-w-0 bg-white/5 border border-white/15 rounded-xl px-3 py-2 text-white text-sm placeholder:text-white/30 focus:outline-none focus:border-cyan-500/60 transition-colors"
              />
              <Button
                size="sm"
                onClick={handleAddTeam}
                disabled={!p1.trim() || !p2.trim() || teams.length >= 6}
                className="flex-shrink-0"
                style={{ background: 'linear-gradient(135deg, #4dd9ff, #4d6fff)' }}
              >
                + Add
              </Button>
            </div>
          </div>

          {/* Team list */}
          {teams.length === 0 ? (
            <p className="text-white/30 text-xs text-center py-3">
              Adicione pelo menos 2 duplas para começar
            </p>
          ) : (
            <div className="space-y-2">
              {teams.map((t, i) => (
                <div
                  key={t.id}
                  className="flex items-center gap-3 px-3 py-2.5 rounded-xl border"
                  style={{
                    backgroundColor: `${TEAM_COLORS[i % TEAM_COLORS.length]}12`,
                    borderColor: `${TEAM_COLORS[i % TEAM_COLORS.length]}35`,
                  }}
                >
                  <div className="w-2.5 h-2.5 rounded-full flex-shrink-0" style={{ backgroundColor: TEAM_COLORS[i % TEAM_COLORS.length] }} />
                  <div className="flex-1 min-w-0">
                    <p className="text-white text-sm font-semibold truncate">{t.name}</p>
                    <p className="text-white/40 text-xs">{t.player1} & {t.player2}</p>
                  </div>
                  <button
                    onClick={() => removeTeam(t.id)}
                    className="text-white/25 hover:text-white/60 transition-colors text-sm w-6 h-6 flex items-center justify-center"
                  >
                    ✕
                  </button>
                </div>
              ))}
            </div>
          )}
        </Card>

        {/* Rounds */}
        <Card className="mb-4">
          <h2 className="text-sm font-bold text-white mb-3 flex items-center gap-1.5">
            🔄 Rodadas
          </h2>
          <div className="flex gap-2">
            {ROUND_OPTIONS.map((n) => (
              <button
                key={n}
                onClick={() => setTotalRounds(n)}
                className={`
                  flex-1 py-2.5 rounded-xl font-bold text-base transition-all duration-200
                  ${totalRounds === n
                    ? 'text-white scale-105 shadow-lg'
                    : 'card-glass text-white/60 hover:text-white'
                  }
                `}
                style={totalRounds === n ? { background: 'linear-gradient(135deg, #4dd9ff44, #4d6fff44)', border: '1px solid #4dd9ff55' } : {}}
              >
                {n}
              </button>
            ))}
          </div>
        </Card>

        {/* Categories */}
        <Card className="mb-6">
          <h2 className="text-sm font-bold text-white mb-3 flex items-center gap-1.5">
            🏷️ Categorias
          </h2>
          <div className="flex flex-wrap gap-2 mb-3">
            <button
              onClick={() => toggleCategory('Geral')}
              className={`px-3 py-1.5 rounded-full text-sm font-semibold transition-all ${selectedCategories.includes('Geral') ? 'text-white' : 'card-glass text-white/60 hover:text-white'}`}
              style={selectedCategories.includes('Geral') ? { background: 'linear-gradient(135deg, #4dd9ff, #4d6fff)' } : {}}
            >
              🎲 Geral
            </button>
            {SUGGESTED_CATEGORIES.map((cat) => (
              <button
                key={cat}
                onClick={() => toggleCategory(cat)}
                className={`px-3 py-1.5 rounded-full text-sm font-semibold transition-all ${selectedCategories.includes(cat) && !selectedCategories.includes('Geral') ? 'text-white' : 'card-glass text-white/60 hover:text-white'}`}
                style={selectedCategories.includes(cat) && !selectedCategories.includes('Geral') ? { background: 'linear-gradient(135deg, #4dd9ff, #4d6fff)' } : {}}
              >
                {cat}
              </button>
            ))}
          </div>
          <div className="flex gap-2">
            <input
              type="text"
              value={customCat}
              onChange={(e) => setCustomCat(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && addCustomCat()}
              placeholder="Categoria personalizada..."
              maxLength={30}
              className="flex-1 min-w-0 bg-white/5 border border-white/15 rounded-xl px-3 py-2 text-white text-sm placeholder:text-white/30 focus:outline-none focus:border-cyan-500/60 transition-colors"
            />
            <Button size="sm" variant="secondary" onClick={addCustomCat} className="flex-shrink-0">
              + Add
            </Button>
          </div>
          {!selectedCategories.includes('Geral') && selectedCategories.length > 0 && (
            <div className="mt-3 flex flex-wrap gap-1.5">
              {selectedCategories.map((c) => (
                <Badge key={c} label={c} color="#4dd9ff" size="sm" />
              ))}
            </div>
          )}
        </Card>

        {/* Start */}
        <Button
          size="lg"
          className="w-full"
          disabled={!canStart}
          onClick={handleStart}
          style={{ background: canStart ? 'linear-gradient(135deg, #4dd9ff, #4d6fff)' : undefined }}
        >
          {canStart ? '🚀 Começar Duvido!' : 'Mínimo 2 duplas'}
        </Button>
      </div>
    </div>
  );
}
