import { useState, type KeyboardEvent } from 'react';
import { useNavigate } from 'react-router-dom';
import { useGameStore } from '../../store/gameStore';
import { Button } from '../../components/ui/Button';
import { Card } from '../../components/ui/Card';
import { Badge } from '../../components/ui/Badge';

const SUGGESTED_CATEGORIES = [
  'Animais', 'Música', 'Esportes', 'Geografia',
  'Gastronomia', 'História', 'Ciência', 'Cinema',
];

const ROUND_OPTIONS = [3, 5, 7, 10];

const PLAYER_COLORS = [
  '#b347ff', '#4dd9ff', '#ff4dbe', '#4dff91',
  '#ffd94d', '#ff6b4d', '#4dffee', '#ff4d6b',
];

export default function Setup() {
  const navigate = useNavigate();
  const { players, addPlayer, removePlayer, totalRounds, setTotalRounds, setCategories, startGame } =
    useGameStore();

  const [nameInput, setNameInput] = useState('');
  const [selectedCategories, setSelectedCategories] = useState<string[]>(['Geral']);
  const [customCatInput, setCustomCatInput] = useState('');

  const handleAddPlayer = () => {
    const trimmed = nameInput.trim();
    if (!trimmed || players.length >= 8) return;
    addPlayer(trimmed);
    setNameInput('');
  };

  const handleKeyDown = (e: KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter') handleAddPlayer();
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

  const addCustomCategory = () => {
    const trimmed = customCatInput.trim();
    if (!trimmed) return;
    const withoutGeral = selectedCategories.filter((c) => c !== 'Geral');
    if (!selectedCategories.includes(trimmed)) {
      setSelectedCategories([...withoutGeral, trimmed]);
    }
    setCustomCatInput('');
  };

  const handleCustomKeyDown = (e: KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter') addCustomCategory();
  };

  const handleStart = () => {
    if (players.length < 2) return;
    setCategories(selectedCategories);
    startGame();
    navigate('/game');
  };

  const canStart = players.length >= 2;

  return (
    <div className="min-h-screen px-4 py-6 relative overflow-hidden">
      <div className="absolute inset-0 pointer-events-none">
        <div className="absolute -top-32 -right-32 w-72 h-72 rounded-full bg-purple-800/20 blur-3xl" />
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
              <span>🎯</span> Palpite
            </h1>
            <p className="text-white/40 text-xs">Configure sua partida</p>
          </div>
        </div>

        {/* Players */}
        <Card className="mb-4">
          <div className="flex items-center justify-between mb-3">
            <h2 className="text-sm font-bold text-white flex items-center gap-1.5">
              👥 Jogadores
            </h2>
            <Badge label={`${players.length}/8`} color="#b347ff" size="sm" />
          </div>

          <div className="flex gap-2 mb-3">
            <input
              type="text"
              value={nameInput}
              onChange={(e) => setNameInput(e.target.value)}
              onKeyDown={handleKeyDown}
              placeholder="Nome do jogador..."
              maxLength={20}
              className="flex-1 min-w-0 bg-white/5 border border-white/15 rounded-xl px-3 py-2.5 text-white text-sm placeholder:text-white/30 focus:outline-none focus:border-purple-500/60 transition-colors"
            />
            <Button
              size="sm"
              onClick={handleAddPlayer}
              disabled={!nameInput.trim() || players.length >= 8}
              className="flex-shrink-0"
            >
              + Add
            </Button>
          </div>

          {players.length === 0 ? (
            <p className="text-white/30 text-xs text-center py-3">
              Adicione pelo menos 2 jogadores
            </p>
          ) : (
            <div className="flex flex-wrap gap-2">
              {players.map((p, i) => (
                <div
                  key={p.id}
                  className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl border"
                  style={{
                    backgroundColor: `${PLAYER_COLORS[i % PLAYER_COLORS.length]}15`,
                    borderColor: `${PLAYER_COLORS[i % PLAYER_COLORS.length]}40`,
                  }}
                >
                  <div
                    className="w-1.5 h-1.5 rounded-full"
                    style={{ backgroundColor: PLAYER_COLORS[i % PLAYER_COLORS.length] }}
                  />
                  <span className="text-white text-sm font-medium">{p.name}</span>
                  <button
                    onClick={() => removePlayer(p.id)}
                    className="text-white/30 hover:text-white/70 transition-colors text-xs ml-0.5 w-4 h-4 flex items-center justify-center"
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
                    ? 'bg-gradient-to-b from-purple-600 to-violet-700 text-white shadow-lg shadow-purple-900/40 scale-105'
                    : 'card-glass text-white/60 hover:text-white'
                  }
                `}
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
              className={`
                px-3 py-1.5 rounded-full text-sm font-semibold transition-all duration-200
                ${selectedCategories.includes('Geral')
                  ? 'bg-purple-600 text-white'
                  : 'card-glass text-white/60 hover:text-white'
                }
              `}
            >
              🎲 Geral
            </button>
            {SUGGESTED_CATEGORIES.map((cat) => (
              <button
                key={cat}
                onClick={() => toggleCategory(cat)}
                className={`
                  px-3 py-1.5 rounded-full text-sm font-semibold transition-all duration-200
                  ${selectedCategories.includes(cat) && !selectedCategories.includes('Geral')
                    ? 'bg-purple-600 text-white'
                    : 'card-glass text-white/60 hover:text-white'
                  }
                `}
              >
                {cat}
              </button>
            ))}
          </div>

          <div className="flex gap-2">
            <input
              type="text"
              value={customCatInput}
              onChange={(e) => setCustomCatInput(e.target.value)}
              onKeyDown={handleCustomKeyDown}
              placeholder="Categoria personalizada..."
              maxLength={30}
              className="flex-1 min-w-0 bg-white/5 border border-white/15 rounded-xl px-3 py-2 text-white text-sm placeholder:text-white/30 focus:outline-none focus:border-purple-500/60 transition-colors"
            />
            <Button size="sm" variant="secondary" onClick={addCustomCategory} className="flex-shrink-0">
              + Add
            </Button>
          </div>

          {!selectedCategories.includes('Geral') && selectedCategories.length > 0 && (
            <div className="mt-3 flex flex-wrap gap-1.5">
              {selectedCategories.map((c) => (
                <Badge key={c} label={c} color="#b347ff" size="sm" />
              ))}
            </div>
          )}
        </Card>

        {/* Start Button */}
        <Button
          variant="primary"
          size="lg"
          className={`w-full ${canStart ? 'animate-pulse-glow' : ''}`}
          disabled={!canStart}
          onClick={handleStart}
        >
          {canStart ? '🚀 Começar Jogo!' : 'Mínimo 2 jogadores'}
        </Button>
      </div>
    </div>
  );
}
