"use client";

import { useEffect, useRef, useState } from "react";

import { type ChatMessage, postChat } from "@/lib/api";
import type { NdaData } from "@/lib/nda";

interface ChatConsoleProps {
  nda: NdaData;
  onNdaChange: (next: NdaData) => void;
  /** Transcript is owned by the page so it survives a mode switch. */
  messages: ChatMessage[];
  onMessagesChange: (next: ChatMessage[]) => void;
}

const OPENING =
  "Let's put together your Mutual NDA. Who are the two parties — their full legal names?";

type Status = "idle" | "sending" | "error";

export function ChatConsole({
  nda,
  onNdaChange,
  messages,
  onMessagesChange,
}: ChatConsoleProps) {
  const [input, setInput] = useState("");
  const [status, setStatus] = useState<Status>("idle");
  const logRef = useRef<HTMLDivElement>(null);
  const acRef = useRef<AbortController | null>(null);

  useEffect(() => {
    const el = logRef.current;
    if (el) el.scrollTop = el.scrollHeight;
  }, [messages, status]);

  // Drop any in-flight request when the console unmounts (e.g. mode switch),
  // so its response can't land on top of the user's later edits.
  useEffect(() => () => acRef.current?.abort(), []);

  async function exchange(history: ChatMessage[]) {
    acRef.current?.abort();
    const ac = new AbortController();
    acRef.current = ac;
    setStatus("sending");
    try {
      const { reply, nda: nextNda } = await postChat(history, nda, ac.signal);
      if (ac.signal.aborted) return;
      onMessagesChange([...history, { role: "assistant", content: reply }]);
      onNdaChange(nextNda);
      setStatus("idle");
    } catch {
      if (ac.signal.aborted) return;
      setStatus("error");
    }
  }

  function send() {
    const text = input.trim();
    if (!text || status === "sending") return;
    const next: ChatMessage[] = [...messages, { role: "user", content: text }];
    onMessagesChange(next);
    setInput("");
    void exchange(next);
  }

  return (
    <section className="console console-chat">
      <div className="console-head">
        <p className="console-eyebrow">Drafting — AI chat</p>
        <p className="console-note">
          Answer the assistant&rsquo;s questions in plain language. The agreement
          beside this fills in as you go.
        </p>
      </div>

      <div className="chat-log" ref={logRef}>
        <p className="chat-msg is-assistant">{OPENING}</p>
        {messages.map((m, i) => (
          <p key={i} className={`chat-msg is-${m.role}`}>
            {m.content}
          </p>
        ))}
        {status === "sending" && (
          <p className="chat-msg is-assistant chat-thinking">thinking…</p>
        )}
        {status === "error" && (
          <p className="chat-status" role="alert">
            Couldn&rsquo;t reach the assistant.{" "}
            <button
              type="button"
              className="chat-retry"
              onClick={() => void exchange(messages)}
            >
              Try again
            </button>
          </p>
        )}
      </div>

      <form
        className="chat-input"
        onSubmit={(e) => {
          e.preventDefault();
          send();
        }}
      >
        <textarea
          value={input}
          onChange={(e) => setInput(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter" && !e.shiftKey) {
              e.preventDefault();
              send();
            }
          }}
          placeholder="Type your answer…"
          aria-label="Message the drafting assistant"
          rows={2}
        />
        <button
          type="submit"
          className="chat-send"
          disabled={status === "sending" || !input.trim()}
        >
          Send
        </button>
      </form>
    </section>
  );
}
