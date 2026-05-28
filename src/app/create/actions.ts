"use server";

import { after } from "next/server";
import { cookies } from "next/headers";
import {
  enqueueCreateQuizJob,
  getCreateQuizJobStatus,
  runCreateQuizJob,
} from "@/lib/quiz/create-job";
import { parseCreateQuizForm } from "@/lib/quiz/parse-create-input";
import {
  getCreateAccessCookieName,
  getCreateAccessMaxAgeSeconds,
  isValidCreateSecret,
  issueCreateAccessToken,
} from "@/lib/quiz";

type UnlockCreateState = {
  ok: boolean;
  error?: string;
};

export async function unlockCreateAction(
  _prev: UnlockCreateState,
  formData: FormData,
): Promise<UnlockCreateState> {
  const password = formData.get("password");
  if (typeof password !== "string" || password.trim().length === 0) {
    return { ok: false, error: "Password is required." };
  }

  if (!isValidCreateSecret(password.trim())) {
    return { ok: false, error: "Wrong password." };
  }

  const cookieStore = await cookies();
  cookieStore.set(getCreateAccessCookieName(), issueCreateAccessToken(), {
    httpOnly: true,
    secure: true,
    sameSite: "lax",
    path: "/create",
    maxAge: getCreateAccessMaxAgeSeconds(),
  });

  return { ok: true };
}

export async function enqueueCreateQuizAction(
  formData: FormData,
): Promise<{ ok: true; jobId: string } | { ok: false; error: string }> {
  try {
    const input = parseCreateQuizForm(formData);
    const { jobId } = await enqueueCreateQuizJob(input);

    after(async () => {
      await runCreateQuizJob(jobId);
    });

    return { ok: true, jobId };
  } catch (error) {
    return {
      ok: false,
      error: error instanceof Error ? error.message : "Failed to start quiz generation.",
    };
  }
}

export async function kickCreateJobIfNeeded(jobId: string): Promise<void> {
  const job = await getCreateQuizJobStatus(jobId);
  if (!job) {
    return;
  }
  if (job.status === "pending" || job.status === "processing") {
    after(async () => {
      await runCreateQuizJob(jobId);
    });
  }
}

export async function getCreateJobStatusAction(
  jobId: string,
): Promise<
  | {
      ok: true;
      status: string;
      slug: string | null;
      title: string | null;
      visibility: "private" | "public" | null;
      error: string | null;
      durationMs: number | null;
      elapsedMs: number | null;
    }
  | { ok: false; error: string }
> {
  await kickCreateJobIfNeeded(jobId);

  const job = await getCreateQuizJobStatus(jobId);
  if (!job) {
    return { ok: false, error: "Generation job not found." };
  }

  return {
    ok: true,
    status: job.status,
    slug: job.slug,
    title: job.title,
    visibility: job.visibility,
    error: job.error,
    durationMs: job.durationMs,
    elapsedMs: job.elapsedMs,
  };
}
