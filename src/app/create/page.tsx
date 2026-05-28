import Link from "next/link";
import { cookies } from "next/headers";
import { KeyRound } from "lucide-react";
import CreateAccessForm from "@/components/quiz/CreateAccessForm";
import CreateWizard from "@/components/quiz/CreateWizard";
import LocalQuizLibrary from "@/components/quiz/LocalQuizLibrary";
import { getCreateAccessCookieName, verifyCreateAccessToken } from "@/lib/quiz";

export default async function CreatePage() {
  const cookieStore = await cookies();
  const token = cookieStore.get(getCreateAccessCookieName())?.value;
  const canCreate = token ? verifyCreateAccessToken(token) : false;
  return (
    <div className="flex flex-col items-center justify-center min-h-[calc(100vh-8rem)] px-4 py-12">
      <div className="max-w-2xl w-full text-center space-y-6 animate-fade-slide-up">
        <KeyRound className="size-12 mx-auto text-accent-pink" />
        <h1 className="text-3xl font-bold">Create a quiz</h1>
        {canCreate ? (
          <div className="space-y-6 w-full">
            <CreateWizard />
            <LocalQuizLibrary />
          </div>
        ) : (
          <>
            <p className="text-foreground/70">
              Enter the shared password to unlock quiz creation.
            </p>
            <CreateAccessForm />
          </>
        )}
        <Link
          href="/"
          className="inline-block px-6 py-2.5 rounded-full border border-surface-border bg-surface hover:bg-white/10 font-medium transition"
        >
          Back home
        </Link>
      </div>
    </div>
  );
}
