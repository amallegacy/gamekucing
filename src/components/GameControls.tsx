import { Volume2, Mic, Languages, Sliders, Cat, Play, Info, Sparkles, AlertCircle } from 'lucide-react';
import { ControlMode, Language, CalibrationSettings } from '../types';

interface GameControlsProps {
  controlMode: ControlMode;
  setControlMode: (mode: ControlMode) => void;
  activeLanguage: Language;
  setActiveLanguage: (lang: Language) => void;
  calibration: CalibrationSettings;
  setCalibration: (settings: CalibrationSettings) => void;
  volume: number;
  micPermission: boolean;
  requestMicPermission: () => void;
  catSkin: string;
  setCatSkin: (skin: string) => void;
  isSpeechActive: boolean;
  audioError: string | null;
}

export function GameControls({
  controlMode,
  setControlMode,
  activeLanguage,
  setActiveLanguage,
  calibration,
  setCalibration,
  volume,
  micPermission,
  requestMicPermission,
  catSkin,
  setCatSkin,
  isSpeechActive,
  audioError
}: GameControlsProps) {
  const isMalay = activeLanguage === 'ms';

  const skins = [
    { id: 'oyen', name: 'Oyen 🍊', desc: 'Kucing oren nakal', color: 'bg-orange-500' },
    { id: 'tuxedo', name: 'Tuxedo 🐧', desc: 'Kucing formal bergaya', color: 'bg-slate-800' },
    { id: 'calico', name: 'Calico 🌸', desc: 'Kucing belang tiga', color: 'bg-amber-100 border border-amber-300 text-slate-800' },
    { id: 'grey', name: 'Abu-Abu 🌪️', desc: 'Kucing kelabu gebu', color: 'bg-slate-400' }
  ];

  const handleSliderChange = (key: keyof CalibrationSettings, val: number) => {
    setCalibration({
      ...calibration,
      [key]: val
    });
  };

  return (
    <div id="game-controls-panel" className="grid grid-cols-1 md:grid-cols-3 gap-6 w-full max-w-6xl mx-auto px-4 mt-6 select-none">
      
      {/* 1. SKIN SELECTION & CONTROL MODES */}
      <div className="bg-white/80 backdrop-blur-md rounded-2xl p-5 border border-slate-100 shadow-sm flex flex-col gap-4">
        <div className="flex items-center gap-2 text-slate-800 font-bold border-b border-slate-100 pb-2">
          <Cat className="w-5 h-5 text-orange-500 animate-pulse" />
          <h3>{isMalay ? 'Pilih Kucing Anda' : 'Choose Your Cat'}</h3>
        </div>

        {/* Skins grid */}
        <div className="grid grid-cols-2 gap-2">
          {skins.map(skin => (
            <button
              key={skin.id}
              onClick={() => setCatSkin(skin.id)}
              className={`flex flex-col items-center justify-center p-3 rounded-xl border-2 transition-all ${
                catSkin === skin.id
                  ? 'border-orange-500 bg-orange-50 text-orange-950 scale-[1.03] shadow-sm'
                  : 'border-slate-200/60 bg-slate-50/50 hover:bg-slate-50 text-slate-700'
              }`}
            >
              <div className={`w-10 h-10 rounded-full mb-1 flex items-center justify-center ${skin.color}`}>
                <span className="text-white text-xs font-bold font-mono">🐾</span>
              </div>
              <span className="text-xs font-semibold">{skin.name}</span>
            </button>
          ))}
        </div>

        {/* Control Mode Toggle */}
        <div className="flex flex-col gap-2 mt-2">
          <label className="text-xs font-bold text-slate-500 uppercase tracking-wider">
            {isMalay ? 'KAEDAH KAWALAN' : 'CONTROL MODE'}
          </label>
          <div className="grid grid-cols-2 gap-2 p-1 bg-slate-100 rounded-xl">
            <button
              onClick={() => setControlMode('VOLUME')}
              className={`flex items-center justify-center gap-1.5 py-2.5 text-xs font-bold rounded-lg transition-all ${
                controlMode === 'VOLUME'
                  ? 'bg-white text-orange-600 shadow-sm'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <Volume2 className="w-3.5 h-3.5" />
              <span>{isMalay ? 'Bunyi/Jerit' : 'Scream/Clap'}</span>
            </button>
            <button
              onClick={() => setControlMode('SPEECH')}
              className={`flex items-center justify-center gap-1.5 py-2.5 text-xs font-bold rounded-lg transition-all ${
                controlMode === 'SPEECH'
                  ? 'bg-white text-orange-600 shadow-sm'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <Mic className="w-3.5 h-3.5" />
              <span>{isMalay ? 'Kata Suara' : 'Voice Command'}</span>
            </button>
          </div>
        </div>
      </div>

      {/* 2. AUDIO & CALIBRATION SETTINGS */}
      <div className="bg-white/80 backdrop-blur-md rounded-2xl p-5 border border-slate-100 shadow-sm flex flex-col gap-4">
        <div className="flex items-center gap-2 text-slate-800 font-bold border-b border-slate-100 pb-2">
          <Sliders className="w-5 h-5 text-orange-500" />
          <h3>{isMalay ? 'Kalibrasi Suara' : 'Voice Calibration'}</h3>
        </div>

        {/* Mic Activation Trigger */}
        {!micPermission ? (
          <div className="flex flex-col items-center justify-center py-6 text-center gap-3">
            <p className="text-xs text-slate-500 px-3">
              {isMalay 
                ? 'Permainan memerlukan akses mikrofon untuk mengesan suara anda bagi menggerakkan kucing.' 
                : 'The game needs microphone access to detect your voice and move the cat.'}
            </p>
            <button
              onClick={requestMicPermission}
              className="flex items-center gap-2 bg-gradient-to-r from-orange-500 to-amber-500 text-white font-bold px-4 py-2.5 rounded-xl text-xs hover:from-orange-600 hover:to-amber-600 transition-all shadow-md active:scale-95"
            >
              <Mic className="w-4 h-4" />
              <span>{isMalay ? 'Benarkan Mikrofon' : 'Grant Microphone'}</span>
            </button>
          </div>
        ) : (
          <div className="flex flex-col gap-4">
            {/* Visual Mic Monitor */}
            <div className="flex flex-col gap-1 bg-slate-50 rounded-xl p-3 border border-slate-100">
              <div className="flex justify-between items-center text-xs font-semibold text-slate-600">
                <span>{isMalay ? 'Tahap Bunyi Semasa:' : 'Current Sound Level:'}</span>
                <span className="font-mono text-orange-600 font-bold">{volume}%</span>
              </div>
              <div className="w-full bg-slate-200 h-4 rounded-full overflow-hidden relative mt-1">
                <div 
                  className="bg-gradient-to-r from-green-400 via-yellow-400 to-red-500 h-full transition-all duration-75"
                  style={{ width: `${volume}%` }}
                />
                
                {controlMode === 'VOLUME' && (
                  <>
                    {/* Walk Line */}
                    <div 
                      className="absolute top-0 w-0.5 h-full bg-purple-600" 
                      style={{ left: `${calibration.walkThreshold}%` }}
                      title="Run Threshold"
                    />
                    {/* Jump Line */}
                    <div 
                      className="absolute top-0 w-0.5 h-full bg-rose-600" 
                      style={{ left: `${calibration.jumpThreshold}%` }}
                      title="Jump Threshold"
                    />
                  </>
                )}
              </div>
              {volume > 0 ? (
                <span className="text-[10px] text-green-500 font-bold mt-1 text-right animate-pulse">
                  ● {isMalay ? 'Mikrofon Aktif' : 'Microphone Active'}
                </span>
              ) : (
                <span className="text-[10px] text-slate-400 font-semibold mt-1 text-right">
                  {isMalay ? 'Bercakaplah...' : 'Speak/Make sound...'}
                </span>
              )}
            </div>

            {/* Threshold adjustments for Volume mode only */}
            {controlMode === 'VOLUME' ? (
              <div className="flex flex-col gap-3">
                <div className="flex flex-col gap-1">
                  <div className="flex justify-between text-xs text-slate-600 font-semibold">
                    <span>🐾 {isMalay ? 'Suara Lari (Threshold)' : 'Run Sound Level'}</span>
                    <span className="font-mono text-purple-600">{calibration.walkThreshold}%</span>
                  </div>
                  <input
                    type="range"
                    min="5"
                    max="50"
                    value={calibration.walkThreshold}
                    onChange={(e) => handleSliderChange('walkThreshold', parseInt(e.target.value))}
                    className="w-full h-1.5 bg-slate-100 rounded-lg appearance-none cursor-pointer accent-purple-600"
                  />
                  <span className="text-[9px] text-slate-400">
                    {isMalay ? 'Suara sederhana untuk buat kucing berjalan/lari' : 'Soft hum or talking to make the cat move'}
                  </span>
                </div>

                <div className="flex flex-col gap-1">
                  <div className="flex justify-between text-xs text-slate-600 font-semibold">
                    <span>🚀 {isMalay ? 'Suara Lompat (Threshold)' : 'Jump Sound Level'}</span>
                    <span className="font-mono text-rose-600">{calibration.jumpThreshold}%</span>
                  </div>
                  <input
                    type="range"
                    min="15"
                    max="90"
                    value={calibration.jumpThreshold}
                    onChange={(e) => handleSliderChange('jumpThreshold', parseInt(e.target.value))}
                    className="w-full h-1.5 bg-slate-100 rounded-lg appearance-none cursor-pointer accent-rose-600"
                  />
                  <span className="text-[9px] text-slate-400">
                    {isMalay ? 'Bunyi kuat/jeritan meow pendek untuk melompat' : 'Loud meow, clap, or shout to jump over crates'}
                  </span>
                </div>
              </div>
            ) : (
              // Speech command feedback
              <div className="flex flex-col gap-2 text-xs bg-orange-50/50 p-3 rounded-xl border border-orange-100">
                <div className="flex items-center gap-1 text-orange-700 font-bold">
                  <Languages className="w-4 h-4" />
                  <span>{isMalay ? 'Bahasa Arahan:' : 'Command Language:'}</span>
                </div>
                <div className="grid grid-cols-2 gap-2 mt-1">
                  <button
                    onClick={() => setActiveLanguage('ms')}
                    className={`py-1 px-2 rounded-lg text-xs font-bold border transition-all ${
                      activeLanguage === 'ms'
                        ? 'bg-orange-500 text-white border-orange-500 shadow-sm'
                        : 'bg-white text-slate-600 border-slate-200'
                    }`}
                  >
                    Bahasa Melayu
                  </button>
                  <button
                    onClick={() => setActiveLanguage('en')}
                    className={`py-1 px-2 rounded-lg text-xs font-bold border transition-all ${
                      activeLanguage === 'en'
                        ? 'bg-orange-500 text-white border-orange-500 shadow-sm'
                        : 'bg-white text-slate-600 border-slate-200'
                    }`}
                  >
                    English
                  </button>
                </div>
                <span className="text-[10px] text-slate-500 mt-2">
                  {isMalay 
                    ? 'Sistem akan mengecam perkataan anda secara masa nyata untuk menggerakkan kucing.' 
                    : 'System will detect spoken words to trigger immediate cat actions.'}
                </span>
              </div>
            )}
          </div>
        )}

        {audioError && (
          <div className="p-3 bg-red-50 text-red-700 rounded-xl border border-red-100 flex items-start gap-2 text-xs">
            <AlertCircle className="w-4 h-4 shrink-0 text-red-500 mt-0.5" />
            <span>{audioError}</span>
          </div>
        )}
      </div>

      {/* 3. GAME PLAY INSTRUCTIONS / TUTORIAL */}
      <div className="bg-white/80 backdrop-blur-md rounded-2xl p-5 border border-slate-100 shadow-sm flex flex-col gap-4">
        <div className="flex items-center gap-2 text-slate-800 font-bold border-b border-slate-100 pb-2">
          <Info className="w-5 h-5 text-orange-500" />
          <h3>{isMalay ? 'Cara Bermain' : 'How To Play'}</h3>
        </div>

        <div className="flex flex-col gap-3 text-xs text-slate-600 leading-relaxed overflow-y-auto max-h-[220px] pr-1">
          {controlMode === 'VOLUME' ? (
            <>
              <div className="flex items-start gap-2">
                <span className="w-5 h-5 bg-green-100 text-green-700 rounded-full flex items-center justify-center font-bold text-[10px] shrink-0 mt-0.5">1</span>
                <p>{isMalay 
                  ? 'Benarkan akses mikrofon pelayar anda terlebih dahulu.' 
                  : 'First grant your browser permission to access the mic.'}</p>
              </div>
              <div className="flex items-start gap-2">
                <span className="w-5 h-5 bg-purple-100 text-purple-700 rounded-full flex items-center justify-center font-bold text-[10px] shrink-0 mt-0.5">2</span>
                <p>{isMalay 
                  ? 'Bercakap secara perlahan atau buat bunyi biasa untuk memandu kucing berlari kehadapan.' 
                  : 'Hum softly, talk, or make steady sound to run the cat forward.'}</p>
              </div>
              <div className="flex items-start gap-2">
                <span className="w-5 h-5 bg-rose-100 text-rose-700 rounded-full flex items-center justify-center font-bold text-[10px] shrink-0 mt-0.5">3</span>
                <p>{isMalay 
                  ? 'Sebut "MEOW!" yang pendek dan kuat atau tepuk tangan untuk melompati kotak kayu, anjing tidur, dan batu!' 
                  : 'Make a loud "MEOW!" or clap to jump over wooden crates, sleeping dogs, and rocks!'}</p>
              </div>
              <div className="flex items-start gap-2">
                <span className="w-5 h-5 bg-amber-100 text-amber-700 rounded-full flex items-center justify-center font-bold text-[10px] shrink-0 mt-0.5">4</span>
                <p>{isMalay 
                  ? 'Kumpul tulang ikan (+10), botol susu (+25), dan daun catnip (+40) untuk kelajuan pelangi ajaib!' 
                  : 'Collect fish bones (+10), milk (+25), and catnip leaves (+40) for a wild rainbow speed rush!'}</p>
              </div>
            </>
          ) : (
            <>
              <div className="flex items-start gap-2">
                <span className="w-5 h-5 bg-green-100 text-green-700 rounded-full flex items-center justify-center font-bold text-[10px] shrink-0 mt-0.5">1</span>
                <p>{isMalay 
                  ? 'Sebut perkataan arahan berikut untuk memandu arah kucing.' 
                  : 'Speak the following verbal commands clearly to direct the cat.'}</p>
              </div>
              
              <div className="bg-slate-50 p-2.5 rounded-xl border border-slate-100 font-mono text-[11px] grid grid-cols-2 gap-x-3 gap-y-1.5 mt-1">
                <div>
                  <span className="font-bold text-orange-600">{isMalay ? '🔊 Lompat:' : '🔊 Jump:'}</span>
                  <div className="text-[10px] text-slate-500">
                    {isMalay ? '"lompat", "naik", "meow"' : '"jump", "up", "meow"'}
                  </div>
                </div>
                <div>
                  <span className="font-bold text-orange-600">{isMalay ? '👉 Kanan:' : '👉 Right:'}</span>
                  <div className="text-[10px] text-slate-500">
                    {isMalay ? '"kanan", "maju", "lari"' : '"right", "go", "run"'}
                  </div>
                </div>
                <div>
                  <span className="font-bold text-orange-600">{isMalay ? '👈 Kiri:' : '👈 Left:'}</span>
                  <div className="text-[10px] text-slate-500">
                    {isMalay ? '"kiri", "undur"' : '"left", "back"'}
                  </div>
                </div>
                <div>
                  <span className="font-bold text-orange-600">{isMalay ? '🛑 Berhenti:' : '🛑 Stop:'}</span>
                  <div className="text-[10px] text-slate-500">
                    {isMalay ? '"berhenti", "diam"' : '"stop", "freeze"'}
                  </div>
                </div>
              </div>

              <div className="p-2.5 bg-amber-50 text-amber-800 rounded-xl border border-amber-100 flex items-start gap-1.5 text-[11px] mt-1">
                <Sparkles className="w-3.5 h-3.5 shrink-0 text-amber-500 mt-0.5" />
                <p>
                  {isMalay 
                    ? 'Peringatan: Pengecaman suara menggunakan enjin pelayar, pastikan anda bercakap dengan jelas!' 
                    : 'Tip: Speech detection relies on browser engine. Speak clearly near the mic!'}
                </p>
              </div>
            </>
          )}
        </div>
      </div>

    </div>
  );
}
