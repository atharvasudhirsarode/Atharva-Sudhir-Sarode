/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect, useCallback, useRef } from 'react';
import { Play, Pause, SkipBack, SkipForward, Music, Trophy, Gamepad2, Volume2 } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { Track, Point, Direction } from './types';

const DUMMY_TRACKS: Track[] = [
  {
    id: 1,
    title: "Neon Horizon",
    artist: "SynthWave AI",
    url: "https://www.soundhelix.com/examples/mp3/SoundHelix-Song-1.mp3",
    cover: "https://picsum.photos/seed/neon1/400/400"
  },
  {
    id: 2,
    title: "Cyber Pulse",
    artist: "Digital Dreams",
    url: "https://www.soundhelix.com/examples/mp3/SoundHelix-Song-2.mp3",
    cover: "https://picsum.photos/seed/neon2/400/400"
  },
  {
    id: 3,
    title: "Midnight Grid",
    artist: "Retro Future",
    url: "https://www.soundhelix.com/examples/mp3/SoundHelix-Song-3.mp3",
    cover: "https://picsum.photos/seed/neon3/400/400"
  }
];

const GRID_SIZE = 20;
const INITIAL_SNAKE: Point[] = [{ x: 10, y: 10 }, { x: 10, y: 11 }, { x: 10, y: 12 }];
const INITIAL_DIRECTION: Direction = 'UP';
const GAME_SPEED = 150;

