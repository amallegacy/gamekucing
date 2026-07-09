import { useState, useEffect, useRef, useCallback } from 'react';
import { ControlMode, Language } from '../types';

export function useAudioControl() {
  const [volume, setVolume] = useState<number>(0);
  const [permissionGranted, setPermissionGranted] = useState<boolean>(false);
  const [currentSpeechCommand, setCurrentSpeechCommand] = useState<'JUMP' | 'LEFT' | 'RIGHT' | 'STOP' | null>(null);
  const [isSpeechSupported, setIsSpeechSupported] = useState<boolean>(false);
  const [isSpeechActive, setIsSpeechActive] = useState<boolean>(false);
  const [audioError, setAudioError] = useState<string | null>(null);

  // References for cleanup
  const audioContextRef = useRef<AudioContext | null>(null);
  const analyserRef = useRef<AnalyserNode | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const animationFrameRef = useRef<number | null>(null);
  const recognitionRef = useRef<any | null>(null);
  const activeLanguageRef = useRef<Language>('ms');

  // Check speech recognition support
  useEffect(() => {
    const SpeechRecognition = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
    setIsSpeechSupported(!!SpeechRecognition);
  }, []);

  // Set active language ref so callback can access current value without re-binding
  const setLanguage = useCallback((lang: Language) => {
    activeLanguageRef.current = lang;
    if (recognitionRef.current && isSpeechActive) {
      // Restart with new language
      recognitionRef.current.stop();
      setTimeout(() => {
        setupSpeechRecognition(lang);
      }, 300);
    }
  }, [isSpeechActive]);

  // Handle Volume Level updates
  const startVolumeAnalysis = (stream: MediaStream) => {
    try {
      const AudioCtx = window.AudioContext || (window as any).webkitAudioContext;
      const audioContext = new AudioCtx();
      const analyser = audioContext.createAnalyser();
      analyser.fftSize = 512;
      analyser.smoothingTimeConstant = 0.4;

      const source = audioContext.createMediaStreamSource(stream);
      source.connect(analyser);

      audioContextRef.current = audioContext;
      analyserRef.current = analyser;

      const bufferLength = analyser.fftSize;
      const dataArray = new Uint8Array(bufferLength);

      const updateVolume = () => {
        if (!analyserRef.current) return;
        analyserRef.current.getByteTimeDomainData(dataArray);

        // Calculate average deviation from center (128)
        let sum = 0;
        for (let i = 0; i < bufferLength; i++) {
          const deviation = Math.abs(dataArray[i] - 128);
          sum += deviation;
        }
        const average = sum / bufferLength;
        // Map average (ranges 0 to ~64) to 0-100 scale
        // Add a slight boost so quiet speech is detected
        const mappedVolume = Math.min(100, Math.round((average / 48) * 100));
        
        setVolume(mappedVolume);
        animationFrameRef.current = requestAnimationFrame(updateVolume);
      };

      updateVolume();
    } catch (err) {
      console.error('Error setting up volume analysis:', err);
      setAudioError('Gagal memulakan analisis audio.');
    }
  };

  // Request Microphone Permission
  const requestPermission = useCallback(async () => {
    try {
      setAudioError(null);
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      streamRef.current = stream;
      setPermissionGranted(true);
      startVolumeAnalysis(stream);
      return true;
    } catch (err: any) {
      console.error('Error requesting mic permission:', err);
      if (err.name === 'NotAllowedError' || err.name === 'PermissionDeniedError') {
        setAudioError('Akses mikrofon ditolak. Sila benarkan akses dalam tetapan pelayar anda.');
      } else {
        setAudioError('Ralat mengakses mikrofon: ' + err.message);
      }
      setPermissionGranted(false);
      return false;
    }
  }, []);

  // Setup Speech Recognition
  const setupSpeechRecognition = useCallback((lang: Language) => {
    const SpeechRecognition = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
    if (!SpeechRecognition) return;

    try {
      const rec = new SpeechRecognition();
      rec.continuous = true;
      rec.interimResults = true;
      rec.lang = lang === 'ms' ? 'ms-MY' : 'en-US';

      rec.onstart = () => {
        setIsSpeechActive(true);
        setAudioError(null);
      };

      rec.onresult = (event: any) => {
        let text = '';
        for (let i = event.resultIndex; i < event.results.length; ++i) {
          text += event.results[i][0].transcript.toLowerCase();
        }

        // Detect commands based on active language
        const currentLang = activeLanguageRef.current;
        
        if (currentLang === 'ms') {
          // Malay Commands
          if (text.includes('lompat') || text.includes('atas') || text.includes('naik') || text.includes('meow') || text.includes('miaw')) {
            setCurrentSpeechCommand('JUMP');
          } else if (text.includes('kiri') || text.includes('undur') || text.includes('balik')) {
            setCurrentSpeechCommand('LEFT');
          } else if (text.includes('kanan') || text.includes('maju') || text.includes('jalan') || text.includes('lari')) {
            setCurrentSpeechCommand('RIGHT');
          } else if (text.includes('berhenti') || text.includes('henti') || text.includes('diam') || text.includes('stop')) {
            setCurrentSpeechCommand('STOP');
          }
        } else {
          // English Commands
          if (text.includes('jump') || text.includes('up') || text.includes('meow')) {
            setCurrentSpeechCommand('JUMP');
          } else if (text.includes('left') || text.includes('back')) {
            setCurrentSpeechCommand('LEFT');
          } else if (text.includes('right') || text.includes('go') || text.includes('run')) {
            setCurrentSpeechCommand('RIGHT');
          } else if (text.includes('stop') || text.includes('freeze') || text.includes('wait')) {
            setCurrentSpeechCommand('STOP');
          }
        }
      };

      rec.onerror = (event: any) => {
        console.error('Speech recognition error:', event.error);
        if (event.error === 'not-allowed') {
          setAudioError('Akses mikrofon ditolak untuk pengecaman suara.');
        }
      };

      rec.onend = () => {
        // If it was stopped unexpectedly, restart it if it should be active
        if (activeLanguageRef.current && recognitionRef.current && isSpeechActive) {
          try {
            recognitionRef.current.start();
          } catch (e) {
            console.error('Error restarting speech recognition:', e);
          }
        } else {
          setIsSpeechActive(false);
        }
      };

      recognitionRef.current = rec;
      rec.start();
    } catch (err) {
      console.error('Error starting speech recognition:', err);
      setAudioError('Gagal memulakan pengecaman suara.');
    }
  }, [isSpeechActive]);

  const startSpeech = useCallback((lang: Language) => {
    if (!isSpeechSupported) return;
    setLanguage(lang);
    if (!isSpeechActive) {
      setupSpeechRecognition(lang);
    }
  }, [isSpeechSupported, isSpeechActive, setLanguage, setupSpeechRecognition]);

  const stopSpeech = useCallback(() => {
    setIsSpeechActive(false);
    if (recognitionRef.current) {
      recognitionRef.current.stop();
      recognitionRef.current = null;
    }
  }, []);

  const clearSpeechCommand = useCallback(() => {
    setCurrentSpeechCommand(null);
  }, []);

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      if (animationFrameRef.current) {
        cancelAnimationFrame(animationFrameRef.current);
      }
      if (streamRef.current) {
        streamRef.current.getTracks().forEach(track => track.stop());
      }
      if (audioContextRef.current) {
        audioContextRef.current.close();
      }
      if (recognitionRef.current) {
        recognitionRef.current.onend = null;
        recognitionRef.current.stop();
      }
    };
  }, []);

  return {
    volume,
    permissionGranted,
    requestPermission,
    currentSpeechCommand,
    clearSpeechCommand,
    isSpeechSupported,
    isSpeechActive,
    startSpeech,
    stopSpeech,
    setLanguage,
    audioError,
  };
}
