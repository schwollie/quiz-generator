"use client";

function formatElapsed(ms: number): string {
  const totalSeconds = Math.floor(ms / 1000);
  const minutes = Math.floor(totalSeconds / 60);
  const seconds = totalSeconds % 60;
  if (minutes > 0) {
    return `${minutes}m ${seconds}s`;
  }
  return `${seconds}s`;
}

type CreateGenerationOverlayProps = {
  elapsedMs: number;
  status: "pending" | "processing" | "completed" | "failed";
  durationMs: number | null;
};

export default function CreateGenerationOverlay({
  elapsedMs,
  status,
  durationMs,
}: CreateGenerationOverlayProps) {
  const label =
    status === "pending"
      ? "Queued — starting soon"
      : status === "processing"
        ? "Writing questions and saving your quiz"
        : status === "completed"
          ? "Done — opening your quiz"
          : "Generation failed";

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center bg-white/35 backdrop-blur-2xl px-4">
      <div className="max-w-md w-full rounded-2xl border border-white/30 bg-white/75 text-[#1a1028] shadow-2xl p-8 text-center space-y-5 animate-fade-slide-up backdrop-blur-md">
        <div className="quiz-spinner quiz-spinner-on-light mx-auto" aria-hidden />
        <div className="space-y-2">
          <h2 className="text-xl font-bold text-[#1a1028]">Creating your quiz</h2>
          <p className="text-sm text-[#1a1028]/75">{label}</p>
          <p className="text-2xl font-mono tabular-nums text-accent-purple">
            {formatElapsed(durationMs ?? elapsedMs)}
          </p>
          <p className="text-xs text-[#1a1028]/55">
            Usually 20–90 seconds. You can refresh this page — we will keep checking until it
            finishes.
          </p>
        </div>
        <div className="h-1.5 rounded-full bg-black/30 overflow-hidden">
          <div className="h-full rounded-full bg-accent-purple quiz-progress-indeterminate" />
        </div>
      </div>
    </div>
  );
}
