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

  const lang = "en-IN";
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

  return (
    <span style={{ display: "inline-flex", alignItems: "center", gap: 4 }}>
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
