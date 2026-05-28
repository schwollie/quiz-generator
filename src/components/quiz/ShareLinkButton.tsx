"use client";

import { useState } from "react";

type ShareLinkButtonProps = {
  url: string;
  label?: string;
  className?: string;
};

export default function ShareLinkButton({ url, label = "Copy share link", className }: ShareLinkButtonProps) {
  const [copied, setCopied] = useState(false);

  return (
    <button
      type="button"
      className={
        className ??
        "px-4 py-2 rounded-full border border-surface-border bg-surface hover:bg-white/10 text-sm"
      }
      onClick={async () => {
        await navigator.clipboard.writeText(url);
        setCopied(true);
        window.setTimeout(() => setCopied(false), 1200);
      }}
    >
      {copied ? "Copied link" : label}
    </button>
  );
}
