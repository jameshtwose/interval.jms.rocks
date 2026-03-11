import React, { useState, useEffect, useRef, useCallback } from 'react';
import { Play, Pause, RotateCcw, Settings, Volume2, VolumeX, ChevronUp, ChevronDown } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';

type TimerPhase = 'WORKOUT' | 'REST' | 'IDLE';

export default function App() {
  const [workoutTime, setWorkoutTime] = useState(60); // seconds
  const [restTime, setRestTime] = useState(10); // seconds
  const [phase, setPhase] = useState<TimerPhase>('IDLE');
  const [timeLeft, setTimeLeft] = useState(60);
  const [isActive, setIsActive] = useState(false);
  const [round, setRound] = useState(1);
  const [isMuted, setIsMuted] = useState(false);
  const [showSettings, setShowSettings] = useState(false);

  const timerRef = useRef<NodeJS.Timeout | null>(null);
  const audioContextRef = useRef<AudioContext | null>(null);

  // Initialize Audio Context on first interaction
  const initAudio = () => {
    if (!audioContextRef.current) {
      audioContextRef.current = new (window.AudioContext || (window as any).webkitAudioContext)();
    }
  };

  const playSound = useCallback((frequency: number, type: OscillatorType = 'sine', duration: number = 0.5) => {
    if (isMuted || !audioContextRef.current) return;

    const ctx = audioContextRef.current;
    if (ctx.state === 'suspended') {
      ctx.resume();
    }

    const oscillator = ctx.createOscillator();
    const gainNode = ctx.createGain();

    oscillator.type = type;
    oscillator.frequency.setValueAtTime(frequency, ctx.currentTime);
    
    gainNode.gain.setValueAtTime(0.1, ctx.currentTime);
    gainNode.gain.exponentialRampToValueAtTime(0.01, ctx.currentTime + duration);

    oscillator.connect(gainNode);
    gainNode.connect(ctx.destination);

    oscillator.start();
    oscillator.stop(ctx.currentTime + duration);
  }, [isMuted]);

  const startTimer = () => {
    initAudio();
    if (phase === 'IDLE') {
      setPhase('WORKOUT');
      setTimeLeft(workoutTime);
      playSound(880, 'square', 0.3); // High beep for start
    }
    setIsActive(true);
  };

  const pauseTimer = () => {
    setIsActive(false);
  };

  const resetTimer = () => {
    setIsActive(false);
    setPhase('IDLE');
    setTimeLeft(workoutTime);
    setRound(1);
  };

  useEffect(() => {
    if (isActive && timeLeft > 0) {
      timerRef.current = setInterval(() => {
        setTimeLeft((prev) => {
          const next = prev - 1;
          // Play short blips for the last 3 seconds
          if (next <= 3 && next > 0) {
            playSound(660, 'sine', 0.1);
          }
          return next;
        });
      }, 1000);
    } else if (isActive && timeLeft === 0) {
      if (phase === 'WORKOUT') {
        setPhase('REST');
        setTimeLeft(restTime);
        // Distinct double-beep for REST start
        playSound(440, 'sine', 0.2);
        setTimeout(() => playSound(440, 'sine', 0.2), 250);
      } else if (phase === 'REST') {
        setPhase('WORKOUT');
        setTimeLeft(workoutTime);
        setRound((prev) => prev + 1);
        // High-pitched triple-beep for WORKOUT start
        playSound(880, 'square', 0.15);
        setTimeout(() => playSound(880, 'square', 0.15), 200);
        setTimeout(() => playSound(880, 'square', 0.15), 400);
      }
    }

    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
    };
  }, [isActive, timeLeft, phase, workoutTime, restTime, playSound]);

  const formatTime = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins}:${secs.toString().padStart(2, '0')}`;
  };

  const progress = phase === 'WORKOUT' 
    ? (timeLeft / workoutTime) * 100 
    : phase === 'REST' 
      ? (timeLeft / restTime) * 100 
      : 100;

  return (
    <div className="min-h-screen bg-[#151619] text-white font-sans flex flex-col items-center justify-center p-4">
      {/* Background Atmosphere */}
      <div className="fixed inset-0 overflow-hidden pointer-events-none opacity-20">
        <div 
          className={`absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[800px] h-[800px] rounded-full blur-[120px] transition-colors duration-1000 ${
            phase === 'WORKOUT' ? 'bg-emerald-500' : phase === 'REST' ? 'bg-orange-500' : 'bg-blue-500'
          }`}
        />
      </div>

      <motion.div 
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="relative z-10 w-full max-w-md bg-[#1c1d21] rounded-[32px] p-8 shadow-2xl border border-white/5"
      >
        {/* Header */}
        <div className="flex justify-between items-center mb-8">
          <div>
            <h1 className="text-xs font-mono tracking-widest text-white/40 uppercase">Interval Timer</h1>
            <p className="text-sm font-medium text-white/80">Round {round}</p>
          </div>
          <div className="flex gap-2">
            <button 
              onClick={() => setIsMuted(!isMuted)}
              className="p-2 rounded-full hover:bg-white/5 transition-colors"
            >
              {isMuted ? <VolumeX size={18} /> : <Volume2 size={18} />}
            </button>
            <button 
              onClick={() => setShowSettings(!showSettings)}
              className="p-2 rounded-full hover:bg-white/5 transition-colors"
            >
              <Settings size={18} />
            </button>
          </div>
        </div>

        {/* Main Display */}
        <div className="relative flex flex-col items-center justify-center py-12">
          {/* Progress Ring (Simplified) */}
          <svg className="absolute w-64 h-64 -rotate-90">
            <circle
              cx="128"
              cy="128"
              r="120"
              fill="none"
              stroke="currentColor"
              strokeWidth="4"
              className="text-white/5"
            />
            <motion.circle
              cx="128"
              cy="128"
              r="120"
              fill="none"
              stroke="currentColor"
              strokeWidth="4"
              strokeDasharray="754"
              animate={{ strokeDashoffset: 754 - (754 * progress) / 100 }}
              transition={{ duration: 1, ease: "linear" }}
              className={phase === 'WORKOUT' ? 'text-emerald-500' : phase === 'REST' ? 'text-orange-500' : 'text-blue-500'}
            />
          </svg>

          <div className="text-center z-10">
            <motion.span 
              key={phase}
              initial={{ opacity: 0, scale: 0.9 }}
              animate={{ opacity: 1, scale: 1 }}
              className={`text-xs font-mono tracking-[0.3em] uppercase mb-2 block ${
                phase === 'WORKOUT' ? 'text-emerald-500' : phase === 'REST' ? 'text-orange-500' : 'text-white/40'
              }`}
            >
              {phase === 'IDLE' ? 'Ready' : phase}
            </motion.span>
            <span className="text-8xl font-light tracking-tighter tabular-nums">
              {formatTime(timeLeft)}
            </span>
          </div>
        </div>

        {/* Controls */}
        <div className="flex items-center justify-center gap-6 mt-8">
          <button 
            onClick={resetTimer}
            className="w-14 h-14 rounded-full flex items-center justify-center bg-white/5 hover:bg-white/10 transition-all active:scale-95"
          >
            <RotateCcw size={24} className="text-white/60" />
          </button>
          
          <button 
            onClick={isActive ? pauseTimer : startTimer}
            className={`w-20 h-20 rounded-full flex items-center justify-center transition-all active:scale-95 shadow-lg ${
              isActive 
                ? 'bg-white/10 hover:bg-white/20' 
                : 'bg-white text-black hover:bg-white/90'
            }`}
          >
            {isActive ? <Pause size={32} fill="currentColor" /> : <Play size={32} fill="currentColor" className="ml-1" />}
          </button>

          <div className="w-14 h-14" /> {/* Spacer for symmetry */}
        </div>

        {/* Settings Overlay */}
        <AnimatePresence>
          {showSettings && (
            <motion.div 
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: 10 }}
              className="mt-8 pt-8 border-t border-white/5 grid grid-cols-2 gap-4"
            >
              <div className="space-y-2">
                <label className="text-[10px] font-mono uppercase text-white/40 tracking-wider">Workout (sec)</label>
                <div className="flex items-center gap-3 bg-white/5 rounded-xl p-2">
                  <button onClick={() => setWorkoutTime(Math.max(5, workoutTime - 5))} className="p-1 hover:text-emerald-500"><ChevronDown size={16} /></button>
                  <span className="flex-1 text-center font-mono">{workoutTime}</span>
                  <button onClick={() => setWorkoutTime(workoutTime + 5)} className="p-1 hover:text-emerald-500"><ChevronUp size={16} /></button>
                </div>
              </div>
              <div className="space-y-2">
                <label className="text-[10px] font-mono uppercase text-white/40 tracking-wider">Rest (sec)</label>
                <div className="flex items-center gap-3 bg-white/5 rounded-xl p-2">
                  <button onClick={() => setRestTime(Math.max(5, restTime - 5))} className="p-1 hover:text-orange-500"><ChevronDown size={16} /></button>
                  <span className="flex-1 text-center font-mono">{restTime}</span>
                  <button onClick={() => setRestTime(restTime + 5)} className="p-1 hover:text-orange-500"><ChevronUp size={16} /></button>
                </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </motion.div>

      {/* Footer Info */}
      <div className="mt-8 text-center opacity-30">
        <p className="text-[10px] font-mono uppercase tracking-[0.2em]">Designed for Performance by</p>
        <p className="text-[10px] font-mono uppercase tracking-[0.2em]">
          <a href="https://jamestwose.com" target="_blank" rel="noopener noreferrer" className="hover:text-white/80 transition-colors">
            James Twose
          </a>
        </p>
      </div>
    </div>
  );
}
