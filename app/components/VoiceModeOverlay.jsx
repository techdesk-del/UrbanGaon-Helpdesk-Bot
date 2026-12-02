"use client";

/**
 * app/components/VoiceModeOverlay.jsx
 *
 * Interactive full-screen / modal Conversational Voice Mode for UrbanGaon Assist.
 *
 * Pipeline:
 * 1. Captures microphone audio via MediaRecorder + Web Audio API AnalyserNode (live volume & VAD silence auto-stop).
 * 2. Sends recorded audio to POST /api/voice/transcribe (Gemini Multimodal) for accurate multilingual STT
 *    across Hindi, English, Hinglish, and any other world language.
 * 3. Sends transcribed prompt to POST /api/chat with { voiceMode: true, preferredLanguage } so responses
 *    are concise, factual, spoken-friendly, and strictly in the user's language.
 * 4. Automatically reads the response aloud in the matching language voice and optionally loops back to listening.
 */

import { useState, useEffect, useRef, useCallback } from "react";
import {
  Mic,
  Square,
  Volume2,
  VolumeX,
  X,
  Loader2,
  Languages,
  RefreshCw,
  AlertCircle,
} from "lucide-react";
import {
  VOICE_LANGUAGES,
  getSupportedAudioMimeType,
  speakText,
} from "@/lib/voiceUtils";
import { buildWhatsAppLink } from "@/lib/whatsapp";

const MAX_RECORD_MS = 35000;
const MIN_RECORD_MS = 850;
const SILENCE_HOLD_MS = 1650;
const SPEECH_RMS_THRESHOLD = 0.032;

