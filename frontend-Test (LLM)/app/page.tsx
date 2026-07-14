"use client";

import { useEffect, useRef, useState } from "react";
import { createConversation, sendMessageStreaming } from "@/lib/api";
import type { AgentStep, ToolProgress } from "@/lib/types";
import AgentTrace from "@/components/AgentTrace";

type Turn = {
  question: string;
  steps: AgentStep[];
  answer: string;
  reasoning: string;
  tool_progress: ToolProgress[];
  done: boolean;
};
// Placeholder until real auth is wired up.
const DEV_USER_ID = "00000000-0000-0000-0000-000000000001";
const STORAGE_KEY = "text2sql_conversation_id";

export default function ChatPage() {
  const [conversationId, setConversationId] = useState<string | null>(null);
  const [turns, setTurns] = useState<Turn[]>([]);
  const [input, setInput] = useState("");
  const [sending, setSending] = useState(false);
  const bottomRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    createConversation(DEV_USER_ID, []).then(setConversationId).catch(console.error);
  }, []);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [turns]);

  async function handleSend() {
    const question = input.trim();
    if (!question || !conversationId || sending) return;

    setInput("");
    setSending(true);
    setTurns((prev) => [
      ...prev,
      { question, steps: [], tool_progress: [], answer: "", reasoning: "", done: false },
    ]);

    try {
      await sendMessageStreaming(conversationId, question, {
        onStep: (step) => {
          setTurns((prev) => {
            const next = [...prev];
            const last = next[next.length - 1];
            next[next.length - 1] = { ...last, steps: [...last.steps, step] };
            return next;
          });
        },
        onToken: (token) => {
          setTurns((prev) => {
            const next = [...prev];
            const last = next[next.length - 1];
            next[next.length - 1] = { ...last, answer: last.answer + token };
            return next;
          });
        },
       onReasoning: (token) => {
        setTurns((prev) => {
          const next = [...prev];
          const last = next[next.length - 1];

          next[next.length - 1] = {
            ...last,
            reasoning: last.reasoning + token,
          };

          return next;
        });
      },
      onToolProgress: (tool_progress) => {
        setTurns((prev) => {
          const next = [...prev];
          const last = next[next.length - 1];

          next[next.length - 1] = {
            ...last,
            tool_progress: [
              ...last.tool_progress,
              tool_progress
            ]
          };

          return next;
        });
      },
      onDone: () => {
          setTurns((prev) => {
            const next = [...prev];
            next[next.length - 1] = { ...next[next.length - 1], done: true };
            return next;
          });
        },
      });
    } catch (err) {
      console.error(err);
    } finally {
      setSending(false);
    }
  }

  return (
    <main className="min-h-screen flex flex-col">
      <header className="border-b border-line px-6 py-4 flex items-center gap-3">
        <div className="h-2 w-2 rounded-full bg-amber" />
        <h1 className="text-sm font-medium tracking-wide text-mist">Text2SQL Agent</h1>
        <span className="text-xs text-fog ml-auto font-mono">
          {conversationId ? conversationId.slice(0, 8) : "connecting…"}
        </span>
  
        <button
          onClick={() => {
            localStorage.removeItem(STORAGE_KEY);
            setTurns([]);
            setConversationId(null);
            createConversation(DEV_USER_ID, []).then((id) => {
              localStorage.setItem(STORAGE_KEY, id);
              setConversationId(id);
            }).catch(console.error);
          }}
          className="text-xs text-fog hover:text-mist border border-line rounded-md px-2.5 py-1 transition"
        >
          New chat
        </button>

      </header>

      <div className="flex-1 overflow-y-auto px-6 py-6 max-w-3xl w-full mx-auto space-y-8">
        {turns.length === 0 && (
          <p className="text-fog text-sm pt-20 text-center">
            Ask a question about your data. The agent will retrieve schema context, write SQL, and run it for you.
          </p>
        )}

        {turns.map((turn, i) => (
          <div key={i} className="space-y-2">
            <div className="flex justify-end">
              <div className="bg-panel border border-line rounded-lg px-4 py-2 text-sm text-mist max-w-lg">
                {turn.question}
              </div>
            </div>
            <AgentTrace steps={turn.steps} live={!turn.done && !turn.answer} />
              {turn.reasoning && (
                <div className="pl-3 text-sm text-fog italic whitespace-pre-wrap">
                  {turn.reasoning}
                </div>
              )}



{turn.tool_progress.length > 0 && (
  <div className="text-xs text-gray-400 space-y-1">
    {turn.tool_progress.map((p, index) => (
      <div key={index}>
        <span className="text-amber">
          {p.tool}
        </span>
        {" "}
        {p.message}
      </div>
    ))}
  </div>
)}
              {turn.answer && (
                <div className="pl-3 text-mist whitespace-pre-wrap">
                  {turn.answer}
                  {!turn.done && (
                    <span className="inline-block w-1.5 h-4 bg-amber/70 ml-0.5 align-middle animate-pulse" />
                  )}
                </div>
              )}
          </div>
        ))}
        <div ref={bottomRef} />
      </div>

      <div className="border-t border-line px-6 py-4">
        <div className="max-w-3xl mx-auto flex gap-2">
          <input
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && handleSend()}
            placeholder="e.g. Which customers had the highest order volume last quarter?"
            disabled={sending}
            className="flex-1 bg-panel border border-line rounded-lg px-4 py-2.5 text-sm text-mist placeholder:text-fog/60 outline-none focus:border-amber/60 disabled:opacity-50"
          />
          <button
            onClick={handleSend}
            disabled={sending || !input.trim()}
            className="px-4 py-2.5 rounded-lg bg-amber text-ink text-sm font-medium disabled:opacity-40 disabled:cursor-not-allowed hover:brightness-110 transition"
          >
            Ask
          </button>
        </div>
      </div>
    </main>
  );
}
