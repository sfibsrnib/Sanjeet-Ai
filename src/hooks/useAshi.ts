import { useState, useEffect, useRef, useCallback } from 'react';
import { AudioStreamer } from '../lib/audio-streamer';
import { LiveSession } from '../lib/live-session';
import { VisionModule } from '../lib/vision-module';

export type AshiState = 'disconnected' | 'connecting' | 'listening' | 'speaking' | 'watching';

export interface PendingAction {
  id: string;
  type: 'open_url' | 'share';
  url?: string;
  data?: any;
  message: string;
  toolName: string;
}

export function useAshi(apiKey: string) {
  const [state, setState] = useState<AshiState>('disconnected');
  const [expression, setExpression] = useState<string | null>(null);
  const [isCameraActive, setIsCameraActive] = useState(false);
  const [pendingAction, setPendingAction] = useState<PendingAction | null>(null);

  const audioStreamerRef = useRef<AudioStreamer | null>(null);
  const liveSessionRef = useRef<LiveSession | null>(null);
  const visionModuleRef = useRef<VisionModule | null>(null);
  const detectionIntervalRef = useRef<number | null>(null);

  const onAudioChunk = useCallback((data: string) => {
    setState('speaking');
    audioStreamerRef.current?.playAudioChunk(data);
    setTimeout(() => setState(prev => prev === 'speaking' ? 'listening' : prev), 2000);
  }, []);

  const onAudioData = useCallback((data: string) => {
    liveSessionRef.current?.sendAudio(data);
  }, []);

  const startSession = async () => {
    if (!apiKey) {
      console.error('API Key is required');
      return;
    }

    try {
      audioStreamerRef.current = new AudioStreamer(onAudioData);
      liveSessionRef.current = new LiveSession(
        apiKey, 
        onAudioChunk, 
        (s) => setState(s as AshiState),
        (action) => setPendingAction(action)
      );
      
      await audioStreamerRef.current.start();
      await liveSessionRef.current.start();
    } catch (error) {
      console.error('Failed to start Ashi:', error);
      setState('disconnected');
    }
  };

  const stopSession = () => {
    audioStreamerRef.current?.stop();
    liveSessionRef.current?.stop();
    visionModuleRef.current?.stop();
    if (detectionIntervalRef.current) clearInterval(detectionIntervalRef.current);
    setState('disconnected');
    setPendingAction(null);
  };

  const clearPendingAction = () => {
    setPendingAction(null);
  };

  const toggleCamera = async (video: HTMLVideoElement, canvas: HTMLCanvasElement) => {
    if (isCameraActive) {
      visionModuleRef.current?.stop();
      if (detectionIntervalRef.current) clearInterval(detectionIntervalRef.current);
      setIsCameraActive(false);
    } else {
      if (!visionModuleRef.current) {
        visionModuleRef.current = new VisionModule();
        await visionModuleRef.current.loadModels();
      }
      await visionModuleRef.current.start(video, canvas);
      setIsCameraActive(true);

      detectionIntervalRef.current = window.setInterval(async () => {
        const result = await visionModuleRef.current?.detect();
        if (result) {
          setExpression(result.expression);
        } else {
          setExpression(null);
        }
      }, 500);
    }
  };

  useEffect(() => {
    return () => {
      stopSession();
    };
  }, []);

  return {
    state,
    expression,
    isCameraActive,
    pendingAction,
    startSession,
    stopSession,
    toggleCamera,
    clearPendingAction
  };
}
