"use client";

import { useEffect, useRef, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";

type Msg = {
  id: number;
  from: "user" | "bot";
  text: string;
};

function botReply(text: string): string {
  const t = text.toLowerCase();
  if (t.includes("balance") || t.includes("owe") || t.includes("owed")) {
    return "Your current total is ₹3,180 coming back to you across 3 splits this trip.";
  }
  if (t.includes("split") || t.includes("how to add") || t.includes("add")) {
    return "Tap the + button on the bottom nav, choose Add split to enter a bill manually, or Scan bill to use the camera.";
  }
  if (t.includes("send")) {
    return "Use the Send money button in the header to send money to a person.";
  }
  if (t.includes("hello") || t.includes("hi") || t.includes("hey")) {
    return "Hey! I'm the Evenly assistant. Ask me about splits, balance, or how to send money.";
  }
  if (t.includes("help") || t.includes("what can you do")) {
    return "I can explain splits, the current balance, how to add a split, or how to send money to someone.";
  }
  if (t.includes("profile")) {
    return "The profile page has your account details, payment methods (Bank account, RuPay on UPI, Credit line), coupon, preference and security settings, and more.";
  }
  return "I'm still learning. Try asking about splits, balance, adding a split, or sending money.";
}

export default function AiAssistant() {
  const [open, setOpen] = useState(false);
  const [input, setInput] = useState("");
  const [messages, setMessages] = useState<Msg[]>([
    {
      id: 1,
      from: "bot",
      text:
        "Hi! I'm the Evenly assistant. Ask me about splits, balance, or how to send money.",
    },
  ]);
  const [listening, setListening] = useState(false);
  const idRef = useRef(2);
  const scrollRef = useRef<HTMLDivElement | null>(null);
  const inputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages, open]);

  const send = (text: string) => {
    const trimmed = text.trim();
    if (!trimmed) return;
    setMessages((prev) => [
      ...prev,
      { id: idRef.current++, from: "user", text: trimmed },
    ]);
    setInput("");
    const reply = botReply(trimmed);
    setMessages((prev) => [
      ...prev,
      { id: idRef.current++, from: "bot", text: reply },
    ]);
  };

  const startListening = () => {
    const w = window as unknown as Record<string, unknown>;
    const SR =
      (w.SpeechRecognition as unknown as new () => Recorder) ||
      (w.webkitSpeechRecognition as unknown as new () => Recorder);
    if (!SR) return;
    const rec = new SR();
    rec.lang = "en-US";
    rec.interimResults = false;
    rec.onresult = (e) => {
      const transcript = e.results[0][0].transcript;
      send(transcript);
    };
    rec.onend = () => setListening(false);
    rec.onerror = () => setListening(false);
    rec.start();
    setListening(true);
  };

  return (
    <div className="ai-assistant">
      <AnimatePresence>
        {open && (
          <motion.div
            className="ai-assistant-panel"
            initial={{ opacity: 0, y: 16, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 16, scale: 0.96 }}
            transition={{ type: "spring", stiffness: 340, damping: 26 }}
            role="dialog"
            aria-label="AI assistant"
          >
            <div className="ai-assistant-head">
              <span className="ai-assistant-title">Evenly Assistant</span>
              <button
                type="button"
                className="ai-assistant-close"
                aria-label="Close assistant"
                onClick={() => setOpen(false)}
              >
                ✕
              </button>
            </div>
            <div className="ai-assistant-messages" ref={scrollRef}>
              {messages.map((m) => (
                <div key={m.id} className={`ai-assistant-msg ${m.from}`}>
                  {m.text}
                </div>
              ))}
            </div>
            <div className="ai-assistant-input-row">
              <input
                ref={inputRef}
                type="text"
                className="ai-assistant-input"
                placeholder="Ask about splits, balance..."
                value={input}
                onChange={(e) => setInput(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter") {
                    send(input);
                    inputRef.current?.focus();
                  }
                }}
                aria-label="Ask the assistant"
              />
              <button
                type="button"
                className="ai-assistant-mic"
                aria-label="Voice input"
                onClick={startListening}
                disabled={listening}
              >
                {listening ? "…" : "🎙️"}
              </button>
              <button
                type="button"
                className="ai-assistant-send"
                aria-label="Send"
                onClick={() => {
                  send(input);
                }}
              >
                ↑
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      <button
        type="button"
        className="ai-assistant-fab"
        onClick={() => setOpen((v) => !v)}
        aria-label="Open AI assistant"
      >
        💬
      </button>
    </div>
  );
}

type Recorder = {
  lang: string;
  interimResults: boolean;
  onresult: (e: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void;
  onend: () => void;
  onerror: () => void;
  start: () => void;
  stop: () => void;
};
