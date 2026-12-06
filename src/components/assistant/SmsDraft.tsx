"use client";

import { useRef, useState } from "react";
import { Copy, MessageSquare } from "lucide-react";
import { useTranslations } from "next-intl";
import { contact } from "@/config/contact";

type SmsDraftProps = {
  draft: string;
  onChange: (draft: string) => void;
};

function smsLink(draft: string) {
  try {
    return `${contact.smsHref}?body=${encodeURIComponent(draft.trim())}`;
  } catch {
    return contact.smsHref;
  }
}

export default function SmsDraft({ draft, onChange }: SmsDraftProps) {
  const t = useTranslations("Assistant");
  const inputRef = useRef<HTMLTextAreaElement>(null);
  const [copyStatus, setCopyStatus] = useState<"copied" | "copyManual" | null>(null);

  async function copyDraft() {
    try {
      await navigator.clipboard.writeText(draft.trim());
      setCopyStatus("copied");
    } catch {
      inputRef.current?.focus();
      inputRef.current?.select();
      setCopyStatus("copyManual");
    }
  }

  return (
    <section aria-labelledby="assistant-draft-title" className="mt-4 rounded-2xl border border-amber-400/40 bg-slate-950 p-4">
      <h3 id="assistant-draft-title" className="font-bold text-amber-400">{t("draftTitle")}</h3>
      <p className="mt-1 text-xs leading-relaxed text-slate-300">{t("draftReview")}</p>
      <textarea
        ref={inputRef}
        lang="de"
        dir="ltr"
        aria-label={t("draftTitle")}
        rows={4}
        maxLength={800}
        value={draft}
        onChange={(event) => {
          onChange(event.target.value);
          setCopyStatus(null);
        }}
        className="mt-3 w-full resize-y rounded-xl border border-cyan-400/25 bg-slate-900 p-3 text-base leading-relaxed text-amber-400 focus:border-cyan-400 focus:outline-none"
      />
      <div className="mt-3 grid grid-cols-2 gap-2">
        <button
          type="button"
          disabled={!draft.trim()}
          onClick={copyDraft}
          className="flex min-h-11 items-center justify-center gap-2 rounded-lg border border-amber-400/40 px-2 py-2 text-sm font-bold text-cyan-400 hover:bg-white/10 disabled:opacity-40 focus-visible:outline-2 focus-visible:outline-cyan-400"
        >
          <Copy size={17} className="shrink-0" aria-hidden="true" />
          {t("copyDraft")}
        </button>
        {draft.trim() ? (
          <a
            href={smsLink(draft)}
            className="flex min-h-11 items-center justify-center gap-2 rounded-lg bg-amber-400 px-2 py-2 text-sm font-bold text-slate-950 hover:bg-amber-300 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-cyan-400"
          >
            <MessageSquare size={17} className="shrink-0" aria-hidden="true" />
            {t("openSms")}
          </a>
        ) : (
          <span className="flex min-h-11 items-center justify-center rounded-lg border border-amber-400/30 px-2 py-2 text-sm text-amber-400/50">{t("openSms")}</span>
        )}
      </div>
      {copyStatus && <p role="status" className="mt-2 text-xs text-cyan-400">{t(copyStatus)}</p>}
      <p className="mt-2 text-xs text-slate-400">{t("draftHint")}</p>
    </section>
  );
}