export default function App() {
  // Music Player State
  const [currentTrackIndex, setCurrentTrackIndex] = useState(0);
  const [isPlaying, setIsPlaying] = useState(false);
  const audioRef = useRef<HTMLAudioElement | null>(null);

  // Snake Game State
  const [snake, setSnake] = useState<Point[]>(INITIAL_SNAKE);
  const [food, setFood] = useState<Point>({ x: 5, y: 5 });
  const [direction, setDirection] = useState<Direction>(INITIAL_DIRECTION);
  const [isGameOver, setIsGameOver] = useState(false);
  const [score, setScore] = useState(0);
  const [highScore, setHighScore] = useState(0);
  const [isGameRunning, setIsGameRunning] = useState(false);
  const gameLoopRef = useRef<number | null>(null);
  const lastUpdateRef = useRef<number>(0);

  const currentTrack = DUMMY_TRACKS[currentTrackIndex];

  // Music Controls
  const togglePlay = () => {
    if (audioRef.current) {
      if (isPlaying) {
        audioRef.current.pause();
      } else {
        audioRef.current.play();
      }
      setIsPlaying(!isPlaying);
    }
  };

  const skipForward = () => {
    setCurrentTrackIndex((prev) => (prev + 1) % DUMMY_TRACKS.length);
    setIsPlaying(true);
  };

  const skipBackward = () => {
    setCurrentTrackIndex((prev) => (prev - 1 + DUMMY_TRACKS.length) % DUMMY_TRACKS.length);
    setIsPlaying(true);
  };

  useEffect(() => {
    if (audioRef.current && isPlaying) {
      audioRef.current.play().catch(() => setIsPlaying(false));
    }
  }, [currentTrackIndex]);

  // Snake Game Logic
  const generateFood = useCallback((currentSnake: Point[]) => {
    let newFood: Point;
    do {
      newFood = {
        x: Math.floor(Math.random() * GRID_SIZE),
        y: Math.floor(Math.random() * GRID_SIZE)
      };
    } while (currentSnake.some(segment => segment.x === newFood.x && segment.y === newFood.y));
    return newFood;
  }, []);

  const resetGame = () => {
    setSnake(INITIAL_SNAKE);
    setDirection(INITIAL_DIRECTION);
    setScore(0);
    setIsGameOver(false);
    setFood(generateFood(INITIAL_SNAKE));
    setIsGameRunning(true);
  };

  const moveSnake = useCallback(() => {
    setSnake((prevSnake) => {
      const head = prevSnake[0];
      const newHead = { ...head };

      switch (direction) {
        case 'UP': newHead.y -= 1; break;
        case 'DOWN': newHead.y += 1; break;
        case 'LEFT': newHead.x -= 1; break;
        case 'RIGHT': newHead.x += 1; break;
      }

      // Check collisions
      if (
        newHead.x < 0 || newHead.x >= GRID_SIZE ||
        newHead.y < 0 || newHead.y >= GRID_SIZE ||
        prevSnake.some(segment => segment.x === newHead.x && segment.y === newHead.y)
      ) {
        setIsGameOver(true);
        setIsGameRunning(false);
        return prevSnake;
      }

      const newSnake = [newHead, ...prevSnake];

      // Check food
      if (newHead.x === food.x && newHead.y === food.y) {
        setScore(s => s + 10);
        setFood(generateFood(newSnake));
      } else {
        newSnake.pop();
      }

      return newSnake;
    });
  }, [direction, food, generateFood]);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      switch (e.key) {
        case 'ArrowUp': if (direction !== 'DOWN') setDirection('UP'); break;
        case 'ArrowDown': if (direction !== 'UP') setDirection('DOWN'); break;
        case 'ArrowLeft': if (direction !== 'RIGHT') setDirection('LEFT'); break;
        case 'ArrowRight': if (direction !== 'LEFT') setDirection('RIGHT'); break;
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [direction]);

  const gameLoop = useCallback((timestamp: number) => {
    if (!isGameRunning) return;

    if (timestamp - lastUpdateRef.current > GAME_SPEED) {
      moveSnake();
      lastUpdateRef.current = timestamp;
    }
    gameLoopRef.current = requestAnimationFrame(gameLoop);
  }, [isGameRunning, moveSnake]);

  useEffect(() => {
    if (isGameRunning) {
      gameLoopRef.current = requestAnimationFrame(gameLoop);
    } else if (gameLoopRef.current) {
      cancelAnimationFrame(gameLoopRef.current);
    }
    return () => {
      if (gameLoopRef.current) cancelAnimationFrame(gameLoopRef.current);
    };
  }, [isGameRunning, gameLoop]);

  useEffect(() => {
    if (score > highScore) setHighScore(score);
  }, [score, highScore]);

  return (
    <div className="min-h-screen bg-[#050505] text-white font-sans selection:bg-cyan-500/30 overflow-hidden flex flex-col md:flex-row">
      {/* Background Ambient Glow */}
      <div className="fixed inset-0 pointer-events-none overflow-hidden">
        <div className="absolute top-[-10%] left-[-10%] w-[40%] h-[40%] bg-cyan-500/10 blur-[120px] rounded-full" />
        <div className="absolute bottom-[-10%] right-[-10%] w-[40%] h-[40%] bg-fuchsia-500/10 blur-[120px] rounded-full" />
      </div>

      {/* Music Player Sidebar */}
      <aside className="w-full md:w-80 bg-black/40 backdrop-blur-xl border-b md:border-b-0 md:border-r border-white/10 p-6 flex flex-col z-10">
        <div className="flex items-center gap-3 mb-8">
          <div className="p-2 bg-cyan-500/20 rounded-lg">
            <Music className="w-6 h-6 text-cyan-400" />
          </div>
          <h1 className="text-xl font-bold tracking-tight bg-gradient-to-r from-cyan-400 to-fuchsia-400 bg-clip-text text-transparent">
            NEON BEATS
          </h1>
        </div>

        <div className="flex-1 space-y-8">
          {/* Album Art */}
          <motion.div 
            key={currentTrack.id}
            initial={{ opacity: 0, scale: 0.9 }}
            animate={{ opacity: 1, scale: 1 }}
            className="relative aspect-square rounded-2xl overflow-hidden shadow-2xl shadow-cyan-500/10 group"
          >
            <img 
              src={currentTrack.cover} 
              alt={currentTrack.title}
              className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-110"
              referrerPolicy="no-referrer"
            />
            <div className={`absolute inset-0 bg-black/40 flex items-center justify-center transition-opacity ${isPlaying ? 'opacity-0' : 'opacity-100'}`}>
              <Play className="w-12 h-12 text-white/80" />
            </div>
          </motion.div>

          {/* Track Info */}
          <div className="space-y-1">
            <h2 className="text-xl font-semibold truncate">{currentTrack.title}</h2>
            <p className="text-white/50 text-sm">{currentTrack.artist}</p>
          </div>

          {/* Controls */}
          <div className="flex items-center justify-between px-4">
            <button 
              onClick={skipBackward}
              className="p-2 hover:text-cyan-400 transition-colors"
            >
              <SkipBack className="w-6 h-6" />
            </button>
            <button 
              onClick={togglePlay}
              className="w-14 h-14 bg-white text-black rounded-full flex items-center justify-center hover:scale-105 transition-transform shadow-lg shadow-white/10"
            >
              {isPlaying ? <Pause className="w-6 h-6" /> : <Play className="w-6 h-6 ml-1" />}
            </button>
            <button 
              onClick={skipForward}
              className="p-2 hover:text-cyan-400 transition-colors"
            >
              <SkipForward className="w-6 h-6" />
            </button>
          </div>

          {/* Hidden Audio Element */}
          <audio 
            ref={audioRef}
            src={currentTrack.url}
            onEnded={skipForward}
          />

          {/* Visualizer Mockup */}
          <div className="flex items-end gap-1 h-12 px-2">
            {[...Array(12)].map((_, i) => (
              <motion.div
                key={i}
                animate={{ 
                  height: isPlaying ? [10, 40, 20, 48, 15][i % 5] : 4 
                }}
                transition={{ 
                  repeat: Infinity, 
                  duration: 0.5 + Math.random() * 0.5,
                  ease: "easeInOut"
                }}
                className="flex-1 bg-gradient-to-t from-cyan-500 to-fuchsia-500 rounded-full opacity-50"
              />
            ))}
          </div>
        </div>
      </aside>

      {/* Main Game Area */}
      <main className="flex-1 relative flex flex-col items-center justify-center p-4 md:p-12 z-10">
        {/* Game Header */}
        <div className="w-full max-w-[500px] flex justify-between items-end mb-6">
          <div className="space-y-1">
            <div className="flex items-center gap-2 text-fuchsia-400 text-sm font-bold uppercase tracking-widest">
              <Gamepad2 className="w-4 h-4" />
              Live Game
            </div>
            <div className="text-4xl font-black tracking-tighter">SNAKE.IO</div>
          </div>
          <div className="flex gap-6">
            <div className="text-right">
              <div className="text-[10px] uppercase text-white/40 font-bold tracking-widest">Score</div>
              <div className="text-2xl font-mono text-cyan-400">{score.toString().padStart(4, '0')}</div>
            </div>
            <div className="text-right">
              <div className="text-[10px] uppercase text-white/40 font-bold tracking-widest">High</div>
              <div className="text-2xl font-mono text-fuchsia-400">{highScore.toString().padStart(4, '0')}</div>
            </div>
          </div>
        </div>

        {/* Game Window */}
        <div className="relative group">
          {/* Neon Border Effect */}
          <div className="absolute -inset-1 bg-gradient-to-r from-cyan-500 to-fuchsia-500 rounded-xl blur opacity-25 group-hover:opacity-50 transition duration-1000 group-hover:duration-200"></div>
          
          <div 
            className="relative w-full max-w-[500px] aspect-square bg-[#0a0a0a] rounded-lg border border-white/10 overflow-hidden shadow-2xl"
            style={{ 
              display: 'grid', 
              gridTemplateColumns: `repeat(${GRID_SIZE}, 1fr)`,
              gridTemplateRows: `repeat(${GRID_SIZE}, 1fr)`,
              width: 'min(90vw, 500px)',
              height: 'min(90vw, 500px)'
            }}
          >
            {/* Grid Background */}
            <div className="absolute inset-0 opacity-[0.03] pointer-events-none" 
              style={{ 
                backgroundImage: 'radial-gradient(circle, white 1px, transparent 1px)',
                backgroundSize: '25px 25px'
              }} 
            />

            {/* Snake Body */}
            {snake.map((segment, i) => (
              <motion.div
                key={`${segment.x}-${segment.y}-${i}`}
                initial={false}
                animate={{ scale: 1 }}
                className={`rounded-sm ${i === 0 ? 'bg-cyan-400 shadow-[0_0_10px_rgba(34,211,238,0.8)] z-10' : 'bg-cyan-600/60'}`}
                style={{
                  gridColumnStart: segment.x + 1,
                  gridRowStart: segment.y + 1,
                }}
              />
            ))}

            {/* Food */}
            <motion.div
              animate={{ 
                scale: [1, 1.2, 1],
                opacity: [0.8, 1, 0.8]
              }}
              transition={{ repeat: Infinity, duration: 1 }}
              className="bg-fuchsia-500 rounded-full shadow-[0_0_15px_rgba(217,70,239,0.8)]"
              style={{
                gridColumnStart: food.x + 1,
                gridRowStart: food.y + 1,
              }}
            />

            {/* Overlays */}
            <AnimatePresence>
              {!isGameRunning && (
                <motion.div 
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                  className="absolute inset-0 bg-black/80 backdrop-blur-sm flex flex-col items-center justify-center p-8 text-center z-20"
                >
                  {isGameOver ? (
                    <>
                      <Trophy className="w-16 h-16 text-fuchsia-400 mb-4" />
                      <h2 className="text-3xl font-bold mb-2">GAME OVER</h2>
                      <p className="text-white/60 mb-8">You scored {score} points!</p>
                    </>
                  ) : (
                    <>
                      <Gamepad2 className="w-16 h-16 text-cyan-400 mb-4" />
                      <h2 className="text-3xl font-bold mb-2">READY?</h2>
                      <p className="text-white/60 mb-8">Use arrow keys to control the snake.</p>
                    </>
                  )}
                  <button
                    onClick={resetGame}
                    className="px-8 py-3 bg-gradient-to-r from-cyan-500 to-fuchsia-500 rounded-full font-bold text-lg hover:scale-105 transition-transform shadow-lg shadow-cyan-500/20"
                  >
                    {isGameOver ? 'TRY AGAIN' : 'START GAME'}
                  </button>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        </div>

        {/* Instructions */}
        <div className="mt-8 flex gap-8 text-[10px] uppercase tracking-[0.2em] text-white/30 font-bold">
          <div className="flex items-center gap-2">
            <div className="w-3 h-3 border border-white/20 rounded flex items-center justify-center">↑</div>
            Move Up
          </div>
          <div className="flex items-center gap-2">
            <div className="w-3 h-3 border border-white/20 rounded flex items-center justify-center">↓</div>
            Move Down
          </div>
          <div className="flex items-center gap-2">
            <div className="w-3 h-3 border border-white/20 rounded flex items-center justify-center">←</div>
            Move Left
          </div>
          <div className="flex items-center gap-2">
            <div className="w-3 h-3 border border-white/20 rounded flex items-center justify-center">→</div>
            Move Right
          </div>
        </div>
      </main>

      {/* Mobile Music Bar (Visible only on small screens) */}
      <div className="md:hidden fixed bottom-0 left-0 right-0 bg-black/80 backdrop-blur-xl border-t border-white/10 p-4 flex items-center justify-between z-50">
        <div className="flex items-center gap-3 overflow-hidden">
          <img src={currentTrack.cover} alt="" className="w-10 h-10 rounded object-cover" referrerPolicy="no-referrer" />
          <div className="overflow-hidden">
            <div className="text-sm font-bold truncate">{currentTrack.title}</div>
            <div className="text-[10px] text-white/40 truncate">{currentTrack.artist}</div>
          </div>
        </div>
        <div className="flex items-center gap-4">
          <button onClick={skipBackward}><SkipBack className="w-5 h-5" /></button>
          <button onClick={togglePlay} className="w-10 h-10 bg-white text-black rounded-full flex items-center justify-center">
            {isPlaying ? <Pause className="w-5 h-5" /> : <Play className="w-5 h-5 ml-0.5" />}
          </button>
          <button onClick={skipForward}><SkipForward className="w-5 h-5" /></button>
        </div>
      </div>
    </div>
  );
}
