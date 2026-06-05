import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import Home from './pages/Home';
import Setup from './pages/Setup';
import Game from './pages/Game';
import Scoreboard from './pages/Scoreboard';
import DuvidoSetup from './pages/Duvido/Setup';
import DuvidoGame from './pages/Duvido/Game';
import DuvidoScoreboard from './pages/Duvido/Scoreboard';

export default function App() {
  return (
    <BrowserRouter>
      <Routes>
        {/* Palpite */}
        <Route path="/" element={<Home />} />
        <Route path="/setup" element={<Setup />} />
        <Route path="/game" element={<Game />} />
        <Route path="/scoreboard" element={<Scoreboard />} />

        {/* Duvido */}
        <Route path="/duvido/setup" element={<DuvidoSetup />} />
        <Route path="/duvido/game" element={<DuvidoGame />} />
        <Route path="/duvido/scoreboard" element={<DuvidoScoreboard />} />

        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </BrowserRouter>
  );
}
