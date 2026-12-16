"use client";

import { useCallback, useEffect, useRef, useState } from "react";

interface SpeechAlternative {
  transcript: string;
}
interface SpeechResult {
  isFinal: boolean;
  [index: number]: SpeechAlternative;
}
interface SpeechResultList {
  length: number;
  [index: number]: SpeechResult;
}
interface SpeechEvent {
  resultIndex: number;
  results: SpeechResultList;
}
interface Recognition {
  lang: string;
  continuous: boolean;
  interimResults: boolean;
  start(): void;
  stop(): void;
  abort(): void;
  onresult: ((event: SpeechEvent) => void) | null;
  onerror: ((event: { error: string }) => void) | null;
  onend: (() => void) | null;
}

function speakBack(text: string, langCode: string) {
  try {
    if (typeof window === "undefined" || !("speechSynthesis" in window)) return;
    window.speechSynthesis.cancel();
    const u = new SpeechSynthesisUtterance(text);
    u.lang = langCode || "en-IN";
    window.speechSynthesis.speak(u);
  } catch {}
}

function speechCtor(): (new () => Recognition) | null {
  if (typeof window === "undefined") return null;
  const scoped = window as unknown as {
    SpeechRecognition?: new () => Recognition;
    webkitSpeechRecognition?: new () => Recognition;
  };
  return scoped.SpeechRecognition ?? scoped.webkitSpeechRecognition ?? null;
}

/**
 * Microphone button that feeds real browser speech recognition into the search
 * field. Interim words appear as they are spoken; nothing is simulated.
 */
export default function SearchMicButton({
  onTranscript,
  onError,
}: {
  onTranscript: (text: string) => void;
  onError: (message: string) => void;
}) {
  const [listening, setListening] = useState(false);
  const recognitionRef = useRef<Recognition | null>(null);
  const finalRef = useRef("");
  const mountedRef = useRef(true);

  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
      recognitionRef.current?.abort();
      recognitionRef.current = null;
    };
  }, []);

  const [lang, setLang] = useState("en-IN");
  const toggle = useCallback(async () => {
    if (listening) {
      recognitionRef.current?.stop();
      return;
    }

    const Ctor = speechCtor();
    if (!Ctor) {
      onError("Voice search needs Chrome or Edge with microphone access.");
      return;
    }

    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      stream.getTracks().forEach((track) => track.stop());
    } catch {
      onError(
        "Microphone permission was blocked. Allow it in your browser to search by voice.",
      );
      return;
    }
    if (!mountedRef.current) return;

    const recognition = new Ctor();
    recognitionRef.current = recognition;
    finalRef.current = "";
    recognition.lang = lang;
    recognition.continuous = false;
    recognition.interimResults = true;

    recognition.onresult = (event) => {
      let finalText = finalRef.current;
      let interimText = "";
      for (let i = event.resultIndex; i < event.results.length; i += 1) {
        const result = event.results[i];
        if (result.isFinal) finalText += `${result[0].transcript} `;
        else interimText += result[0].transcript;
      }
      finalRef.current = finalText;
      const combined = `${finalText}${interimText}`.replace(/\s+/g, " ").trim();
      if (combined) onTranscript(combined);
    };

    recognition.onerror = (event) => {
      const messages: Record<string, string> = {
        "not-allowed": "Microphone permission was blocked.",
        "no-speech": "We didn't hear anything. Try again a little closer.",
        "audio-capture": "No microphone was found on this device.",
        network: "Voice search needs a network connection.",
        aborted: "",
      };
      const message =
        messages[event.error] ?? "Voice search failed. Please try again.";
      if (message) onError(message);
      setListening(false);
    };

    recognition.onend = () => {
      const heard = finalRef.current.replace(/\s+/g, " ").trim();
      if (heard) speakBack(`Searching for ${heard}`, recognition.lang);
      setListening(false);
      recognitionRef.current = null;
    };

    try {
      recognition.start();
      setListening(true);
    } catch {
      recognitionRef.current = null;
      onError("Could not start listening. Please try again.");
      setListening(false);
    }
  }, [listening, onError, onTranscript, lang]);

  const LANGS: { code: string; label: string }[] = [
    { code: "en-IN", label: "English (India)" },
    { code: "hi-IN", label: "हिन्दी (Hindi)" },
    { code: "bn-IN", label: "বাংলা (Bengali)" },
    { code: "te-IN", label: "తెలుగు (Telugu)" },
    { code: "mr-IN", label: "मराठी (Marathi)" },
    { code: "ta-IN", label: "தமிழ் (Tamil)" },
    { code: "ur-IN", label: "اردو (Urdu)" },
    { code: "gu-IN", label: "ગુજરાતી (Gujarati)" },
    { code: "kn-IN", label: "ಕನ್ನಡ (Kannada)" },
    { code: "ml-IN", label: "മലയാളം (Malayalam)" },
    { code: "or-IN", label: "ଓଡ଼ିଆ (Odia)" },
    { code: "pa-IN", label: "ਪੰਜਾਬੀ (Punjabi)" },
    { code: "as-IN", label: "অসমীয়া (Assamese)" },
    { code: "mai-IN", label: "मैथिली (Maithili)" },
    { code: "sat-IN", label: "ᱥᱟᱱᱛᱟᱲᱤ (Santali)" },
    { code: "ks-IN", label: "कॉशुर (Kashmiri)" },
    { code: "ne-IN", label: "नेपाली (Nepali)" },
    { code: "kok-IN", label: "कोंकणी (Konkani)" },
    { code: "sd-IN", label: "سنڌي (Sindhi)" },
    { code: "doi-IN", label: "डोगरी (Dogri)" },
    { code: "mni-IN", label: "মৈতৈলোন্ (Manipuri)" },
    { code: "brx-IN", label: "बोड़ो (Bodo)" },
    { code: "sa-IN", label: "संस्कृतम् (Sanskrit)" },
  ];

  return (
    <span style={{ display: "inline-flex", alignItems: "center", gap: 4 }}>
      <select
        aria-label="Voice language"
        value={lang}
        onChange={(e) => setLang(e.target.value)}
        className="home-voice-lang"
        title="Voice language"
        style={{ fontSize: 11, maxWidth: 92, border: "1px solid rgba(26,18,8,0.12)", borderRadius: 8, padding: "4px 2px", background: "rgba(255,250,246,0.9)", color: "#5a4a3a" }}
      >
        {LANGS.map((l) => (
          <option key={l.code} value={l.code}>{l.label}</option>
        ))}
      </select>
      <button
      type="button"
      className={`home-search-mic${listening ? " is-listening" : ""}`}
      onClick={() => void toggle()}
      aria-label={listening ? "Stop voice search" : "Search with voice"}
      aria-pressed={listening}
      title={listening ? "Listening… tap to stop" : "Search with voice"}
    >
      {listening ? (
        <svg
          width="14"
          height="14"
          viewBox="0 0 24 24"
          fill="currentColor"
          aria-hidden="true"
        >
          <rect x="6" y="6" width="12" height="12" rx="3" />
        </svg>
      ) : (
        <svg
          width="16"
          height="16"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
          aria-hidden="true"
        >
          <rect x="9" y="3" width="6" height="11" rx="3" />
          <path d="M5 11a7 7 0 0 0 14 0" />
          <path d="M12 18v3" />
        </svg>
      )}
    </button>
    </span>
  );
}
