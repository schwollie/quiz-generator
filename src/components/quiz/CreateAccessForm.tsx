"use client";

import { useActionState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { unlockCreateAction } from "@/app/create/actions";

const INITIAL_STATE = {
  ok: false,
  error: "",
};

export default function CreateAccessForm() {
  const router = useRouter();
  const [state, formAction, isPending] = useActionState(unlockCreateAction, INITIAL_STATE);

  useEffect(() => {
    if (state.ok) {
      router.refresh();
    }
  }, [router, state.ok]);

  return (
    <form action={formAction} className="space-y-4 rounded-2xl border border-surface-border bg-surface p-6">
      <p className="text-sm text-foreground/70">
        Quiz creation is password-protected on this server.
      </p>
      <label className="block text-left">
        <span className="text-sm text-foreground/80">Create password</span>
        <input
          required
          name="password"
          type="password"
          className="mt-1 w-full rounded-xl border border-surface-border bg-black/20 px-3 py-2"
          placeholder="Enter shared password"
        />
      </label>
      {state.error ? <p className="text-sm text-red-300">{state.error}</p> : null}
      <button
        type="submit"
        disabled={isPending}
        className="w-full rounded-full bg-accent-purple px-4 py-2.5 font-semibold text-white disabled:opacity-60"
      >
        {isPending ? "Unlocking..." : "Unlock create wizard"}
      </button>
    </form>
  );
}
