"use client";

import { useEffect, useRef, useState, type FormEvent, type RefObject } from "react";
import { LoaderCircle, MessageSquare, Phone, RotateCcw, Send, X } from "lucide-react";
import { useLocale, useTranslations } from "next-intl";
import { contact } from "@/config/contact";
import type { AssistantMessage } from "@/lib/assistantServer";
import styles from "./Assistant.module.css";
import SmsDraft from "./SmsDraft";

const MAX_USER_MESSAGE_LENGTH = 1000;
const MAX_TURNS = 8;
const REQUEST_TIMEOUT_MS = 35_000;

type ChatError = "errorRate" | "errorUnavailable" | "errorInvalid";

type AssistantProps = {
  dialogRef: RefObject<HTMLDialogElement | null>;
  inputRef: RefObject<HTMLTextAreaElement | null>;
};

export default function Assistant({ dialogRef, inputRef }: AssistantProps) {
  const t = useTranslations("Assistant");
  const locale = useLocale();
  const [messages, setMessages] = useState<AssistantMessage[]>([]);
  const [input, setInput] = useState("");
  const [smsDraft, setSmsDraft] = useState<string | null>(null);
  const [pendingMessage, setPendingMessage] = useState<string | null>(null);
  const [error, setError] = useState<ChatError | null>(null);
  const requestRef = useRef<AbortController | null>(null);
  const scrollRef = useRef<HTMLDivElement>(null);
  const pending = pendingMessage !== null;
  const limitReached = messages.length >= MAX_TURNS * 2;

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;

    const viewport = window.visualViewport;

    function updateViewport() {
      if (!dialog) return;
      dialog.style.setProperty("--assistant-viewport-height", `${viewport?.height ?? window.innerHeight}px`);
      dialog.style.setProperty("--assistant-viewport-top", `${viewport?.offsetTop ?? 0}px`);
      dialog.style.setProperty("--assistant-viewport-width", `${viewport?.width ?? document.documentElement.clientWidth}px`);
      dialog.style.setProperty("--assistant-viewport-left", `${viewport?.offsetLeft ?? 0}px`);
    }

    updateViewport();
    window.addEventListener("resize", updateViewport);
    viewport?.addEventListener("resize", updateViewport);
    viewport?.addEventListener("scroll", updateViewport);

    return () => {
      window.removeEventListener("resize", updateViewport);
      viewport?.removeEventListener("resize", updateViewport);
      viewport?.removeEventListener("scroll", updateViewport);
    };
  }, [dialogRef]);

  useEffect(() => {
    const scroll = scrollRef.current;
    if (scroll) scroll.scrollTop = scroll.scrollHeight;
  }, [messages, pendingMessage, error]);

  useEffect(() => () => {
    requestRef.current?.abort();
    requestRef.current = null;
  }, []);

  function reset() {
    requestRef.current?.abort();
    requestRef.current = null;
    setMessages([]);
    setInput("");
    setSmsDraft(null);
    setPendingMessage(null);
    setError(null);
    inputRef.current?.focus();
  }

  async function sendMessage(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    const content = input.trim();
    if (!content || content.length > MAX_USER_MESSAGE_LENGTH || limitReached || requestRef.current) return;

    const history: AssistantMessage[] = [...messages, { role: "user", content }];
    const controller = new AbortController();
    requestRef.current = controller;
    setPendingMessage(content);
    setInput("");
    setSmsDraft(null);
    setError(null);

    const timeout = window.setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);

    try {
      const response = await fetch("/api/assistant", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ messages: history, locale }),
        cache: "no-store",
        signal: controller.signal,
      });
      const result = await response.json();

      if (requestRef.current !== controller) return;

      if (!response.ok || result?.status !== "ok" || typeof result.reply !== "string" || !result.reply.trim()) {
        setError(response.status === 429 ? "errorRate" : response.status === 400 || response.status === 413 ? "errorInvalid" : "errorUnavailable");
        setInput(content);
        return;
      }

      setMessages([...history, { role: "assistant", content: result.reply.trim() }]);
      if (typeof result.smsDraft === "string" && result.smsDraft.trim() && result.smsDraft.length <= 800) {
        setSmsDraft(result.smsDraft.trim());
      }
    } catch {
      if (requestRef.current === controller) {
        setError("errorUnavailable");
        setInput(content);
      }
    } finally {
      window.clearTimeout(timeout);
      if (requestRef.current === controller) {
        requestRef.current = null;
        setPendingMessage(null);
      }
    }
  }

  function bubble(message: AssistantMessage, key: number | string) {
    return (
      <div
        key={key}
        className={`max-w-[90%] rounded-2xl px-4 py-3 text-sm leading-relaxed whitespace-pre-wrap wrap-anywhere sm:max-w-[85%] sm:text-base ${message.role === "user" ? "self-end rounded-ee-sm bg-amber-400 font-medium text-slate-950" : "self-start rounded-es-sm border border-cyan-400/20 bg-slate-900 text-amber-400"}`}
      >
        <span className="sr-only">{t(message.role === "user" ? "you" : "title")}: </span>
        <span dir="auto">{message.content}</span>
      </div>
    );
  }

  return (
    <dialog
      id="assistant-dialog"
      ref={dialogRef}
      aria-labelledby="assistant-title"
      aria-describedby="assistant-description"
      className={`${styles.dialog} overflow-hidden border border-amber-500/45 bg-[#020714] text-white shadow-2xl`}
    >
      <header className={`${styles.header} flex shrink-0 items-center gap-3 border-b border-amber-400/30 bg-slate-950 px-4 pb-4 sm:px-5`}>
        <span className="flex size-11 shrink-0 items-center justify-center rounded-xl border border-cyan-400/35 bg-cyan-400/10 text-cyan-400">
          <MessageSquare size={23} strokeWidth={2} aria-hidden="true" />
        </span>
        <div className="min-w-0 flex-1">
          <h2 id="assistant-title" className="text-xl font-bold tracking-tight text-white sm:text-2xl">{t("title")}</h2>
          <p id="assistant-description" className="text-xs font-medium text-cyan-400">{t("subtitle")}</p>
        </div>
        <button
          type="button"
          onClick={reset}
          aria-label={t("reset")}
          title={t("reset")}
          disabled={!messages.length && !pending && !input && !error}
          className="flex size-11 shrink-0 items-center justify-center rounded-lg border border-white/10 text-amber-400 transition-colors hover:bg-white/10 disabled:opacity-40 focus-visible:outline-2 focus-visible:outline-cyan-400"
        >
          <RotateCcw size={19} aria-hidden="true" />
        </button>
        <button
          type="button"
          aria-label={t("close")}
          title={t("close")}
          onClick={() => dialogRef.current?.close()}
          className="flex size-11 shrink-0 items-center justify-center rounded-lg border border-amber-400/35 text-amber-400 transition-colors hover:bg-amber-400/10 focus-visible:outline-2 focus-visible:outline-cyan-400"
        >
          <X size={25} aria-hidden="true" />
        </button>
      </header>

      <div ref={scrollRef} className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-4 py-5 sm:px-6">
        <div className="mb-5 rounded-xl border border-white/10 bg-slate-900/50 px-4 py-3">
          <p className="text-sm leading-relaxed text-amber-400">{t("welcome")}</p>
          <p className="mt-2 text-xs leading-relaxed text-slate-400">{t("privacy")}</p>
        </div>
        <div role="log" aria-live="polite" aria-label={t("conversation")} className="flex flex-col gap-3">
          {messages.map(bubble)}
          {pendingMessage && bubble({ role: "user", content: pendingMessage }, "pending")}
          {pending && (
            <p role="status" className="flex items-center gap-2 self-start rounded-xl bg-slate-900 px-4 py-3 text-sm text-cyan-400">
              <LoaderCircle size={16} className="animate-spin motion-reduce:animate-none" aria-hidden="true" />
              {t("thinking")}
            </p>
          )}
        </div>
        {smsDraft !== null && <SmsDraft draft={smsDraft} onChange={setSmsDraft} />}
        {error && <p role="alert" className="mt-4 rounded-lg border border-amber-400/30 bg-amber-400/10 px-4 py-3 text-sm text-amber-300">{t(error)}</p>}
        {limitReached && <p role="status" className="mt-4 rounded-lg border border-cyan-400/25 px-4 py-3 text-sm text-cyan-300">{t("limit")}</p>}
      </div>

      <footer className={`${styles.composer} shrink-0 border-t border-amber-400/25 bg-slate-950 px-4 pt-3 sm:px-6`}>
        <form onSubmit={sendMessage} className="flex items-end gap-2">
          <label htmlFor="assistant-input" className="sr-only">{t("input")}</label>
          <textarea
            id="assistant-input"
            ref={inputRef}
            dir="auto"
            rows={2}
            maxLength={MAX_USER_MESSAGE_LENGTH}
            value={input}
            onChange={(event) => setInput(event.target.value)}
            placeholder={t("placeholder")}
            disabled={pending || limitReached}
            className="min-h-12 min-w-0 flex-1 resize-none rounded-xl border border-white/20 bg-slate-900 px-3 py-2.5 text-base leading-snug text-white placeholder:text-slate-500 disabled:opacity-60 focus:border-cyan-400 focus:outline-none"
          />
          <button
            type="submit"
            aria-label={t("send")}
            disabled={pending || limitReached || !input.trim()}
            className="flex min-h-12 shrink-0 items-center justify-center gap-2 rounded-xl bg-amber-400 px-4 py-3 font-bold text-slate-950 transition-colors hover:bg-amber-300 disabled:cursor-not-allowed disabled:opacity-45 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-cyan-400"
          >
            <Send size={20} aria-hidden="true" />
            <span className="hidden sm:inline">{t("send")}</span>
          </button>
        </form>
        <div className="mt-2.5 flex flex-wrap items-center justify-between gap-x-3 gap-y-1">
          <p className="text-xs leading-snug text-slate-400">{t("disclaimer")}</p>
          <a href={contact.phoneHref} className="inline-flex min-h-10 items-center gap-1.5 text-xs font-semibold text-cyan-400 hover:text-amber-400 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-cyan-400">
            <Phone size={15} aria-hidden="true" />{t("call")}
          </a>
        </div>
      </footer>
    </dialog>
  );
}
