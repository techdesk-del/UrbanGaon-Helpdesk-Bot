/**
 * lib/voiceUtils.js
 *
 * Client-side utilities for Voice Mode:
 * - Language presets & Unicode script-based language detection
 * - Markdown-to-speech sanitization (no spoken "#", "**", pipes, or URLs)
 * - Resilient Web Speech Synthesis with chunking & best-voice selection
 * - Cross-browser MediaRecorder MIME selection
 */

export const VOICE_LANGUAGES = [
  { code: "auto", label: "Auto (Any Language)", shortLabel: "Auto" },
  { code: "hi-IN", label: "हिन्दी (Hindi)", shortLabel: "हिन्दी" },
  { code: "en-IN", label: "English (India)", shortLabel: "EN-IN" },
  { code: "en-US", label: "English (US)", shortLabel: "EN-US" },
  { code: "mr-IN", label: "मराठी (Marathi)", shortLabel: "मराठी" },
  { code: "ta-IN", label: "தமிழ் (Tamil)", shortLabel: "தமிழ்" },
  { code: "te-IN", label: "తెలుగు (Telugu)", shortLabel: "తెలుగు" },
  { code: "bn-IN", label: "বাংলা (Bengali)", shortLabel: "বাংলা" },
  { code: "gu-IN", label: "ગુજરાતી (Gujarati)", shortLabel: "ગુજરાતી" },
  { code: "kn-IN", label: "ಕನ್ನಡ (Kannada)", shortLabel: "ಕನ್ನಡ" },
  { code: "ml-IN", label: "മലയാളം (Malayalam)", shortLabel: "മലയാളം" },
  { code: "pa-IN", label: "ਪੰਜਾਬੀ (Punjabi)", shortLabel: "ਪੰਜਾਬੀ" },
  { code: "ur-IN", label: "اردو (Urdu)", shortLabel: "اردو" },
];

// Keep active utterance reference alive to prevent Chromium GC from dropping onend.
let activeUtteranceRef = null;

/**
 * Detects a BCP-47 language code from Unicode script ranges in the text.
 */
export function detectTextLanguageCode(text, fallback = "en-IN") {
  if (!text || typeof text !== "string") {
    return fallback && fallback !== "auto" ? fallback : "en-IN";
  }

  const counts = [
    { code: fallback === "mr-IN" ? "mr-IN" : "hi-IN", matches: text.match(/[\u0900-\u097F]/g)?.length || 0 },
    { code: "bn-IN", matches: text.match(/[\u0980-\u09FF]/g)?.length || 0 },
    { code: "pa-IN", matches: text.match(/[\u0A00-\u0A7F]/g)?.length || 0 },
    { code: "gu-IN", matches: text.match(/[\u0A80-\u0AFF]/g)?.length || 0 },
    { code: "ta-IN", matches: text.match(/[\u0B80-\u0BFF]/g)?.length || 0 },
    { code: "te-IN", matches: text.match(/[\u0C00-\u0C7F]/g)?.length || 0 },
    { code: "kn-IN", matches: text.match(/[\u0C80-\u0CFF]/g)?.length || 0 },
    { code: "ml-IN", matches: text.match(/[\u0D00-\u0D7F]/g)?.length || 0 },
    { code: "ur-IN", matches: text.match(/[\u0600-\u06FF]/g)?.length || 0 },
    { code: "ja-JP", matches: text.match(/[\u3040-\u30FF]/g)?.length || 0 },
    { code: "ko-KR", matches: text.match(/[\uAC00-\uD7AF]/g)?.length || 0 },
    { code: "zh-CN", matches: text.match(/[\u4E00-\u9FFF]/g)?.length || 0 },
  ];

  counts.sort((a, b) => b.matches - a.matches);
  if (counts[0].matches >= 3) {
    return counts[0].code;
  }

  return fallback && fallback !== "auto" ? fallback : "en-IN";
}

/**
 * Converts Markdown chat responses into clean, natural text for speech synthesis.
 */
