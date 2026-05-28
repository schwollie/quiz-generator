"use client";

import { useState } from "react";

type ShareResultButtonProps = {
  shareText: string;
  resultUrl: string;
};

export default function ShareResultButton({ shareText, resultUrl }: ShareResultButtonProps) {
  const [status, setStatus] = useState<"idle" | "copied-link" | "copied-text" | "shared">("idle");

  async function copyLink() {
    await navigator.clipboard.writeText(resultUrl);
    setStatus("copied-link");
    window.setTimeout(() => setStatus("idle"), 2000);
  }

  async function copyText() {
    await navigator.clipboard.writeText(shareText);
    setStatus("copied-text");
    window.setTimeout(() => setStatus("idle"), 2000);
  }

  async function shareNative() {
    if (typeof navigator.share === "function") {
      try {
        await navigator.share({
          title: "Quiz result",
          text: shareText,
          url: resultUrl,
        });
        setStatus("shared");
        window.setTimeout(() => setStatus("idle"), 2000);
        return;
      } catch (error) {
        if (error instanceof DOMException && error.name === "AbortError") {
          return;
        }
      }
    }
    await copyText();
  }

  return (
    <div className="flex flex-wrap gap-2">
      <button
        type="button"
        onClick={() => void shareNative()}
        className="px-4 py-2 rounded-full bg-accent-purple text-white text-sm font-semibold hover:bg-accent-purple/90"
      >
        {status === "shared" ? "Shared!" : "Share result"}
      </button>
      <button
        type="button"
        onClick={() => void copyLink()}
        className="px-4 py-2 rounded-full border border-surface-border bg-surface hover:bg-white/10 text-sm"
      >
        {status === "copied-link" ? "Link copied" : "Copy result link"}
      </button>
      <button
        type="button"
        onClick={() => void copyText()}
        className="px-4 py-2 rounded-full border border-surface-border bg-black/20 hover:bg-white/10 text-sm"
      >
        {status === "copied-text" ? "Text copied" : "Copy as text"}
      </button>
    </div>
  );
}
