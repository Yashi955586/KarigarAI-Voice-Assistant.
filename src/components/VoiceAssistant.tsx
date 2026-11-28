import { useCallback, useEffect, useRef, useState } from "react";
import {
  AlertCircle,
  Loader2,
  Mic,
  MicOff,
  PhoneOff,
  RotateCcw,
  Send,
  Square,
  Volume2,
} from "lucide-react";
import type { ProductFormData, TranscriptEntry, VoiceLanguage } from "../types.ts";
import {
  base64Pcm24kToAudioBuffer,
  downsampleTo16k,
  float32ToInt16Base64,
} from "../utils/audioPcm.ts";

interface VoiceAssistantProps {
  language: VoiceLanguage;
  onChangeLanguage: (lang: VoiceLanguage) => void;
  productContext: ProductFormData;
  onVoiceActiveChange?: (active: boolean) => void;
}

type ConnectionState = "idle" | "connecting" | "connected" | "error";

const STARTER_QUESTIONS: Record<VoiceLanguage, string[]> = {
  english: [
    "Is my current product price fair for online D2C buyers?",
    "How should I photograph handmade craft at home using daylight?",
    "What festive bundle idea works best for corporate gifting?",
  ],
  hindi: [
    "मेरे उत्पाद की कीमत ऑनलाइन बिक्री के लिए सही है या नहीं?",
    "घर पर मोबाइल से हस्तशिल्प की अच्छी फोटो कैसे लें?",
    "त्योहारों के मौसम में व्हाट्सएप से ज्यादा ऑर्डर कैसे लाएं?",
  ],
  hinglish: [
    "Mera product price online D2C buyers ke liye sahi hai kya?",
    "Phone se ghar par handmade craft ki clean photo kaise click karein?",
    "Diwali aur wedding season ke liye WhatsApp offer kaise banayein?",
  ],
};

function getFriendlyMicError(err: unknown): string {
  if (err instanceof DOMException) {
    if (err.name === "NotAllowedError" || err.name === "PermissionDeniedError") {
      return "Microphone permission was denied. Allow microphone access in your browser settings and try again.";
    }
    if (err.name === "NotFoundError" || err.name === "DevicesNotFoundError") {
      return "No microphone was found on this device. Please connect a microphone and try again.";
    }
    if (err.name === "NotReadableError" || err.name === "TrackStartError") {
      return "Your microphone is currently in use by another application.";
    }
  }
  return err instanceof Error
    ? err.message
    : "Unable to access microphone. Please check browser permissions.";
}

function createAudioContext(preferredSampleRate: number): AudioContext {
  try {
    return new AudioContext({ sampleRate: preferredSampleRate });
  } catch {
    return new AudioContext();
  }
}

