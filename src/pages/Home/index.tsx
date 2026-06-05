import { useNavigate } from 'react-router-dom';
import { Button } from '../../components/ui/Button';

const GAMES = [
  {
    id: 'palpite',
    name: 'Palpite',
    emoji: '🎯',
    description:
      'A IA gera um contexto curioso e uma pergunta numérica. Quem chegar mais perto da resposta real ganha o ponto!',
    color: '#b347ff',
    available: true,
    path: '/setup',
  },
  {
    id: 'duvido',
    name: 'Duvido',
    emoji: '🤔',
    description:
      'Duplas se enfrentam em um leilão! Um lança, o outro duvida — o parceiro tem 1 minuto para provar que consegue.',
    color: '#4dd9ff',
    available: true,
    path: '/duvido/setup',
  },
  {
    id: 'coming-soon',
    name: 'Em breve...',
    emoji: '🎭',
    description: 'Mais jogos chegando em breve.',
    color: '#ff4dbe',
    available: false,
    path: '/',
  },
];

export default function Home() {
  const navigate = useNavigate();

  return (
    <div className="min-h-screen flex flex-col items-center justify-center px-4 py-10 relative overflow-hidden">
      {/* Background */}
      <div className="absolute inset-0 overflow-hidden pointer-events-none">
        <div className="absolute -top-40 -left-40 w-80 h-80 rounded-full bg-purple-700/20 blur-3xl" />
        <div className="absolute -bottom-40 -right-40 w-80 h-80 rounded-full bg-violet-700/20 blur-3xl" />
      </div>

      {/* Header */}
      <div className="text-center mb-10 relative z-10">
        <div className="text-5xl mb-3 animate-float">🎮</div>
        <h1
          className="text-4xl md:text-5xl font-black mb-3 text-transparent bg-clip-text"
          style={{
            backgroundImage: 'linear-gradient(135deg, #b347ff 0%, #4dd9ff 100%)',
            fontFamily: 'Outfit, sans-serif',
          }}
        >
          Party Games
        </h1>
        <p className="text-white/50 text-sm max-w-xs mx-auto leading-relaxed">
          Jogos de grupo com temas gerados por IA. Diversão garantida!
        </p>
      </div>

      {/* Game Cards */}
      <div className="w-full max-w-md relative z-10 space-y-3 md:max-w-4xl md:space-y-0 md:grid md:grid-cols-3 md:gap-5">
        {GAMES.map((game) => (
          <div
            key={game.id}
            className={`
              card-glass rounded-2xl p-5 flex gap-4 items-start
              md:flex-col md:items-center md:text-center md:p-7
              transition-all duration-200
              ${game.available
                ? 'cursor-pointer active:scale-95 md:hover:scale-105'
                : 'opacity-40 cursor-not-allowed'
              }
            `}
            style={game.available ? { borderColor: `${game.color}30` } : {}}
            onClick={() => game.available && navigate(game.path)}
          >
            <div className="text-4xl md:text-5xl md:mb-3 flex-shrink-0">{game.emoji}</div>
            <div className="flex-1 md:flex md:flex-col md:items-center">
              <h2
                className="text-lg font-bold mb-1 md:text-xl md:mb-2"
                style={{ color: game.available ? game.color : '#ffffff55' }}
              >
                {game.name}
              </h2>
              <p className="text-white/55 text-sm leading-relaxed md:mb-5">{game.description}</p>
              {game.available && (
                <div className="hidden md:block w-full">
                  <Button
                    variant="primary"
                    size="md"
                    className="w-full mt-4"
                    style={{ background: `linear-gradient(135deg, ${game.color}, ${game.color}88)` }}
                    onClick={() => navigate(game.path)}
                  >
                    Jogar agora
                  </Button>
                </div>
              )}
            </div>
            {game.available && (
              <div className="md:hidden flex items-center self-center">
                <span className="text-white/30 text-lg">›</span>
              </div>
            )}
          </div>
        ))}
      </div>

      <p className="mt-10 text-white/20 text-xs relative z-10">
        Powered by Groq · Llama 4
      </p>
    </div>
  );
}
