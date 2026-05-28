import Image from "next/image";
import Link from "next/link";
import { Sparkles, Compass, Wand2 } from "lucide-react";

export default function HomePage() {
  return (
    <div className="flex flex-col items-center justify-center min-h-[calc(100vh-8rem)] px-4 py-12">
      <div className="max-w-3xl w-full text-center space-y-10">
        <div className="animate-fade-slide-up">
          <Image
            src="/icon.png"
            alt="Quiz Generator"
            width={80}
            height={80}
            className="mx-auto rounded-2xl shadow-lg shadow-accent-purple/30 animate-float"
            priority
          />
        </div>

        <div className="space-y-4 animate-fade-slide-up delay-100">
          <p className="text-sm uppercase tracking-[0.2em] text-accent-cyan font-medium">
            AI-powered · instant play · shareable results
          </p>
          <h1 className="text-5xl sm:text-6xl font-extrabold tracking-tight leading-tight">
            Make a quiz.
            <br />
            <span className="gradient-text">Share the chaos.</span>
          </h1>
          <p className="text-lg text-foreground/75 max-w-xl mx-auto">
            Personality quizzes with outcome wheels, or knowledge quizzes that roast
            your friends. Create once, play anytime, and share your score or outcome.
          </p>
        </div>

        <div className="grid sm:grid-cols-3 gap-4 text-left animate-fade-slide-up delay-200">
          <FeatureCard
            icon={<Sparkles className="size-5 text-accent-yellow" />}
            title="Personality mode"
            description="Which animal are you? Get a result, a story, and a colorful wheel."
          />
          <FeatureCard
            icon={<Compass className="size-5 text-accent-cyan" />}
            title="Knowledge mode"
            description="Right-or-wrong questions — get a score like 7/10 and a fun tier label."
          />
          <FeatureCard
            icon={<Wand2 className="size-5 text-accent-pink" />}
            title="Ready when you are"
            description="Questions and answers are saved when the quiz is created — smooth play every time."
          />
        </div>

        <div className="flex flex-wrap justify-center gap-4 animate-fade-slide-up delay-300">
          <Link
            href="/browse"
            className="px-8 py-3 rounded-full bg-accent-purple hover:bg-accent-purple/90 text-white font-semibold transition-transform hover:scale-105 shadow-lg shadow-accent-purple/30"
          >
            Browse public quizzes
          </Link>
          <Link
            href="/create"
            className="px-8 py-3 rounded-full border border-surface-border bg-surface hover:bg-white/10 font-semibold transition-transform hover:scale-105"
          >
            Create a quiz
          </Link>
        </div>
      </div>
    </div>
  );
}

function FeatureCard({
  icon,
  title,
  description,
}: {
  icon: React.ReactNode;
  title: string;
  description: string;
}) {
  return (
    <div className="rounded-2xl border border-surface-border bg-surface p-5 backdrop-blur-sm">
      <div className="mb-3">{icon}</div>
      <h2 className="font-semibold mb-1">{title}</h2>
      <p className="text-sm text-foreground/65">{description}</p>
    </div>
  );
}