export function VoiceAssistant({
  language,
  onChangeLanguage,
  productContext,
  onVoiceActiveChange,
}: VoiceAssistantProps) {
  const [connectionState, setConnectionState] = useState<ConnectionState>("idle");
  const [isMuted, setIsMuted] = useState(false);
  const [isAiSpeaking, setIsAiSpeaking] = useState(false);
  const [hasReplayableAudio, setHasReplayableAudio] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [transcripts, setTranscripts] = useState<TranscriptEntry[]>([]);
  const [liveUserDraft, setLiveUserDraft] = useState("");
  const [liveAiDraft, setLiveAiDraft] = useState("");
  const [textQuestion, setTextQuestion] = useState("");
  const [shareProductContext, setShareProductContext] = useState(true);

  const wsRef = useRef<WebSocket | null>(null);
  const isReadyRef = useRef(false);
  const isMutedRef = useRef(false);
  const mediaStreamRef = useRef<MediaStream | null>(null);
  const inputAudioCtxRef = useRef<AudioContext | null>(null);
  const outputAudioCtxRef = useRef<AudioContext | null>(null);
  const processorRef = useRef<ScriptProcessorNode | null>(null);
  const inputAnalyserRef = useRef<AnalyserNode | null>(null);
  const outputAnalyserRef = useRef<AnalyserNode | null>(null);
  const activeSourcesRef = useRef<Set<AudioBufferSourceNode>>(new Set());
  const nextStartTimeRef = useRef(0);
  const currentTurnAudioRef = useRef<string[]>([]);
  const lastTurnAudioRef = useRef<string[]>([]);
  const pendingUserTextRef = useRef("");
  const pendingAiTextRef = useRef("");
  const visualizerCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const animFrameRef = useRef<number | null>(null);
  const transcriptEndRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    onVoiceActiveChange?.(connectionState === "connected" || connectionState === "connecting");
  }, [connectionState, onVoiceActiveChange]);

  useEffect(() => {
    transcriptEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [transcripts, liveUserDraft, liveAiDraft]);

  const stopPlayback = useCallback(() => {
    for (const source of activeSourcesRef.current) {
      try {
        source.stop();
        source.disconnect();
      } catch {
        // Ignore already-stopped nodes
      }
    }
    activeSourcesRef.current.clear();
    nextStartTimeRef.current = 0;
    setIsAiSpeaking(false);
  }, []);

  const scheduleAudioChunk = useCallback(
    (base64Audio: string, recordInCurrentTurn: boolean) => {
      if (recordInCurrentTurn) {
        currentTurnAudioRef.current.push(base64Audio);
      }

      let outCtx = outputAudioCtxRef.current;
      if (!outCtx || outCtx.state === "closed") {
        outCtx = createAudioContext(24000);
        outputAudioCtxRef.current = outCtx;
      }
      if (outCtx.state === "suspended") {
        void outCtx.resume();
      }

      if (!outputAnalyserRef.current) {
        const analyser = outCtx.createAnalyser();
        analyser.fftSize = 128;
        analyser.connect(outCtx.destination);
        outputAnalyserRef.current = analyser;
      }

      const buffer = base64Pcm24kToAudioBuffer(outCtx, base64Audio);
      const source = outCtx.createBufferSource();
      source.buffer = buffer;
      source.connect(outputAnalyserRef.current);

      const now = outCtx.currentTime;
      const startAt = Math.max(now + 0.015, nextStartTimeRef.current);
      nextStartTimeRef.current = startAt + buffer.duration;

      activeSourcesRef.current.add(source);
      setIsAiSpeaking(true);

      source.onended = () => {
        activeSourcesRef.current.delete(source);
        if (activeSourcesRef.current.size === 0) {
          setIsAiSpeaking(false);
        }
      };

      source.start(startAt);
    },
    []
  );

  const flushTranscriptBuffers = useCallback(() => {
    const userDraft = pendingUserTextRef.current.trim();
    const aiDraft = pendingAiTextRef.current.trim();
    pendingUserTextRef.current = "";
    pendingAiTextRef.current = "";
    setLiveUserDraft("");
    setLiveAiDraft("");

    if (!userDraft && !aiDraft) return;
    const nowLabel = new Date().toLocaleTimeString([], {
      hour: "2-digit",
      minute: "2-digit",
    });

    setTranscripts((prev) => {
      const next = [...prev];
      if (userDraft) {
        next.push({
          id: `u-${Date.now()}-${Math.random()}`,
          role: "user",
          text: userDraft,
          timestamp: nowLabel,
        });
      }
      if (aiDraft) {
        next.push({
          id: `a-${Date.now()}-${Math.random()}`,
          role: "assistant",
          text: aiDraft,
          timestamp: nowLabel,
        });
      }
      return next;
    });
  }, []);

  const cleanupSession = useCallback(
    (preserveAudioCtxForReplay = true) => {
      isReadyRef.current = false;
      stopPlayback();

      if (processorRef.current) {
        try {
          processorRef.current.disconnect();
        } catch {
          // Ignore disconnect errors
        }
        processorRef.current.onaudioprocess = null;
        processorRef.current = null;
      }

      if (mediaStreamRef.current) {
        mediaStreamRef.current.getTracks().forEach((track) => track.stop());
        mediaStreamRef.current = null;
      }

      if (inputAudioCtxRef.current) {
        void inputAudioCtxRef.current.close().catch(() => undefined);
        inputAudioCtxRef.current = null;
      }
      inputAnalyserRef.current = null;

      if (!preserveAudioCtxForReplay && outputAudioCtxRef.current) {
        void outputAudioCtxRef.current.close().catch(() => undefined);
        outputAudioCtxRef.current = null;
        outputAnalyserRef.current = null;
      }

      if (wsRef.current) {
        const ws = wsRef.current;
        wsRef.current = null;
        try {
          if (ws.readyState === WebSocket.OPEN) {
            ws.send(JSON.stringify({ type: "stop" }));
          }
          ws.close();
        } catch {
          // Ignore close errors
        }
      }

      flushTranscriptBuffers();
      setIsMuted(false);
      isMutedRef.current = false;
    },
    [flushTranscriptBuffers, stopPlayback]
  );

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      cleanupSession(false);
      if (animFrameRef.current) cancelAnimationFrame(animFrameRef.current);
    };
  }, [cleanupSession]);

  // Real-time AnalyserNode waveform renderer
  useEffect(() => {
    const canvas = visualizerCanvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const draw = () => {
      const width = canvas.width;
      const height = canvas.height;
      ctx.clearRect(0, 0, width, height);

      const analyser = isAiSpeaking
        ? outputAnalyserRef.current
        : !isMutedRef.current && connectionState === "connected"
          ? inputAnalyserRef.current
          : null;

      const barCount = 36;
      const gap = 5;
      const barWidth = (width - gap * (barCount - 1)) / barCount;

      if (!analyser) {
        ctx.fillStyle = "rgba(250, 247, 242, 0.25)";
        for (let i = 0; i < barCount; i++) {
          const x = i * (barWidth + gap);
          const h = 4;
          ctx.fillRect(x, height / 2 - h / 2, barWidth, h);
        }
      } else {
        const freqData = new Uint8Array(analyser.frequencyBinCount);
        analyser.getByteFrequencyData(freqData);
        const step = Math.max(1, Math.floor(freqData.length / barCount));

        for (let i = 0; i < barCount; i++) {
          const val = freqData[Math.min(freqData.length - 1, i * step)] ?? 0;
          const norm = val / 255;
          const barH = Math.max(5, norm * (height - 10));
          const x = i * (barWidth + gap);
          const y = (height - barH) / 2;
          ctx.fillStyle = isAiSpeaking ? "#E6C782" : "#E87D52";
          ctx.fillRect(x, y, barWidth, barH);
        }
      }

      animFrameRef.current = requestAnimationFrame(draw);
    };

    animFrameRef.current = requestAnimationFrame(draw);
    return () => {
      if (animFrameRef.current) cancelAnimationFrame(animFrameRef.current);
    };
  }, [connectionState, isAiSpeaking]);

  const startVoiceSession = useCallback(
    async (overrideLanguage?: VoiceLanguage, initialPrompt?: string) => {
      setErrorMsg(null);
      cleanupSession(true);
      setConnectionState("connecting");

      if (!navigator.mediaDevices?.getUserMedia) {
        setConnectionState("error");
        setErrorMsg("This browser does not support microphone audio capture.");
        return;
      }

      let stream: MediaStream;
      try {
        stream = await navigator.mediaDevices.getUserMedia({
          audio: {
            channelCount: 1,
            echoCancellation: true,
            noiseSuppression: true,
            autoGainControl: true,
          },
        });
      } catch (err) {
        setConnectionState("error");
        setErrorMsg(getFriendlyMicError(err));
        return;
      }

      mediaStreamRef.current = stream;

      const inputCtx = createAudioContext(16000);
      inputAudioCtxRef.current = inputCtx;
      if (inputCtx.state === "suspended") {
        await inputCtx.resume();
      }

      if (!outputAudioCtxRef.current || outputAudioCtxRef.current.state === "closed") {
        outputAudioCtxRef.current = createAudioContext(24000);
      }
      if (outputAudioCtxRef.current.state === "suspended") {
        await outputAudioCtxRef.current.resume();
      }

      const source = inputCtx.createMediaStreamSource(stream);
      const inputAnalyser = inputCtx.createAnalyser();
      inputAnalyser.fftSize = 128;
      inputAnalyserRef.current = inputAnalyser;

      const processor = inputCtx.createScriptProcessor(4096, 1, 1);
      processorRef.current = processor;

      const silentGain = inputCtx.createGain();
      silentGain.gain.value = 0;

      source.connect(inputAnalyser);
      inputAnalyser.connect(processor);
      processor.connect(silentGain);
      silentGain.connect(inputCtx.destination);

      const protocol = window.location.protocol === "https:" ? "wss:" : "ws:";
      const ws = new WebSocket(`${protocol}//${window.location.host}/ws/live`);
      wsRef.current = ws;

      const activeLanguage = overrideLanguage ?? language;

      processor.onaudioprocess = (event) => {
        if (
          isMutedRef.current ||
          !isReadyRef.current ||
          !wsRef.current ||
          wsRef.current.readyState !== WebSocket.OPEN
        ) {
          return;
        }
        const channel = event.inputBuffer.getChannelData(0);
        const pcm16k = downsampleTo16k(channel, inputCtx.sampleRate);
        const base64 = float32ToInt16Base64(pcm16k);
        wsRef.current.send(JSON.stringify({ type: "audio", data: base64 }));
      };

      ws.onopen = () => {
        ws.send(
          JSON.stringify({
            type: "init",
            language: activeLanguage,
            productContext:
              shareProductContext && productContext.productName.trim()
                ? productContext
                : null,
          })
        );
      };

      ws.onmessage = (event) => {
        let msg: {
          type?: string;
          data?: string;
          text?: string;
          message?: string;
          reason?: string;
        };
        try {
          msg = JSON.parse(event.data as string);
        } catch {
          return;
        }

        if (msg.type === "ready") {
          isReadyRef.current = true;
          setConnectionState("connected");
          if (initialPrompt?.trim()) {
            ws.send(JSON.stringify({ type: "text", text: initialPrompt.trim() }));
            setTranscripts((prev) => [
              ...prev,
              {
                id: `u-${Date.now()}`,
                role: "user",
                text: initialPrompt.trim(),
                timestamp: new Date().toLocaleTimeString([], {
                  hour: "2-digit",
                  minute: "2-digit",
                }),
              },
            ]);
          }
          return;
        }

        if (msg.type === "audio" && msg.data) {
          scheduleAudioChunk(msg.data, true);
          return;
        }

        if (msg.type === "inputTranscript" && msg.text) {
          pendingUserTextRef.current += msg.text;
          setLiveUserDraft(pendingUserTextRef.current);
          return;
        }

        if (msg.type === "outputTranscript" && msg.text) {
          pendingAiTextRef.current += msg.text;
          setLiveAiDraft(pendingAiTextRef.current);
          return;
        }

        if (msg.type === "turnComplete") {
          if (currentTurnAudioRef.current.length > 0) {
            lastTurnAudioRef.current = [...currentTurnAudioRef.current];
            currentTurnAudioRef.current = [];
            setHasReplayableAudio(true);
          }
          flushTranscriptBuffers();
          return;
        }

        if (msg.type === "interrupted") {
          stopPlayback();
          if (currentTurnAudioRef.current.length > 0) {
            lastTurnAudioRef.current = [...currentTurnAudioRef.current];
            currentTurnAudioRef.current = [];
            setHasReplayableAudio(true);
          }
          flushTranscriptBuffers();
          return;
        }

        if (msg.type === "error") {
          setErrorMsg(msg.message || "Voice assistant encountered an error.");
          setConnectionState("error");
          cleanupSession(true);
          return;
        }

        if (msg.type === "closed") {
          if (currentTurnAudioRef.current.length > 0) {
            lastTurnAudioRef.current = [...currentTurnAudioRef.current];
            currentTurnAudioRef.current = [];
            setHasReplayableAudio(true);
          }
          cleanupSession(true);
          setConnectionState("idle");
        }
      };

      ws.onerror = () => {
        setErrorMsg("WebSocket connection to KarigarAI voice server failed.");
        setConnectionState("error");
        cleanupSession(true);
      };

      ws.onclose = () => {
        if (wsRef.current === ws) {
          cleanupSession(true);
          setConnectionState((prev) => (prev === "error" ? "error" : "idle"));
        }
      };
    },
    [
      cleanupSession,
      flushTranscriptBuffers,
      language,
      productContext,
      scheduleAudioChunk,
      shareProductContext,
      stopPlayback,
    ]
  );

  const handleEndSession = () => {
    cleanupSession(true);
    setConnectionState("idle");
  };

  const handleToggleMute = () => {
    const nextMuted = !isMuted;
    setIsMuted(nextMuted);
    isMutedRef.current = nextMuted;

    if (mediaStreamRef.current) {
      mediaStreamRef.current.getAudioTracks().forEach((track) => {
        track.enabled = !nextMuted;
      });
    }

    if (nextMuted && wsRef.current?.readyState === WebSocket.OPEN && isReadyRef.current) {
      wsRef.current.send(JSON.stringify({ type: "audioStreamEnd" }));
    }
  };

  const handleStopSpeaking = () => {
    stopPlayback();
  };

  const handleReplayLast = () => {
    if (lastTurnAudioRef.current.length === 0) return;
    stopPlayback();
    for (const chunk of lastTurnAudioRef.current) {
      scheduleAudioChunk(chunk, false);
    }
  };

  const handleLanguageSwitch = (nextLang: VoiceLanguage) => {
    onChangeLanguage(nextLang);
    if (connectionState === "connected" || connectionState === "connecting") {
      void startVoiceSession(nextLang);
    }
  };

  const handleSendTextQuestion = (prompt?: string) => {
    const textToSend = (prompt ?? textQuestion).trim();
    if (!textToSend) return;

    if (connectionState !== "connected" || !wsRef.current || !isReadyRef.current) {
      if (!prompt) setTextQuestion("");
      void startVoiceSession(language, textToSend);
      return;
    }

    wsRef.current.send(JSON.stringify({ type: "text", text: textToSend }));
    setTranscripts((prev) => [
      ...prev,
      {
        id: `u-${Date.now()}`,
        role: "user",
        text: textToSend,
        timestamp: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
      },
    ]);
    if (!prompt) setTextQuestion("");
  };

  return (
    <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
      {/* Left: Voice Console */}
      <div className="rounded-2xl bg-[#113C2E] p-6 text-[#FAF7F2] sm:p-8 lg:col-span-5">
        <div className="flex items-center justify-between gap-4 border-b border-[#FAF7F2]/15 pb-4">
          <div>
            <h2 className="font-display text-2xl font-semibold">Live Voice Coach</h2>
            <p className="mt-1 text-xs text-[#D7DFD8]">
              Powered by Gemini Live · Real-time spoken advice
            </p>
          </div>
          <div className="flex items-center gap-2 text-xs font-medium">
            {connectionState === "connected" && (
              <span className="h-2 w-2 rounded-full bg-[#E87D52]" aria-hidden="true" />
            )}
            <span className="text-[#E6C782]">
              {connectionState === "connected"
                ? isAiSpeaking
                  ? "Coach speaking"
                  : isMuted
                    ? "Mic muted"
                    : "Listening"
                : connectionState === "connecting"
                  ? "Connecting..."
                  : "Standby"}
            </span>
          </div>
        </div>

        {/* Language Selector */}
        <div className="mt-5">
          <span className="block text-xs font-semibold text-[#E6C782]">
            Conversation Language
          </span>
          <div className="mt-2 grid grid-cols-3 gap-1.5 rounded-lg bg-[#0B2A20] p-1">
            {(
              [
                { id: "english", label: "English" },
                { id: "hindi", label: "हिंदी (Hindi)" },
                { id: "hinglish", label: "Hinglish" },
              ] as { id: VoiceLanguage; label: string }[]
            ).map((opt) => {
              const active = language === opt.id;
              return (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => handleLanguageSwitch(opt.id)}
                  className={`rounded-md py-2 text-xs font-semibold transition-colors cursor-pointer ${
                    active
                      ? "bg-[#C85223] text-[#FAF7F2]"
                      : "text-[#D7DFD8] hover:text-white"
                  }`}
                >
                  {opt.label}
                </button>
              );
            })}
          </div>
        </div>

        {/* Product Context Toggle */}
        <div className="mt-4 flex items-center justify-between gap-3 rounded-lg border border-[#FAF7F2]/15 bg-[#0B2A20]/60 px-3.5 py-2.5">
          <div className="min-w-0">
            <p className="truncate text-xs font-medium text-[#FAF7F2]">
              {productContext.productName.trim()
                ? `Product context: ${productContext.productName}`
                : "No active product entered yet"}
            </p>
            <p className="text-[11px] text-[#D7DFD8]/75">
              {productContext.price ? `₹${productContext.price} · ${productContext.location}` : "General craft coaching"}
            </p>
          </div>
          <label className="inline-flex cursor-pointer items-center gap-1.5 text-xs text-[#E6C782] shrink-0">
            <input
              type="checkbox"
              checked={shareProductContext}
              onChange={(e) => setShareProductContext(e.target.checked)}
              className="h-4 w-4 accent-[#C85223]"
            />
            <span>Share</span>
          </label>
        </div>

        {/* Real Audio Waveform */}
        <div className="mt-6 rounded-xl border border-[#FAF7F2]/15 bg-[#0B2A20] p-4">
          <canvas
            ref={visualizerCanvasRef}
            width={420}
            height={72}
            className="h-[72px] w-full"
            aria-label="Live audio activity meter"
          />
        </div>

        {/* Primary Microphone Controls */}
        <div className="mt-6 space-y-3">
          {connectionState === "idle" || connectionState === "error" ? (
            <button
              type="button"
              onClick={() => void startVoiceSession()}
              className="flex w-full items-center justify-center gap-2.5 rounded-lg bg-[#C85223] px-5 py-3.5 text-sm font-semibold text-[#FAF7F2] hover:bg-[#AD441B] transition-colors cursor-pointer"
            >
              <Mic className="h-4 w-4" />
              <span>Start Voice Conversation</span>
            </button>
          ) : (
            <button
              type="button"
              onClick={handleEndSession}
              disabled={connectionState === "connecting"}
              className="flex w-full items-center justify-center gap-2.5 rounded-lg bg-[#FAF7F2] px-5 py-3.5 text-sm font-semibold text-[#113C2E] hover:bg-[#E5DEC9] disabled:opacity-60 transition-colors cursor-pointer"
            >
              {connectionState === "connecting" ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  <span>Connecting to Gemini Live...</span>
                </>
              ) : (
                <>
                  <PhoneOff className="h-4 w-4 text-[#C85223]" />
                  <span>End Voice Session</span>
                </>
              )}
            </button>
          )}

          {/* Mute, Stop Speaking, Replay */}
          <div className="grid grid-cols-3 gap-2">
            <button
              type="button"
              onClick={handleToggleMute}
              disabled={connectionState !== "connected"}
              className={`flex items-center justify-center gap-1.5 rounded-lg border px-3 py-2.5 text-xs font-semibold transition-colors cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed ${
                isMuted
                  ? "border-[#E6C782] bg-[#E6C782]/15 text-[#E6C782]"
                  : "border-[#FAF7F2]/20 bg-[#0B2A20] text-[#FAF7F2] hover:border-[#FAF7F2]/50"
              }`}
            >
              {isMuted ? <MicOff className="h-3.5 w-3.5" /> : <Mic className="h-3.5 w-3.5" />}
              <span>{isMuted ? "Unmute" : "Mute"}</span>
            </button>

            <button
              type="button"
              onClick={handleStopSpeaking}
              disabled={!isAiSpeaking}
              className="flex items-center justify-center gap-1.5 rounded-lg border border-[#FAF7F2]/20 bg-[#0B2A20] px-3 py-2.5 text-xs font-semibold text-[#FAF7F2] hover:border-[#FAF7F2]/50 disabled:opacity-40 disabled:cursor-not-allowed transition-colors cursor-pointer"
            >
              <Square className="h-3.5 w-3.5 fill-current" />
              <span>Stop Audio</span>
            </button>

            <button
              type="button"
              onClick={handleReplayLast}
              disabled={!hasReplayableAudio}
              className="flex items-center justify-center gap-1.5 rounded-lg border border-[#FAF7F2]/20 bg-[#0B2A20] px-3 py-2.5 text-xs font-semibold text-[#FAF7F2] hover:border-[#FAF7F2]/50 disabled:opacity-40 disabled:cursor-not-allowed transition-colors cursor-pointer"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              <span>Replay</span>
            </button>
          </div>
        </div>

        {errorMsg && (
          <div
            role="alert"
            className="mt-5 flex items-start gap-2.5 rounded-lg border border-[#E87D52]/50 bg-[#C85223]/20 p-3.5 text-xs leading-relaxed text-[#FAF7F2]"
          >
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-[#E6C782]" />
            <span>{errorMsg}</span>
          </div>
        )}
      </div>

      {/* Right: Transcript + Guided Business Questions */}
      <div className="flex flex-col justify-between rounded-2xl border border-[#E5DEC9] bg-white p-6 sm:p-8 lg:col-span-7">
        <div>
          <div className="flex items-center justify-between gap-4 border-b border-[#E5DEC9] pb-4">
            <div>
              <h3 className="font-display text-2xl font-semibold text-[#113C2E]">
                Conversation &amp; Business Coaching
              </h3>
              <p className="mt-1 text-xs text-[#565C58]">
                Ask about pricing margins, packaging, Instagram Reels, or craft fairs.
              </p>
            </div>
            {transcripts.length > 0 && (
              <button
                type="button"
                onClick={() => setTranscripts([])}
                className="text-xs font-semibold text-[#565C58] hover:text-[#1C201E] cursor-pointer"
              >
                Clear log
              </button>
            )}
          </div>

          {/* Starter Questions */}
          <div className="mt-4">
            <p className="text-xs font-semibold text-[#565C58]">
              Suggested questions in{" "}
              <span className="capitalize text-[#113C2E]">{language}</span>:
            </p>
            <div className="mt-2 flex flex-col gap-2">
              {STARTER_QUESTIONS[language].map((q) => (
                <button
                  key={q}
                  type="button"
                  onClick={() => handleSendTextQuestion(q)}
                  className="flex items-center justify-between gap-3 rounded-lg border border-[#E5DEC9] bg-[#FAF7F2] px-3.5 py-2.5 text-left text-xs font-medium text-[#1C201E] hover:border-[#C85223] transition-colors cursor-pointer"
                >
                  <span>{q}</span>
                  <Volume2 className="h-3.5 w-3.5 shrink-0 text-[#C85223]" />
                </button>
              ))}
            </div>
          </div>

          {/* Transcript Log */}
          <div className="mt-5 h-[280px] overflow-y-auto rounded-xl border border-[#E5DEC9] bg-[#FAF7F2] p-4 space-y-3">
            {transcripts.length === 0 && !liveUserDraft && !liveAiDraft ? (
              <div className="flex h-full flex-col items-center justify-center text-center px-4">
                <Mic className="h-6 w-6 text-[#C85223]" />
                <p className="mt-2.5 text-sm font-medium text-[#1C201E]">
                  Start the voice session and speak naturally
                </p>
                <p className="mt-1 max-w-sm text-xs text-[#565C58]">
                  Live speech transcripts appear here as you speak with your coach in{" "}
                  <span className="capitalize font-medium">{language}</span>.
                </p>
              </div>
            ) : (
              <>
                {transcripts.map((entry) => (
                  <div
                    key={entry.id}
                    className={`flex flex-col ${
                      entry.role === "user" ? "items-end" : "items-start"
                    }`}
                  >
                    <div
                      className={`max-w-[85%] rounded-xl px-4 py-2.5 text-sm leading-relaxed ${
                        entry.role === "user"
                          ? "bg-[#113C2E] text-[#FAF7F2]"
                          : "border border-[#E5DEC9] bg-white text-[#1C201E]"
                      }`}
                    >
                      <p>{entry.text}</p>
                    </div>
                    <span className="mt-1 text-[11px] text-[#565C58] font-mono tabular-nums">
                      {entry.role === "user" ? "You" : "KarigarAI"} · {entry.timestamp}
                    </span>
                  </div>
                ))}

                {liveUserDraft.trim() && (
                  <div className="flex flex-col items-end">
                    <div className="max-w-[85%] rounded-xl bg-[#113C2E]/85 px-4 py-2.5 text-sm leading-relaxed text-[#FAF7F2]">
                      <p>{liveUserDraft}</p>
                    </div>
                    <span className="mt-1 text-[11px] text-[#565C58]">You · Speaking</span>
                  </div>
                )}

                {liveAiDraft.trim() && (
                  <div className="flex flex-col items-start">
                    <div className="max-w-[85%] rounded-xl border border-[#E5DEC9] bg-white px-4 py-2.5 text-sm leading-relaxed text-[#1C201E]">
                      <p>{liveAiDraft}</p>
                    </div>
                    <span className="mt-1 text-[11px] text-[#565C58]">KarigarAI · Speaking</span>
                  </div>
                )}
              </>
            )}
            <div ref={transcriptEndRef} />
          </div>
        </div>

        {/* Optional text input during live voice call */}
        <form
          onSubmit={(e) => {
            e.preventDefault();
            handleSendTextQuestion();
          }}
          className="mt-4 flex items-center gap-2"
        >
          <input
            type="text"
            value={textQuestion}
            onChange={(e) => setTextQuestion(e.target.value)}
            placeholder="Or type a follow-up question for a spoken reply..."
            className="flex-1 rounded-lg border border-[#D9D0BE] bg-[#FAF7F2] px-3.5 py-2.5 text-sm text-[#1C201E] placeholder:text-[#565C58]/60"
          />
          <button
            type="submit"
            disabled={!textQuestion.trim()}
            className="inline-flex items-center gap-1.5 rounded-lg bg-[#113C2E] px-4 py-2.5 text-sm font-semibold text-[#FAF7F2] hover:bg-[#1A5240] disabled:opacity-40 transition-colors cursor-pointer"
          >
            <Send className="h-4 w-4" />
            <span>Ask</span>
          </button>
        </form>
      </div>
    </div>
  );
}