export function cleanMarkdownForSpeech(markdown) {
  if (!markdown || typeof markdown !== "string") return "";

  return markdown
    .replace(/\[NEEDS_HR\]/g, "")
    .replace(/```[\s\S]*?```/g, " ")
    .replace(/`([^`]+)`/g, "$1")
    .replace(/!\[([^\]]*)\]\([^)]+\)/g, "$1")
    .replace(/\[([^\]]+)\]\([^)]+\)/g, "$1")
    .replace(/https?:\/\/\S+/g, "")
    .replace(/^\|?[\s:-]+\|[\s|:-]*$/gm, "")
    .replace(/\|/g, ", ")
    .replace(/^#{1,6}\s+/gm, "")
    .replace(/^>\s?/gm, "")
    .replace(/^\s*[-*+]\s+/gm, "")
    .replace(/(\*\*|__|\*|_|~~)/g, "")
    .replace(/\n{2,}/g, ". ")
    .replace(/\n/g, ". ")
    .replace(/\s{2,}/g, " ")
    .replace(/([।.!?])\s*[।.!?]+/g, "$1")
    .trim();
}

/**
 * Splits long text into natural sentence-bounded chunks so browser TTS never stalls.
 */
export function splitTextIntoSpeechChunks(text, maxLen = 190) {
  if (!text) return [];
  const sentences = text
    .split(/(?<=[।.!?])\s+/)
    .map((s) => s.trim())
    .filter(Boolean);

  const chunks = [];
  let current = "";

  for (const sentence of sentences) {
    if (sentence.length > maxLen) {
      if (current) {
        chunks.push(current);
        current = "";
      }
      const words = sentence.split(/\s+/);
      let part = "";
      for (const word of words) {
        if ((part + " " + word).trim().length > maxLen) {
          if (part) chunks.push(part);
          part = word;
        } else {
          part = (part ? part + " " : "") + word;
        }
      }
      if (part) chunks.push(part);
      continue;
    }

    if ((current + " " + sentence).trim().length > maxLen) {
      if (current) chunks.push(current);
      current = sentence;
    } else {
      current = (current ? current + " " : "") + sentence;
    }
  }

  if (current) chunks.push(current);
  return chunks;
}

/**
 * Selects the best available SpeechSynthesisVoice for a target BCP-47 language.
 */
export function pickBestVoice(voices, langCode) {
  if (!Array.isArray(voices) || voices.length === 0 || !langCode) return null;

  const target = langCode.toLowerCase();
  const base = target.split("-")[0];

  let best = null;
  let bestScore = -1;

  for (const voice of voices) {
    const vLang = (voice.lang || "").toLowerCase();
    const vName = (voice.name || "").toLowerCase();
    let score = 0;

    if (vLang === target) {
      score += 100;
    } else if (vLang === base || vLang.startsWith(base + "-")) {
      score += 60;
    } else {
      continue;
    }

    if (vName.includes("natural") || vName.includes("neural") || vName.includes("google")) {
      score += 20;
    }
    if (!voice.localService) {
      score += 10;
    }

    if (score > bestScore) {
      bestScore = score;
      best = voice;
    }
  }

  return best;
}

/**
 * Speaks a Markdown/plain text response aloud using Web Speech Synthesis.
 * Returns a cancel function.
 */
export function speakText({ text, preferredLang = "auto", onStart, onEnd, onError }) {
  if (typeof window === "undefined" || !("speechSynthesis" in window)) {
    onError?.("Text-to-speech is not supported in this browser.");
    onEnd?.();
    return () => {};
  }

  const cleaned = cleanMarkdownForSpeech(text);
  if (!cleaned) {
    onEnd?.();
    return () => {};
  }

  const synth = window.speechSynthesis;
  synth.cancel();

  const resolvedLang = detectTextLanguageCode(cleaned, preferredLang);
  const chunks = splitTextIntoSpeechChunks(cleaned);
  let cancelled = false;
  let started = false;

  const speakNext = (index) => {
    if (cancelled) return;
    if (index >= chunks.length) {
      activeUtteranceRef = null;
      onEnd?.();
      return;
    }

    const utterance = new SpeechSynthesisUtterance(chunks[index]);
    utterance.lang = resolvedLang;
    utterance.rate = 1.0;
    utterance.pitch = 1.0;

    const voices = synth.getVoices();
    const matchedVoice = pickBestVoice(voices, resolvedLang);
    if (matchedVoice) {
      utterance.voice = matchedVoice;
      utterance.lang = matchedVoice.lang || resolvedLang;
    }

    utterance.onstart = () => {
      if (!cancelled && !started) {
        started = true;
        onStart?.(resolvedLang);
      }
    };

    utterance.onend = () => {
      if (!cancelled) {
        speakNext(index + 1);
      }
    };

    utterance.onerror = (event) => {
      if (cancelled || event?.error === "interrupted" || event?.error === "canceled") {
        return;
      }
      activeUtteranceRef = null;
      onError?.(event?.error || "Speech synthesis error");
      onEnd?.();
    };

    activeUtteranceRef = utterance;
    synth.speak(utterance);
  };

  // Chromium occasionally requires a tiny tick after cancel() before speak().
  const startTimer = setTimeout(() => {
    if (cancelled) return;
    if (synth.getVoices().length === 0) {
      let fired = false;
      const handleVoices = () => {
        if (fired || cancelled) return;
        fired = true;
        synth.removeEventListener?.("voiceschanged", handleVoices);
        speakNext(0);
      };
      synth.addEventListener?.("voiceschanged", handleVoices);
      setTimeout(() => {
        if (!fired && !cancelled) {
          fired = true;
          synth.removeEventListener?.("voiceschanged", handleVoices);
          speakNext(0);
        }
      }, 250);
    } else {
      speakNext(0);
    }
  }, 40);

  return () => {
    cancelled = true;
    clearTimeout(startTimer);
    activeUtteranceRef = null;
    try {
      synth.cancel();
    } catch {
      // Ignore cleanup errors
    }
  };
}

/**
 * Picks the best supported MediaRecorder MIME type for the current browser.
 */
export function getSupportedAudioMimeType() {
  if (typeof window === "undefined" || typeof MediaRecorder === "undefined") {
    return "";
  }
  const candidates = [
    "audio/webm;codecs=opus",
    "audio/webm",
    "audio/mp4",
    "audio/ogg;codecs=opus",
    "audio/ogg",
  ];
  for (const type of candidates) {
    if (MediaRecorder.isTypeSupported(type)) {
      return type;
    }
  }
  return "";
}
