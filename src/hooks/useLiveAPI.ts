/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useState, useEffect, useRef, useCallback } from 'react';
import { GoogleGenAI, Modality, LiveServerMessage } from "@google/genai";
import { float32ToInt16, arrayBufferToBase64, base64ToArrayBuffer, int16ToFloat32 } from '../lib/audio-utils';
import { SYSTEM_INSTRUCTION } from '../constants';

const MODEL = "gemini-3.1-flash-live-preview";

export function useLiveAPI() {
  const [isConnected, setIsConnected] = useState(false);
  const [isConnecting, setIsConnecting] = useState(false);
  const [isInterrupted, setIsInterrupted] = useState(false);
  const [transcript, setTranscript] = useState<string>("");
  const [userTranscript, setUserTranscript] = useState<string>("");
  const [error, setError] = useState<string | null>(null);

  const sessionRef = useRef<any>(null);
  const audioContextRef = useRef<AudioContext | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const processorRef = useRef<ScriptProcessorNode | null>(null);
  const audioQueueRef = useRef<Float32Array[]>([]);
  const isPlayingRef = useRef(false);
  const nextStartTimeRef = useRef(0);

  const stopAudio = useCallback(() => {
    if (audioContextRef.current) {
      // Clear queue and stop playback
      audioQueueRef.current = [];
      isPlayingRef.current = false;
    }
  }, []);

  const playQueuedAudio = useCallback(() => {
    if (!audioContextRef.current || audioQueueRef.current.length === 0 || isPlayingRef.current) return;

    isPlayingRef.current = true;
    const ctx = audioContextRef.current;

    const playNext = () => {
      if (audioQueueRef.current.length === 0) {
        isPlayingRef.current = false;
        return;
      }

      const float32Data = audioQueueRef.current.shift()!;
      const buffer = ctx.createBuffer(1, float32Data.length, 24000); 
      buffer.getChannelData(0).set(float32Data);

      const source = ctx.createBufferSource();
      source.buffer = buffer;
      source.connect(ctx.destination);

      const startTime = Math.max(ctx.currentTime, nextStartTimeRef.current);
      source.start(startTime);
      nextStartTimeRef.current = startTime + buffer.duration;

      source.onended = playNext;
    };

    playNext();
  }, []);

  const connect = useCallback(async () => {
    if (isConnected || isConnecting) return;

    setIsConnecting(true);
    setError(null);

    try {
      // Initialize AudioContext on user gesture
      if (!audioContextRef.current) {
        audioContextRef.current = new (window.AudioContext || (window as any).webkitAudioContext)({ sampleRate: 24000 });
      }
      
      if (audioContextRef.current.state === 'suspended') {
        await audioContextRef.current.resume();
      }

      const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });
      
      const sessionPromise = ai.live.connect({
        model: MODEL,
        callbacks: {
          onopen: async () => {
            setIsConnected(true);
            setIsConnecting(false);
            
            // Start microphone
            try {
              const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
              streamRef.current = stream;
              
              const source = audioContextRef.current!.createMediaStreamSource(stream);
              // Use a lower sample rate for input if needed, but 16kHz is standard for Live API input
              const processor = audioContextRef.current!.createScriptProcessor(4096, 1, 1);
              processorRef.current = processor;

              processor.onaudioprocess = (e) => {
                const inputData = e.inputBuffer.getChannelData(0);
                // Convert to 16kHz if the context is 24kHz
                // For simplicity, we'll just use the context rate and tell the API
                const pcmData = float32ToInt16(inputData);
                const base64Data = arrayBufferToBase64(pcmData.buffer);
                
                sessionPromise.then((session) => {
                  session.sendRealtimeInput({
                    audio: { data: base64Data, mimeType: `audio/pcm;rate=${audioContextRef.current!.sampleRate}` }
                  });
                });
              };

              source.connect(processor);
              processor.connect(audioContextRef.current!.destination);

              // Trigger initial greeting
              sessionPromise.then((session) => {
                session.sendRealtimeInput({
                  text: "Hello, please introduce yourself as Adriana's agent and greet the user."
                });
              });

            } catch (err) {
              console.error("Microphone access denied", err);
              setError("Microphone access denied. Please enable it in your browser settings.");
              disconnect();
            }
          },
          onmessage: async (message: LiveServerMessage) => {
            // Handle audio output
            const parts = message.serverContent?.modelTurn?.parts || [];
            for (const part of parts) {
              if (part.inlineData?.data) {
                const pcmBuffer = base64ToArrayBuffer(part.inlineData.data);
                const int16Data = new Int16Array(pcmBuffer);
                const float32Data = int16ToFloat32(int16Data);
                audioQueueRef.current.push(float32Data);
                playQueuedAudio();
              }

              if (part.text) {
                setTranscript(prev => prev + " " + part.text);
              }
            }

            // Handle interruption
            if (message.serverContent?.interrupted) {
              setIsInterrupted(true);
              stopAudio();
            }

            const userTranscriptPart = (message.serverContent as any)?.userTurn?.parts?.[0]?.text;
            if (userTranscriptPart) {
              setUserTranscript(prev => prev + " " + userTranscriptPart);
            }
          },
          onerror: (err) => {
            console.error("Live API Error:", err);
            setError("A connection error occurred. Please try again.");
            disconnect();
          },
          onclose: () => {
            setIsConnected(false);
            setIsConnecting(false);
          }
        },
        config: {
          responseModalities: [Modality.AUDIO],
          speechConfig: {
            voiceConfig: { prebuiltVoiceConfig: { voiceName: "Zephyr" } },
          },
          systemInstruction: SYSTEM_INSTRUCTION,
          outputAudioTranscription: {},
          inputAudioTranscription: {},
        },
      });

      sessionRef.current = await sessionPromise;
    } catch (err) {
      console.error("Failed to connect to Live API", err);
      setError("Failed to initialize the voice agent.");
      setIsConnecting(false);
    }
  }, [isConnected, isConnecting, playQueuedAudio, stopAudio]);

  const disconnect = useCallback(() => {
    if (sessionRef.current) {
      sessionRef.current.close();
      sessionRef.current = null;
    }

    if (processorRef.current) {
      processorRef.current.disconnect();
      processorRef.current = null;
    }

    if (streamRef.current) {
      streamRef.current.getTracks().forEach(track => track.stop());
      streamRef.current = null;
    }

    if (audioContextRef.current) {
      audioContextRef.current.close();
      audioContextRef.current = null;
    }

    setIsConnected(false);
    setIsConnecting(false);
    setTranscript("");
    setUserTranscript("");
    stopAudio();
  }, [stopAudio]);

  useEffect(() => {
    return () => {
      disconnect();
    };
  }, [disconnect]);

  return {
    isConnected,
    isConnecting,
    isInterrupted,
    transcript,
    userTranscript,
    error,
    connect,
    disconnect
  };
}