export default function VoiceModeOverlay({
  isOpen,
  onClose,
  selectedLang,
  onSelectLang,
  onSendVoiceMessage,
  hrNumber,
}) {
  // phase: "idle" | "listening" | "transcribing" | "thinking" | "speaking"
  const [phase, setPhase] = useState("idle");
  const [autoListen, setAutoListen] = useState(true);
  const [autoSpeak, setAutoSpeak] = useState(true);
  const [micLevel, setMicLevel] = useState(0);
  const [transcript, setTranscript] = useState("");
  const [detectedLangLabel, setDetectedLangLabel] = useState("");
  const [replyText, setReplyText] = useState("");
  const [needsHR, setNeedsHR] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");

  const isOpenRef = useRef(isOpen);
  const autoListenRef = useRef(autoListen);
  const autoSpeakRef = useRef(autoSpeak);
  const selectedLangRef = useRef(selectedLang);

  const mediaRecorderRef = useRef(null);
  const mediaStreamRef = useRef(null);
  const audioCtxRef = useRef(null);
  const rafIdRef = useRef(null);
  const chunksRef = useRef([]);
  const cancelSpeechRef = useRef(null);
  const discardRecordingRef = useRef(false);
  const startListeningRef = useRef(null);
  const onSendVoiceMessageRef = useRef(onSendVoiceMessage);

  useEffect(() => {
    onSendVoiceMessageRef.current = onSendVoiceMessage;
  }, [onSendVoiceMessage]);

  useEffect(() => {
    isOpenRef.current = isOpen;
  }, [isOpen]);

  useEffect(() => {
    autoListenRef.current = autoListen;
  }, [autoListen]);

  useEffect(() => {
    autoSpeakRef.current = autoSpeak;
  }, [autoSpeak]);

  useEffect(() => {
    selectedLangRef.current = selectedLang;
  }, [selectedLang]);

  const cleanupRecording = useCallback(() => {
    if (rafIdRef.current) {
      cancelAnimationFrame(rafIdRef.current);
      rafIdRef.current = null;
    }

    const mr = mediaRecorderRef.current;
    mediaRecorderRef.current = null;
    if (mr && mr.state !== "inactive") {
      try {
        mr.stop();
      } catch {
        // Ignore stop errors
      }
    }

    if (mediaStreamRef.current) {
      mediaStreamRef.current.getTracks().forEach((t) => {
        try {
          t.stop();
        } catch {
          // Ignore track errors
        }
      });
      mediaStreamRef.current = null;
    }

    if (audioCtxRef.current) {
      try {
        audioCtxRef.current.close();
      } catch {
        // Ignore close errors
      }
      audioCtxRef.current = null;
    }

    setMicLevel(0);
  }, []);

  const stopAll = useCallback(() => {
    discardRecordingRef.current = true;
    cleanupRecording();
    if (cancelSpeechRef.current) {
      cancelSpeechRef.current();
      cancelSpeechRef.current = null;
    }
    setPhase("idle");
  }, [cleanupRecording]);

  const handleClose = useCallback(() => {
    stopAll();
    onClose();
  }, [stopAll, onClose]);

  const stopAndProcessRecording = useCallback(() => {
    discardRecordingRef.current = false;
    if (rafIdRef.current) {
      cancelAnimationFrame(rafIdRef.current);
      rafIdRef.current = null;
    }
    const mr = mediaRecorderRef.current;
    if (mr && mr.state !== "inactive") {
      try {
        mr.stop();
      } catch {
        cleanupRecording();
        setPhase("idle");
      }
    }
  }, [cleanupRecording]);

  const handleAudioComplete = useCallback(
    async (audioBlob) => {
      if (!isOpenRef.current || discardRecordingRef.current) {
        return;
      }

      if (!audioBlob || audioBlob.size < 200) {
        setPhase("idle");
        setErrorMsg("No audio captured. Tap the microphone and speak clearly.");
        return;
      }

      setPhase("transcribing");
      setErrorMsg("");

      try {
        const formData = new FormData();
        formData.append("audio", audioBlob, "voice.webm");
        formData.append("languageHint", selectedLangRef.current || "auto");

        const transcribeRes = await fetch("/api/voice/transcribe", {
          method: "POST",
          body: formData,
        });

        const transcribeData = await transcribeRes.json().catch(() => ({}));
        if (!transcribeRes.ok) {
          throw new Error(transcribeData.error || "Transcription failed.");
        }

        if (!isOpenRef.current) return;

        if (transcribeData.empty || !transcribeData.transcript) {
          setPhase("idle");
          setErrorMsg("Didn't catch any speech. Tap the mic to speak again.");
          return;
        }

        const spokenText = transcribeData.transcript;
        const detectedCode =
          transcribeData.languageCode ||
          (selectedLangRef.current !== "auto" ? selectedLangRef.current : "en-IN");

        setTranscript(spokenText);
        if (transcribeData.languageName) {
          setDetectedLangLabel(transcribeData.languageName);
        }

        setPhase("thinking");
        setReplyText("");
        setNeedsHR(false);

        const chatResult = await onSendVoiceMessageRef.current(spokenText, {
          preferredLanguage:
            selectedLangRef.current !== "auto" ? selectedLangRef.current : detectedCode,
          onStreamToken: (partial) => {
            if (isOpenRef.current) {
              setReplyText(partial);
            }
          },
        });

        if (!isOpenRef.current) return;

        if (chatResult?.error) {
          throw new Error(chatResult.error);
        }

        const finalReply = chatResult?.replyText || "";
        setReplyText(finalReply);
        setNeedsHR(Boolean(chatResult?.needsHR));

        if (autoSpeakRef.current && finalReply) {
          setPhase("speaking");
          cancelSpeechRef.current = speakText({
            text: finalReply,
            preferredLang: detectedCode,
            onEnd: () => {
              cancelSpeechRef.current = null;
              if (!isOpenRef.current) return;
              if (autoListenRef.current) {
                setTimeout(() => {
                  if (isOpenRef.current && autoListenRef.current) {
                    startListeningRef.current?.();
                  }
                }, 350);
              } else {
                setPhase("idle");
              }
            },
            onError: () => {
              cancelSpeechRef.current = null;
              if (isOpenRef.current) setPhase("idle");
            },
          });
        } else {
          setPhase("idle");
        }
      } catch (err) {
        if (isOpenRef.current) {
          setErrorMsg(err.message || "Voice request failed. Please try again.");
          setPhase("idle");
        }
      }
    },
    []
  );

  const startListening = useCallback(async () => {
    if (!isOpenRef.current) return;

    // Interrupt TTS if currently speaking
    if (cancelSpeechRef.current) {
      cancelSpeechRef.current();
      cancelSpeechRef.current = null;
    }

    cleanupRecording();
    setErrorMsg("");

    if (
      typeof navigator === "undefined" ||
      !navigator.mediaDevices ||
      !navigator.mediaDevices.getUserMedia ||
      typeof MediaRecorder === "undefined"
    ) {
      setErrorMsg("Microphone recording is not supported in this browser.");
      setPhase("idle");
      return;
    }

    try {
      discardRecordingRef.current = false;
      const stream = await navigator.mediaDevices.getUserMedia({
        audio: {
          echoCancellation: true,
          noiseSuppression: true,
          autoGainControl: true,
        },
      });

      if (!isOpenRef.current) {
        stream.getTracks().forEach((t) => t.stop());
        return;
      }

      mediaStreamRef.current = stream;
      chunksRef.current = [];

      const mimeType = getSupportedAudioMimeType();
      const recorder = mimeType
        ? new MediaRecorder(stream, { mimeType })
        : new MediaRecorder(stream);

      mediaRecorderRef.current = recorder;

      recorder.ondataavailable = (e) => {
        if (e.data && e.data.size > 0) {
          chunksRef.current.push(e.data);
        }
      };

      recorder.onstop = () => {
        const blobType = recorder.mimeType || mimeType || "audio/webm";
        const recordedBlob = new Blob(chunksRef.current, { type: blobType });
        const wasDiscarded = discardRecordingRef.current;
        cleanupRecording();
        if (!wasDiscarded && isOpenRef.current) {
          handleAudioComplete(recordedBlob);
        }
      };

      // Setup Web Audio AnalyserNode for live waveform & silence auto-stop
      const AudioContextCtor = window.AudioContext || window.webkitAudioContext;
      const audioCtx = new AudioContextCtor();
      audioCtxRef.current = audioCtx;
      const source = audioCtx.createMediaStreamSource(stream);
      const analyser = audioCtx.createAnalyser();
      analyser.fftSize = 512;
      source.connect(analyser);

      const dataArray = new Uint8Array(analyser.fftSize);
      const startedAt = Date.now();
      let heardSpeech = false;
      let silenceStartedAt = null;

      const tick = () => {
        if (!mediaRecorderRef.current || mediaRecorderRef.current.state !== "recording") {
          return;
        }

        analyser.getByteTimeDomainData(dataArray);
        let sumSq = 0;
        for (let i = 0; i < dataArray.length; i++) {
          const norm = (dataArray[i] - 128) / 128;
          sumSq += norm * norm;
        }
        const rms = Math.sqrt(sumSq / dataArray.length);
        setMicLevel(Math.min(1, rms * 6));

        const now = Date.now();
        const elapsed = now - startedAt;

        if (rms >= SPEECH_RMS_THRESHOLD) {
          heardSpeech = true;
          silenceStartedAt = null;
        } else if (heardSpeech && elapsed >= MIN_RECORD_MS) {
          if (!silenceStartedAt) {
            silenceStartedAt = now;
          } else if (now - silenceStartedAt >= SILENCE_HOLD_MS) {
            stopAndProcessRecording();
            return;
          }
        }

        if (elapsed >= MAX_RECORD_MS) {
          stopAndProcessRecording();
          return;
        }

        rafIdRef.current = requestAnimationFrame(tick);
      };

      recorder.start(250);
      setPhase("listening");
      rafIdRef.current = requestAnimationFrame(tick);
    } catch (err) {
      cleanupRecording();
      setPhase("idle");
      if (err?.name === "NotAllowedError" || err?.name === "PermissionDeniedError") {
        setErrorMsg("Microphone permission blocked. Please allow microphone access in your browser.");
      } else if (err?.name === "NotFoundError") {
        setErrorMsg("No microphone found on this device.");
      } else {
        setErrorMsg("Could not start microphone: " + (err?.message || "Unknown error"));
      }
    }
  }, [cleanupRecording, handleAudioComplete, stopAndProcessRecording]);

  useEffect(() => {
    startListeningRef.current = startListening;
  }, [startListening]);

  // Auto-start listening on mount; release microphone & speech on unmount without setState
  useEffect(() => {
    const timer = setTimeout(() => {
      startListeningRef.current?.();
    }, 0);

    return () => {
      clearTimeout(timer);
      discardRecordingRef.current = true;
      if (rafIdRef.current) {
        cancelAnimationFrame(rafIdRef.current);
        rafIdRef.current = null;
      }
      const mr = mediaRecorderRef.current;
      mediaRecorderRef.current = null;
      if (mr && mr.state !== "inactive") {
        try {
          mr.stop();
        } catch {
          // Ignore
        }
      }
      if (mediaStreamRef.current) {
        mediaStreamRef.current.getTracks().forEach((t) => {
          try {
            t.stop();
          } catch {
            // Ignore
          }
        });
        mediaStreamRef.current = null;
      }
      if (audioCtxRef.current) {
        try {
          audioCtxRef.current.close();
        } catch {
          // Ignore
        }
        audioCtxRef.current = null;
      }
      if (cancelSpeechRef.current) {
        cancelSpeechRef.current();
        cancelSpeechRef.current = null;
      }
    };
  }, []);

  if (!isOpen) return null;

  const orbScale = phase === "listening" ? 1 + micLevel * 0.28 : 1;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/65 backdrop-blur-md p-4"
      role="dialog"
      aria-modal="true"
      aria-label="UrbanGaon Voice Mode"
    >
      <div className="relative w-full max-w-lg rounded-3xl bg-white border border-slate-200 shadow-2xl overflow-hidden flex flex-col">
        {/* Top bar */}
        <div className="flex items-center justify-between gap-3 px-5 py-4 border-b border-slate-100 bg-slate-50/70">
          <div className="flex items-center gap-2.5">
            <img
              src="/urbangaon-icon.png"
              alt="UrbanGaon"
              className="w-7 h-7 rounded-lg object-cover shadow-2xs"
            />
            <div>
              <h2 className="text-sm font-bold text-slate-900 leading-tight">
                UrbanGaon Voice Mode
              </h2>
              <p className="text-[11px] text-slate-500 font-medium">
                Speak in Hindi, English, or any language
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={handleClose}
            className="p-2 rounded-xl text-slate-400 hover:text-slate-700 hover:bg-slate-200/70 transition"
            aria-label="Close voice mode"
          >
            <X size={18} />
          </button>
        </div>

        {/* Language & Controls bar */}
        <div className="flex flex-wrap items-center justify-between gap-2 px-5 py-3 bg-white border-b border-slate-100">
          <div className="flex items-center gap-2">
            <Languages size={14} className="text-indigo-600" />
            <select
              value={selectedLang}
              onChange={(e) => onSelectLang(e.target.value)}
              aria-label="Voice language"
              className="text-xs font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200/70 border border-slate-200 rounded-lg px-2.5 py-1.5 focus:outline-none focus:ring-2 focus:ring-indigo-500/30"
            >
              {VOICE_LANGUAGES.map((lang) => (
                <option key={lang.code} value={lang.code}>
                  {lang.label}
                </option>
              ))}
            </select>
            {detectedLangLabel && (
              <span className="text-[11px] font-semibold px-2 py-0.5 rounded-full bg-indigo-50 text-indigo-700 border border-indigo-200">
                {detectedLangLabel}
              </span>
            )}
          </div>

          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => {
                const next = !autoSpeak;
                setAutoSpeak(next);
                if (!next && cancelSpeechRef.current) {
                  cancelSpeechRef.current();
                  cancelSpeechRef.current = null;
                  if (phase === "speaking") setPhase("idle");
                }
              }}
              className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-[11px] font-semibold border transition ${
                autoSpeak
                  ? "bg-indigo-50 text-indigo-700 border-indigo-200"
                  : "bg-slate-100 text-slate-500 border-slate-200"
              }`}
              title="Toggle voice replies"
            >
              {autoSpeak ? <Volume2 size={13} /> : <VolumeX size={13} />}
              <span>{autoSpeak ? "Voice On" : "Muted"}</span>
            </button>

            <button
              type="button"
              onClick={() => setAutoListen((v) => !v)}
              className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-[11px] font-semibold border transition ${
                autoListen
                  ? "bg-emerald-50 text-emerald-700 border-emerald-200"
                  : "bg-slate-100 text-slate-500 border-slate-200"
              }`}
              title="Automatically listen for follow-up questions after reply"
            >
              <RefreshCw size={12} />
              <span>Hands-Free</span>
            </button>
          </div>
        </div>

        {/* Center Voice Orb */}
        <div className="flex flex-col items-center justify-center px-6 py-8 bg-gradient-to-b from-slate-50/50 to-white">
          <div className="relative flex items-center justify-center w-36 h-36">
            {phase === "listening" && (
              <span
                className="absolute inset-0 rounded-full bg-indigo-500/15 animate-ping"
                style={{ animationDuration: "1.6s" }}
              />
            )}
            {phase === "speaking" && (
              <span
                className="absolute inset-1 rounded-full bg-emerald-500/20 animate-ping"
                style={{ animationDuration: "1.4s" }}
              />
            )}

            <button
              type="button"
              onClick={() => {
                if (phase === "listening") {
                  stopAndProcessRecording();
                } else if (phase === "speaking" || phase === "idle") {
                  startListening();
                }
              }}
              disabled={phase === "transcribing" || phase === "thinking"}
              style={{ transform: `scale(${orbScale})` }}
              className={`relative z-10 w-24 h-24 rounded-full flex items-center justify-center text-white shadow-xl transition-all duration-150 focus:outline-none focus:ring-4 ${
                phase === "listening"
                  ? "bg-gradient-to-br from-rose-500 to-indigo-600 focus:ring-rose-500/30"
                  : phase === "speaking"
                  ? "bg-gradient-to-br from-emerald-500 to-teal-600 focus:ring-emerald-500/30"
                  : phase === "transcribing" || phase === "thinking"
                  ? "bg-indigo-500 cursor-wait"
                  : "bg-gradient-to-br from-indigo-600 to-blue-600 hover:from-indigo-700 hover:to-blue-700 focus:ring-indigo-500/30"
              }`}
              aria-label={
                phase === "listening"
                  ? "Stop and send"
                  : phase === "speaking"
                  ? "Interrupt and speak"
                  : "Start listening"
              }
            >
              {phase === "listening" ? (
                <Square size={26} fill="currentColor" />
              ) : phase === "transcribing" || phase === "thinking" ? (
                <Loader2 size={30} className="animate-spin" />
              ) : phase === "speaking" ? (
                <Volume2 size={30} />
              ) : (
                <Mic size={30} />
              )}
            </button>
          </div>

          {/* State status label */}
          <p className="mt-4 text-sm font-bold text-slate-800">
            {phase === "listening" && "Listening… speak naturally (tap to send)"}
            {phase === "transcribing" && "Understanding your speech…"}
            {phase === "thinking" && "Searching company policies…"}
            {phase === "speaking" && "Speaking reply… (tap orb to interrupt)"}
            {phase === "idle" && "Tap microphone to speak"}
          </p>

          {errorMsg && (
            <div className="mt-3 flex items-center gap-2 text-xs text-red-600 bg-red-50 border border-red-200 rounded-xl px-3.5 py-2 max-w-md text-left">
              <AlertCircle size={15} className="flex-shrink-0" />
              <span>{errorMsg}</span>
            </div>
          )}
        </div>

        {/* Live Transcript & Reply Preview */}
        {(transcript || replyText) && (
          <div className="px-5 pb-5 space-y-2.5 max-h-56 overflow-y-auto thin-scrollbar">
            {transcript && (
              <div className="rounded-2xl bg-indigo-50/70 border border-indigo-100 px-4 py-2.5">
                <p className="text-[10px] font-bold uppercase tracking-wider text-indigo-600 mb-0.5">
                  You said
                </p>
                <p className="text-xs sm:text-sm text-slate-800 font-medium leading-relaxed">
                  {transcript}
                </p>
              </div>
            )}

            {replyText && (
              <div className="rounded-2xl bg-slate-50 border border-slate-200/80 px-4 py-3">
                <p className="text-[10px] font-bold uppercase tracking-wider text-slate-500 mb-0.5">
                  UrbanGaon Assist
                </p>
                <p className="text-xs sm:text-sm text-slate-800 leading-relaxed whitespace-pre-wrap">
                  {replyText}
                </p>

                {needsHR && hrNumber && (
                  <a
                    href={buildWhatsAppLink(hrNumber, transcript || "")}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="mt-2.5 inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold text-white shadow-xs"
                    style={{ backgroundColor: "#25D366" }}
                  >
                    Chat with HR on WhatsApp
                  </a>
                )}
              </div>
            )}
          </div>
        )}

        {/* Bottom action bar */}
        <div className="flex items-center justify-between px-5 py-3 bg-slate-50 border-t border-slate-100 text-[11px] text-slate-500">
          <span>
            {phase === "listening"
              ? "Auto-sends after you pause"
              : "Conversations auto-saved to your history"}
          </span>
          <div className="flex items-center gap-2">
            {phase === "speaking" && (
              <button
                type="button"
                onClick={stopAll}
                className="px-3 py-1.5 rounded-lg bg-slate-200 hover:bg-slate-300 text-slate-700 font-semibold transition"
              >
                Stop Speaking
              </button>
            )}
            <button
              type="button"
              onClick={handleClose}
              className="px-3 py-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white font-semibold transition"
            >
              Done
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
