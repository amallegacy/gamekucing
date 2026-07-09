import { useState, useEffect, useCallback } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  Volume2, 
  Mic, 
  Trophy, 
  Play, 
  RotateCcw, 
  Settings, 
  Sparkles, 
  VolumeX,
  Cat,
  Gamepad2,
  MicOff,
  CheckCircle2
} from 'lucide-react';
import { GameState, ControlMode, Language, CalibrationSettings } from './types';
import { useAudioControl } from './hooks/useAudioControl';
import { GameCanvas } from './components/GameCanvas';
import { GameControls } from './components/GameControls';
import { playGameOverSound } from './utils/sound';

export default function App() {
  const [gameState, setGameState] = useState<GameState>('START');
  const [controlMode, setControlMode] = useState<ControlMode>('VOLUME');
  const [activeLanguage, setActiveLanguage] = useState<Language>('ms');
  const [catSkin, setCatSkin] = useState<string>('oyen');
  const [calibration, setCalibration] = useState<CalibrationSettings>({
    walkThreshold: 12,
    jumpThreshold: 40,
    sensitivity: 5
  });

  const [currentScore, setCurrentScore] = useState<number>(0);
  const [highScore, setHighScore] = useState<number>(0);
  const [isMuted, setIsMuted] = useState<boolean>(false);
  const [showNewHighScoreAnimation, setShowNewHighScoreAnimation] = useState<boolean>(false);

  // Use Custom Hook for Real Mic & Voice inputs
  const {
    volume,
    permissionGranted,
    requestPermission,
    currentSpeechCommand,
    clearSpeechCommand,
    isSpeechSupported,
    isSpeechActive,
    startSpeech,
    stopSpeech,
    audioError
  } = useAudioControl();

  const isMalay = activeLanguage === 'ms';

  // Load High Score from LocalStorage on mount
  useEffect(() => {
    const savedHighScore = localStorage.getItem('meow_run_high_score');
    if (savedHighScore) {
      setHighScore(parseInt(savedHighScore, 10));
    }
    
    const savedMute = localStorage.getItem('meow_run_muted');
    if (savedMute) {
      setIsMuted(savedMute === 'true');
    }

    const savedSkin = localStorage.getItem('meow_run_cat_skin');
    if (savedSkin) {
      setCatSkin(savedSkin);
    }
  }, []);

  // Save skin preferences
  const handleSetCatSkin = (skin: string) => {
    setCatSkin(skin);
    localStorage.setItem('meow_run_cat_skin', skin);
  };

  // Sync speech recognition status with game state
  useEffect(() => {
    if (gameState === 'PLAYING' && controlMode === 'SPEECH' && permissionGranted) {
      startSpeech(activeLanguage);
    } else {
      stopSpeech();
    }
  }, [gameState, controlMode, permissionGranted, startSpeech, stopSpeech, activeLanguage]);

  // Handle game start trigger
  const handlePlayGame = async () => {
    // 1. Request microphone permission
    let micOk = permissionGranted;
    if (!micOk) {
      micOk = await requestPermission();
    }

    if (micOk) {
      // 2. Set states to begin
      setCurrentScore(0);
      setShowNewHighScoreAnimation(false);
      setGameState('PLAYING');
    }
  };

  // Handle score change from Canvas
  const handleScoreChange = useCallback((score: number) => {
    setCurrentScore(score);
    if (score > highScore) {
      setHighScore(score);
      localStorage.setItem('meow_run_high_score', score.toString());
    }
  }, [highScore]);

  // Handle game over trigger
  const handleGameOver = useCallback((finalScore: number) => {
    setGameState('GAMEOVER');
    if (!isMuted) {
      playGameOverSound();
    }

    if (finalScore > highScore) {
      setShowNewHighScoreAnimation(true);
      setHighScore(finalScore);
      localStorage.setItem('meow_run_high_score', finalScore.toString());
    }
  }, [highScore, isMuted]);

  // Toggle Mute setting
  const toggleMute = () => {
    const nextMute = !isMuted;
    setIsMuted(nextMute);
    localStorage.setItem('meow_run_muted', nextMute.toString());
  };

  return (
    <div id="app-root-container" className="min-h-screen bg-slate-50 text-slate-800 font-sans pb-12 flex flex-col items-center">
      
      {/* HEADER SECTION */}
      <header id="app-main-header" className="w-full max-w-6xl mx-auto px-4 pt-6 pb-4 flex flex-col md:flex-row items-center justify-between gap-4 border-b border-slate-200/60 select-none">
        <div className="flex items-center gap-3">
          <div className="w-12 h-12 bg-gradient-to-tr from-orange-500 to-amber-400 rounded-2xl flex items-center justify-center shadow-md border-2 border-white animate-bounce-slow">
            <Cat className="w-7 h-7 text-white" />
          </div>
          <div>
            <h1 className="text-2xl font-black tracking-tight text-slate-950 flex items-center gap-1.5 font-sans uppercase">
              MEOW RUN
            </h1>
            <p className="text-xs text-slate-500 font-medium font-sans">
              {isMalay 
                ? 'Permainan Kucing Interaktif Kawalan Suara' 
                : 'Interactive Voice-Controlled Cat Runner Game'}
            </p>
          </div>
        </div>

        {/* Global Control Bar */}
        <div className="flex items-center gap-2">
          {/* Mute button */}
          <button
            id="btn-toggle-mute"
            onClick={toggleMute}
            className={`p-2.5 rounded-xl border transition-all ${
              isMuted 
                ? 'bg-red-50 text-red-600 border-red-200 hover:bg-red-100' 
                : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-100'
            }`}
            title={isMalay ? (isMuted ? 'Buka Suara' : 'Senyap') : (isMuted ? 'Unmute' : 'Mute')}
          >
            {isMuted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
          </button>

          {/* Language selector */}
          <div className="flex bg-slate-200/80 p-1 rounded-xl border border-slate-200">
            <button
              id="btn-lang-ms"
              onClick={() => setActiveLanguage('ms')}
              className={`px-3 py-1.5 text-xs font-bold rounded-lg transition-all ${
                activeLanguage === 'ms' 
                  ? 'bg-white text-orange-600 shadow-sm' 
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              MY 🇲🇾
            </button>
            <button
              id="btn-lang-en"
              onClick={() => setActiveLanguage('en')}
              className={`px-3 py-1.5 text-xs font-bold rounded-lg transition-all ${
                activeLanguage === 'en' 
                  ? 'bg-white text-orange-600 shadow-sm' 
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              EN 🇺🇸
            </button>
          </div>
        </div>
      </header>

      {/* MAIN LAYOUT CONTAINER */}
      <main id="app-main-content" className="w-full max-w-4xl px-4 mt-6 flex flex-col items-center">
        
        <AnimatePresence mode="wait">
          {/* START SCREEN */}
          {gameState === 'START' && (
            <motion.div
              key="start-screen"
              initial={{ opacity: 0, y: 15 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -15 }}
              transition={{ duration: 0.3 }}
              id="start-panel"
              className="w-full bg-white rounded-3xl p-8 border border-slate-100 shadow-lg flex flex-col items-center text-center gap-6"
            >
              {/* High score badge */}
              <div className="flex items-center gap-2 px-4 py-2 bg-amber-50 text-amber-700 rounded-full border border-amber-200 text-xs font-bold">
                <Trophy className="w-4 h-4 text-amber-500 fill-amber-300 animate-pulse" />
                <span>
                  {isMalay ? 'REKOD TERTINGGI:' : 'HIGH SCORE:'} {highScore} Pts
                </span>
              </div>

              {/* Central Illustration / Skin Display */}
              <div className="relative w-48 h-48 rounded-full bg-gradient-to-b from-orange-50 to-amber-50/50 border border-orange-100 flex items-center justify-center overflow-hidden shadow-inner">
                {/* Cat head drawn or beautiful emoji */}
                <div className="text-8xl select-none animate-bounce-slow">
                  {catSkin === 'oyen' ? '🐱' : catSkin === 'tuxedo' ? '🐈‍⬛' : catSkin === 'calico' ? '😻' : '😸'}
                </div>
                
                {/* Visual sparkles */}
                <div className="absolute top-8 left-8 text-xl animate-pulse">✨</div>
                <div className="absolute bottom-8 right-8 text-xl animate-pulse">🌟</div>
              </div>

              {/* Title and Descriptions */}
              <div className="flex flex-col gap-2 max-w-md">
                <h2 className="text-3xl font-black text-slate-950 uppercase tracking-tight">
                  {isMalay ? 'MEOW RUN!' : 'MEOW RUN!'}
                </h2>
                <p className="text-sm text-slate-600 leading-relaxed">
                  {isMalay 
                    ? 'Jerit "MEOW!" untuk melompat atau bercakap untuk menggerakkan kucing comel anda mengelak rintangan secara masa nyata!' 
                    : 'Shout "MEOW!" to jump or speak into your microphone to guide your lovely cat past obstacles in real-time!'}
                </p>
              </div>

              {/* Play Button Trigger */}
              <button
                id="btn-start-game"
                onClick={handlePlayGame}
                className="group flex items-center gap-3 bg-gradient-to-r from-orange-500 to-amber-500 hover:from-orange-600 hover:to-amber-600 text-white font-black px-8 py-4 rounded-2xl shadow-xl hover:shadow-orange-200/80 transition-all hover:scale-105 active:scale-95 text-lg"
              >
                <Play className="w-6 h-6 fill-white" />
                <span>{isMalay ? 'MULAKAN PERMAINAN' : 'START GAME'}</span>
              </button>

              {/* Calibration alert */}
              {!permissionGranted && (
                <p className="text-[11px] text-slate-400 flex items-center gap-1.5 bg-slate-50 px-3 py-1.5 rounded-lg border border-slate-100">
                  <Mic className="w-3.5 h-3.5 text-orange-500" />
                  {isMalay 
                    ? 'Memerlukan kebenaran mikrofon sebelum bermain.' 
                    : 'Requires microphone activation first.'}
                </p>
              )}
            </motion.div>
          )}

          {/* ACTIVE GAME PLAYING SCREEN */}
          {gameState === 'PLAYING' && (
            <motion.div
              key="playing-screen"
              initial={{ opacity: 0, scale: 0.98 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.98 }}
              transition={{ duration: 0.3 }}
              id="playing-panel"
              className="w-full flex flex-col gap-4"
            >
              {/* Main Interactive Canvas Component */}
              <GameCanvas
                gameState={gameState}
                controlMode={controlMode}
                volume={volume}
                currentSpeechCommand={currentSpeechCommand}
                clearSpeechCommand={clearSpeechCommand}
                calibrationSettings={calibration}
                catSkin={catSkin}
                activeLanguage={activeLanguage}
                onScoreChange={handleScoreChange}
                onGameOver={handleGameOver}
              />

              {/* Pause/Back button overlay for safe return */}
              <div className="flex justify-between items-center px-2 select-none">
                <div className="flex items-center gap-2 text-xs font-semibold text-slate-500">
                  <Gamepad2 className="w-4 h-4 text-orange-500" />
                  <span>
                    {isMalay ? 'Mod:' : 'Mode:'}{' '}
                    <span className="text-orange-600 font-bold">
                      {controlMode === 'VOLUME' 
                        ? (isMalay ? 'Bunyi Suara' : 'Sound Pitch') 
                        : (isMalay ? 'Kata Suara' : 'Speech Words')}
                    </span>
                  </span>
                </div>
                <button
                  id="btn-quit-game"
                  onClick={() => setGameState('START')}
                  className="text-xs font-bold text-red-500 hover:text-red-700 bg-red-50 hover:bg-red-100 border border-red-200/60 px-3 py-1.5 rounded-lg transition-all"
                >
                  {isMalay ? 'Keluar' : 'Quit'}
                </button>
              </div>
            </motion.div>
          )}

          {/* GAME OVER SCREEN */}
          {gameState === 'GAMEOVER' && (
            <motion.div
              key="gameover-screen"
              initial={{ opacity: 0, y: 15 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -15 }}
              transition={{ duration: 0.3 }}
              id="gameover-panel"
              className="w-full bg-white rounded-3xl p-8 border border-slate-100 shadow-lg flex flex-col items-center text-center gap-6"
            >
              {/* Visual sad cat or high score sparkle */}
              <div className="relative">
                <div className="text-8xl select-none animate-pulse">
                  😿
                </div>
                {showNewHighScoreAnimation && (
                  <div className="absolute -top-4 -right-4 bg-yellow-400 text-slate-900 font-black text-xs px-2.5 py-1 rounded-full border-2 border-white shadow-md animate-bounce">
                    🎉 NEW RECORD!
                  </div>
                )}
              </div>

              {/* Score results card */}
              <div className="flex flex-col gap-2">
                <h2 className="text-3xl font-black text-red-500 uppercase tracking-tight">
                  {isMalay ? 'PERMAINAN TAMAT!' : 'GAME OVER!'}
                </h2>
                <p className="text-sm text-slate-500">
                  {isMalay ? 'Kucing anda terkena rintangan!' : 'Your cat hit an obstacle!'}
                </p>
              </div>

              <div className="grid grid-cols-2 gap-4 w-full max-w-xs bg-slate-50 p-4 rounded-2xl border border-slate-100 font-mono">
                <div className="flex flex-col items-center justify-center p-2 border-r border-slate-200">
                  <span className="text-[10px] text-slate-400 uppercase font-bold">{isMalay ? 'SKOR ANDA' : 'YOUR SCORE'}</span>
                  <span className="text-2xl font-black text-slate-950">{currentScore}</span>
                </div>
                <div className="flex flex-col items-center justify-center p-2">
                  <span className="text-[10px] text-slate-400 uppercase font-bold">{isMalay ? 'TERTINGGI' : 'HIGH SCORE'}</span>
                  <span className="text-2xl font-black text-amber-500">{highScore}</span>
                </div>
              </div>

              {/* High score celebratory message */}
              {showNewHighScoreAnimation && (
                <div className="flex items-center gap-2 bg-amber-50 border border-amber-200 text-amber-800 text-xs font-bold px-4 py-2.5 rounded-xl">
                  <Sparkles className="w-4 h-4 text-amber-500 fill-amber-300 animate-spin-slow" />
                  <span>
                    {isMalay 
                      ? 'Tahniah! Anda telah memecahkan rekod permainan tertinggi!' 
                      : 'Amazing! You cracked the highest record!'}
                  </span>
                </div>
              )}

              {/* Action Buttons */}
              <div className="flex gap-3 select-none">
                <button
                  id="btn-retry-game"
                  onClick={handlePlayGame}
                  className="flex items-center gap-2 bg-gradient-to-r from-orange-500 to-amber-500 text-white font-black px-6 py-3.5 rounded-xl hover:from-orange-600 hover:to-amber-600 transition-all shadow-md active:scale-95"
                >
                  <RotateCcw className="w-5 h-5" />
                  <span>{isMalay ? 'CUBA SEMULA' : 'TRY AGAIN'}</span>
                </button>
                <button
                  id="btn-main-menu"
                  onClick={() => setGameState('START')}
                  className="flex items-center gap-2 bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold px-6 py-3.5 rounded-xl border border-slate-200 transition-all active:scale-95"
                >
                  <span>{isMalay ? 'MENU UTAMA' : 'MAIN MENU'}</span>
                </button>
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* CALIBRATION, SETTINGS & INSTRUCTION CARDS (always accessible at the bottom) */}
        <GameControls
          controlMode={controlMode}
          setControlMode={setControlMode}
          activeLanguage={activeLanguage}
          setActiveLanguage={setActiveLanguage}
          calibration={calibration}
          setCalibration={setCalibration}
          volume={volume}
          micPermission={permissionGranted}
          requestMicPermission={requestPermission}
          catSkin={catSkin}
          setCatSkin={handleSetCatSkin}
          isSpeechActive={isSpeechActive}
          audioError={audioError}
        />

      </main>

      {/* FOOTER */}
      <footer id="app-main-footer" className="mt-12 text-center text-slate-400 text-xs border-t border-slate-200/60 pt-6 w-full max-w-4xl px-4 select-none">
        <p className="flex items-center justify-center gap-1">
          <span>Dibuat dengan kasih sayang untuk pencinta kucing 🐱</span>
        </p>
        <p className="text-[10px] text-slate-300 mt-1 uppercase tracking-wider font-mono">
          Meow Run v1.0.0 • No External Assets Needed
        </p>
      </footer>

    </div>
  );
}
