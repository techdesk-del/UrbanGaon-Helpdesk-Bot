/**
 * app/api/voice/transcribe/route.js
 *
 * POST /api/voice/transcribe
 *
 * Multilingual Speech-to-Text endpoint using Gemini multimodal audio understanding.
 * Automatically detects and transcribes speech in Hindi, English, Hinglish, and any
 * other world language in its standard native script, returning the BCP-47 language code
 * so client-side TTS can reply in the exact matching voice.
 */

import { GoogleGenerativeAI } from "@google/generative-ai";
import rateLimiter, { getClientIp } from "@/lib/rateLimiter";
import { sanitizeString } from "@/lib/sanitizer";

export const dynamic = "force-dynamic";

const ALLOWED_AUDIO_TYPES = new Set([
  "audio/webm",
  "audio/mp4",
  "audio/mpeg",
  "audio/mp3",
  "audio/ogg",
  "audio/wav",
  "audio/x-wav",
  "audio/aac",
  "audio/flac",
  "video/webm",
]);

const MAX_AUDIO_BYTES = 10 * 1024 * 1024; // 10 MB

export async function POST(request) {
  try {
    const ip = getClientIp(request);
    const rateCheck = rateLimiter.check(`voice_${ip}`, {
      limit: 30,
      windowMs: 60 * 1000,
    });
    if (!rateCheck.allowed) {
      return Response.json(
        { error: "Too many voice requests. Please wait a moment and try again." },
        { status: 429 }
      );
    }

    if (!process.env.GEMINI_API_KEY) {
      return Response.json(
        { error: "GEMINI_API_KEY is not configured on the server." },
        { status: 500 }
      );
    }

    let formData;
    try {
      formData = await request.formData();
    } catch {
      return Response.json(
        { error: "Expected multipart/form-data with an audio file." },
        { status: 400 }
      );
    }
    const audio = formData.get("audio");
    const languageHint = sanitizeString(
      String(formData.get("languageHint") || "auto"),
      32
    );

    if (!audio || typeof audio.arrayBuffer !== "function") {
      return Response.json(
        { error: "Audio recording is required." },
        { status: 400 }
      );
    }

    const arrayBuffer = await audio.arrayBuffer();
    if (arrayBuffer.byteLength < 100) {
      return Response.json({
        transcript: "",
        languageName: "",
        languageCode: "",
        empty: true,
      });
    }

    if (arrayBuffer.byteLength > MAX_AUDIO_BYTES) {
      return Response.json(
        { error: "Audio clip exceeds 10 MB limit." },
        { status: 413 }
      );
    }

    const rawMime = (audio.type || "audio/webm").split(";")[0].trim().toLowerCase();
    const mimeType =
      rawMime === "video/webm"
        ? "audio/webm"
        : ALLOWED_AUDIO_TYPES.has(rawMime)
          ? rawMime
          : "audio/webm";

    const base64Audio = Buffer.from(arrayBuffer).toString("base64");

    const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY);
    const model = genAI.getGenerativeModel({
      model: "gemini-3.5-flash-lite",
      generationConfig: {
        temperature: 0,
        maxOutputTokens: 1024,
        responseMimeType: "application/json",
      },
    });

    const hintInstruction =
      languageHint && languageHint !== "auto"
        ? `The speaker indicated preferred language "${languageHint}", though use the actual spoken language if clearly different.`
        : "Automatically detect whichever language the speaker uses (e.g., Hindi, English, Marathi, Tamil, Telugu, Bengali, Gujarati, Kannada, Malayalam, Punjabi, Urdu, or any other language).";

    const prompt = `Transcribe the user's speech from this audio clip accurately.
Rules:
1. ${hintInstruction}
2. Transcribe in the EXACT language spoken using its standard native script (for example, Devanagari for Hindi/Marathi, Latin for English, Tamil script for Tamil). Do NOT translate into English.
3. If the speaker mixes common English workplace words into Hindi (e.g., "leave", "HR", "policy", "referral"), transcribe naturally in Hindi Devanagari or clean Hinglish matching the speaker's intent so the helpdesk understands.
4. If the audio is silent, noise-only, or unintelligible with no speech, return empty strings.
5. Return ONLY a JSON object with this exact shape:
{
  "transcript": "exact transcribed text or empty string",
  "languageName": "English name of detected language, e.g. Hindi, English, Tamil",
  "languageCode": "BCP-47 tag, e.g. hi-IN, en-IN, mr-IN, ta-IN, te-IN, bn-IN, gu-IN"
}`;

    const result = await model.generateContent([
      prompt,
      {
        inlineData: {
          data: base64Audio,
          mimeType,
        },
      },
    ]);

    const rawText = result?.response?.text() || "{}";
    let parsed = {};
    try {
      const cleanedJson = rawText
        .replace(/^```json\s*/i, "")
        .replace(/^```\s*/i, "")
        .replace(/```$/i, "")
        .trim();
      parsed = JSON.parse(cleanedJson);
    } catch {
      parsed = { transcript: "", languageName: "", languageCode: "" };
    }

    const transcript = sanitizeString(String(parsed.transcript || ""), 3000).trim();
    const languageName = sanitizeString(String(parsed.languageName || ""), 60).trim();
    const languageCode = sanitizeString(String(parsed.languageCode || ""), 20).trim();

    return Response.json({
      transcript,
      languageName,
      languageCode,
      empty: transcript.length === 0,
    });
  } catch (err) {
    console.error("[voice/transcribe] Error:", err.message);
    return Response.json(
      { error: "Failed to transcribe voice audio. Please try again." },
      { status: 500 }
    );
  }
}
