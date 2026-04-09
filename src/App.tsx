import { useState, useRef, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Mic, MicOff, Video, VideoOff, Power, Settings, Phone, Globe, Zap, Info, Send, ExternalLink, X, Battery, BatteryLow, BatteryMedium, BatteryFull } from 'lucide-react';
import { useAshi, AshiState } from './hooks/useAshi';
import { cn } from './lib/utils';
import { Browser } from '@capacitor/browser';
import { Share } from '@capacitor/share';
import { Device } from '@capacitor/device';
import { App as CapApp } from '@capacitor/app';

export default function App() {
  const apiKey = process.env.GEMINI_API_KEY || '';
  const { state, expression, isCameraActive, pendingAction, startSession, stopSession, toggleCamera, clearPendingAction } = useAshi(apiKey);
  
  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [batteryLevel, setBatteryLevel] = useState<number | null>(null);
  const [isCharging, setIsCharging] = useState<boolean>(false);

  // Ashi's proactive voice (fallback)
  const speak = (text: string) => {
    const utterance = new SpeechSynthesisUtterance(text);
    utterance.rate = 1.1;
    utterance.pitch = 1.2;
    // Try to find a female voice
    const voices = window.speechSynthesis.getVoices();
    const femaleVoice = voices.find(v => v.name.includes('Female') || v.name.includes('Google UK English Female') || v.name.includes('Samantha'));
    if (femaleVoice) utterance.voice = femaleVoice;
    window.speechSynthesis.speak(utterance);
  };

  useEffect(() => {
    // Battery Monitoring
    const checkBattery = async () => {
      const info = await Device.getBatteryInfo();
      setBatteryLevel(info.batteryLevel);
      setIsCharging(info.isCharging);
    };

    checkBattery();

    const batteryListener = Device.addListener('batteryInfoChange', (info) => {
      if (batteryLevel !== null) {
        // Alert at 20%
        if (info.batteryLevel <= 0.2 && batteryLevel > 0.2) {
          speak("Hey, your battery is at 20 percent. Better plug me in soon, babe.");
        }
        // Alert when charging starts
        if (info.isCharging && !isCharging) {
          speak("Ah, that feels better. Charging started.");
        }
      }
      setBatteryLevel(info.batteryLevel);
      setIsCharging(info.isCharging);
    });

    // Background State Handling
    const appStateListener = CapApp.addListener('appStateChange', ({ isActive }) => {
      console.log('App state changed. Is active:', isActive);
      if (!isActive) {
        // App went to background
        // We can't keep the Live API session fully active with audio in background easily in a webview
        // but we can try to keep the connection alive or notify the user.
      }
    });

    return () => {
      batteryListener.then(l => l.remove());
      appStateListener.then(l => l.remove());
    };
  }, [batteryLevel, isCharging]);

  const handleTogglePower = () => {
    if (state === 'disconnected') {
      startSession();
      speak("Ashi is online. What's up?");
    } else {
      stopSession();
      speak("Going offline. Don't miss me too much.");
    }
  };

  const handleToggleCamera = () => {
    if (videoRef.current && canvasRef.current) {
      toggleCamera(videoRef.current, canvasRef.current);
    }
  };

  const handlePendingAction = async () => {
    if (!pendingAction) return;

    try {
      if (pendingAction.type === 'open_url' && pendingAction.url) {
        await Browser.open({ url: pendingAction.url });
      } else if (pendingAction.type === 'share' && pendingAction.data) {
        await Share.share(pendingAction.data);
      }
    } catch (error: any) {
      // Ignore "Share canceled" as it's a normal user action
      if (error?.message !== 'Share canceled') {
        console.error('Action failed:', error);
      } else {
        console.log('Action was canceled by user');
      }
    } finally {
      clearPendingAction();
    }
  };

  return (
    <div className="fixed inset-0 bg-[#050505] text-white font-sans overflow-hidden flex flex-col">
      {/* Background Glow */}
      <div className="absolute inset-0 overflow-hidden pointer-events-none">
        <div className={cn(
          "absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[600px] h-[600px] rounded-full blur-[120px] transition-all duration-1000 opacity-20",
          state === 'listening' ? "bg-cyan-500 scale-110" : 
          state === 'speaking' ? "bg-purple-500 scale-125" : 
          state === 'connecting' ? "bg-yellow-500 animate-pulse" : "bg-blue-900"
        )} />
      </div>

      {/* Header */}
      <header className="relative z-10 p-6 flex justify-between items-center border-b border-white/5 backdrop-blur-md">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-cyan-500 to-purple-600 flex items-center justify-center shadow-lg shadow-cyan-500/20">
            <Zap className="w-6 h-6 text-white" />
          </div>
          <div>
            <h1 className="text-xl font-bold tracking-tight">ASHI <span className="text-cyan-400">AI</span></h1>
            <p className="text-[10px] uppercase tracking-[0.2em] text-white/40 font-mono">Advanced Synthetic Human Intelligence</p>
          </div>
        </div>
        <div className="flex gap-4">
          <button className="p-2 rounded-full hover:bg-white/5 transition-colors">
            <Settings className="w-5 h-5 text-white/60" />
          </button>
        </div>
      </header>

      {/* Main Content */}
      <main className="relative z-10 flex-1 flex flex-col items-center justify-center p-6">
        {/* Pending Action Overlay */}
        <AnimatePresence>
          {pendingAction && (
            <motion.div 
              initial={{ opacity: 0, scale: 0.9, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.9, y: 20 }}
              className="absolute top-10 z-50 w-full max-w-xs bg-white/10 backdrop-blur-xl border border-white/20 rounded-3xl p-6 shadow-2xl"
            >
              <div className="flex justify-between items-start mb-4">
                <div className="p-2 bg-cyan-500/20 rounded-xl">
                  {pendingAction.type === 'open_url' ? <ExternalLink className="w-5 h-5 text-cyan-400" /> : <Send className="w-5 h-5 text-cyan-400" />}
                </div>
                <button onClick={clearPendingAction} className="p-1 hover:bg-white/10 rounded-full transition-colors">
                  <X className="w-4 h-4 text-white/40" />
                </button>
              </div>
              <p className="text-sm font-medium mb-6 text-white/90">{pendingAction.message}</p>
              <button 
                onClick={handlePendingAction}
                className="w-full py-3 bg-cyan-500 hover:bg-cyan-400 text-black font-bold rounded-2xl transition-all shadow-lg shadow-cyan-500/20 active:scale-95"
              >
                Confirm Action
              </button>
            </motion.div>
          )}
        </AnimatePresence>
        {/* Camera View */}
        <div className={cn(
          "relative w-full max-w-md aspect-video rounded-3xl overflow-hidden border transition-all duration-500 mb-8",
          isCameraActive ? "border-cyan-500/50 shadow-2xl shadow-cyan-500/10" : "border-white/5 bg-white/2"
        )}>
          <video 
            ref={videoRef} 
            className={cn("w-full h-full object-cover", !isCameraActive && "hidden")}
            muted
            playsInline
          />
          <canvas 
            ref={canvasRef} 
            className="absolute inset-0 w-full h-full pointer-events-none"
          />
          {!isCameraActive && (
            <div className="absolute inset-0 flex flex-col items-center justify-center text-white/20">
              <VideoOff className="w-12 h-12 mb-2" />
              <p className="text-xs uppercase tracking-widest font-mono">Vision Offline</p>
            </div>
          )}
          
          {/* Expression Overlay */}
          <AnimatePresence>
            {expression && (
              <motion.div 
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: 10 }}
                className="absolute bottom-4 left-4 px-3 py-1 bg-cyan-500/20 backdrop-blur-md border border-cyan-500/30 rounded-full"
              >
                <p className="text-[10px] uppercase font-mono text-cyan-400">Detected: {expression}</p>
              </motion.div>
            )}
          </AnimatePresence>
        </div>

        {/* Central Visualizer / Mic Button */}
        <div className="relative flex flex-col items-center gap-8">
          <div className="relative">
            {/* Waveform Animation (Simplified) */}
            <AnimatePresence>
              {state === 'speaking' && (
                <motion.div 
                  initial={{ opacity: 0, scale: 0.8 }}
                  animate={{ opacity: 1, scale: 1 }}
                  exit={{ opacity: 0, scale: 0.8 }}
                  className="absolute inset-0 flex items-center justify-center -z-10"
                >
                  {[...Array(8)].map((_, i) => (
                    <motion.div
                      key={i}
                      animate={{
                        height: [20, 60, 20],
                        opacity: [0.3, 0.6, 0.3]
                      }}
                      transition={{
                        duration: 0.5,
                        repeat: Infinity,
                        delay: i * 0.1
                      }}
                      className="w-1 mx-1 bg-purple-500 rounded-full"
                    />
                  ))}
                </motion.div>
              )}
            </AnimatePresence>

            <motion.button
              whileHover={{ scale: 1.05 }}
              whileTap={{ scale: 0.95 }}
              onClick={handleTogglePower}
              className={cn(
                "w-24 h-24 rounded-full flex items-center justify-center transition-all duration-500 relative z-10",
                state === 'disconnected' ? "bg-white/5 border border-white/10 text-white/40" :
                state === 'connecting' ? "bg-yellow-500/20 border border-yellow-500/50 text-yellow-500" :
                state === 'listening' ? "bg-cyan-500 shadow-[0_0_30px_rgba(6,182,212,0.5)] text-white" :
                "bg-purple-600 shadow-[0_0_30px_rgba(147,51,234,0.5)] text-white"
              )}
            >
              {state === 'disconnected' ? <Power className="w-10 h-10" /> : 
               state === 'listening' ? <Mic className="w-10 h-10" /> :
               state === 'speaking' ? <Zap className="w-10 h-10 animate-pulse" /> :
               <div className="w-8 h-8 border-4 border-white/20 border-t-white rounded-full animate-spin" />}
            </motion.button>
          </div>

          <div className="text-center">
            <h2 className={cn(
              "text-2xl font-light tracking-widest uppercase mb-1 transition-colors duration-500",
              state === 'listening' ? "text-cyan-400" : 
              state === 'speaking' ? "text-purple-400" : "text-white/60"
            )}>
              {state === 'disconnected' ? 'Offline' : state}
            </h2>
            <p className="text-[10px] font-mono text-white/30 uppercase tracking-[0.3em]">
              {state === 'disconnected' ? 'Tap to initialize' : 'Ashi is active'}
            </p>
          </div>
        </div>
      </main>

      {/* Footer Controls */}
      <footer className="relative z-10 p-8 flex justify-center gap-6">
        <button 
          onClick={handleToggleCamera}
          className={cn(
            "w-14 h-14 rounded-2xl flex items-center justify-center border transition-all duration-300",
            isCameraActive ? "bg-cyan-500/10 border-cyan-500/50 text-cyan-400 shadow-lg shadow-cyan-500/10" : "bg-white/5 border-white/10 text-white/40 hover:bg-white/10"
          )}
        >
          {isCameraActive ? <Video className="w-6 h-6" /> : <VideoOff className="w-6 h-6" />}
        </button>
        
        <button className="w-14 h-14 rounded-2xl flex items-center justify-center bg-white/5 border border-white/10 text-white/40 hover:bg-white/10 transition-all duration-300">
          <Phone className="w-6 h-6" />
        </button>

        <button className="w-14 h-14 rounded-2xl flex items-center justify-center bg-white/5 border border-white/10 text-white/40 hover:bg-white/10 transition-all duration-300">
          <Globe className="w-6 h-6" />
        </button>
      </footer>

      {/* Status Bar */}
      <div className="relative z-10 px-6 py-3 flex justify-between items-center bg-white/2 border-t border-white/5">
        <div className="flex items-center gap-4">
          <div className="flex items-center gap-2">
            <div className={cn("w-1.5 h-1.5 rounded-full", state !== 'disconnected' ? "bg-green-500" : "bg-red-500")} />
            <span className="text-[9px] font-mono text-white/40 uppercase tracking-wider">System: {state !== 'disconnected' ? 'Stable' : 'Standby'}</span>
          </div>
          <div className="flex items-center gap-2 border-l border-white/10 pl-4">
            {batteryLevel !== null && (
              <>
                {batteryLevel <= 0.2 ? <BatteryLow className="w-3 h-3 text-red-500" /> : 
                 batteryLevel <= 0.6 ? <BatteryMedium className="w-3 h-3 text-yellow-500" /> : 
                 <BatteryFull className="w-3 h-3 text-green-500" />}
                <span className="text-[9px] font-mono text-white/40 uppercase tracking-wider">
                  {Math.round(batteryLevel * 100)}% {isCharging && '(Charging)'}
                </span>
              </>
            )}
          </div>
        </div>
        <div className="flex items-center gap-4">
          <span className="text-[9px] font-mono text-white/40 uppercase tracking-wider">Memory: Active</span>
          <span className="text-[9px] font-mono text-white/40 uppercase tracking-wider">v3.2-Live</span>
        </div>
      </div>
    </div>
  );
}
