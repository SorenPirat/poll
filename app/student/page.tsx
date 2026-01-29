"use client";

import { useEffect, useMemo, useRef, useState } from "react";

type PollOption = {
  id: string;
  label: string;
  votes: number;
};

type PollState = {
  active: boolean;
  title: string;
  description: string;
  timed: boolean;
  endsAt: string | null;
  options: PollOption[];
};

export default function StudentPollPage() {
  const [poll, setPoll] = useState<PollState | null>(null);
  const [selected, setSelected] = useState<string | null>(null);
  const [submitted, setSubmitted] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [showThankYou, setShowThankYou] = useState(false);
  const [displayVotes, setDisplayVotes] = useState<Record<string, number>>({});
  const animationRef = useRef<number | null>(null);
  const tombolaRef = useRef<number | null>(null);

  const totalVotes = useMemo(
    () => poll?.options.reduce((sum, option) => sum + option.votes, 0) ?? 0,
    [poll]
  );

  useEffect(() => {
    const source = new EventSource("/api/poll/stream");

    source.onmessage = (event) => {
      try {
        const data = JSON.parse(event.data) as PollState;
        setPoll(data);
        setLoading(false);
      } catch {
        return;
      }
    };

    source.onerror = () => {
      source.close();
    };

    return () => {
      source.close();
    };
  }, []);

  useEffect(() => {
    if (!poll) return;
    if (!poll.active) {
      setSubmitted(false);
      setSelected(null);
      return;
    }
    const total = poll.options.reduce((sum, option) => sum + option.votes, 0);
    if (total === 0) {
      setSubmitted(false);
      setSelected(null);
    }
  }, [poll]);

  useEffect(() => {
    if (!poll) return;
    const startVotes = displayVotes;
    const targetVotes = poll.options.reduce<Record<string, number>>(
      (acc, option) => {
        acc[option.id] = option.votes;
        return acc;
      },
      {}
    );

    const start = performance.now();
    const duration = 650;

    const tick = (now: number) => {
      const progress = Math.min((now - start) / duration, 1);
      const eased = 1 - Math.pow(1 - progress, 3);
      const next: Record<string, number> = {};

      poll.options.forEach((option) => {
        const from = startVotes[option.id] ?? option.votes;
        const to = targetVotes[option.id] ?? option.votes;
        next[option.id] = Math.round(from + (to - from) * eased);
      });

      setDisplayVotes(next);

      if (progress < 1) {
        animationRef.current = requestAnimationFrame(tick);
      }
    };

    if (animationRef.current) {
      cancelAnimationFrame(animationRef.current);
    }
    animationRef.current = requestAnimationFrame(tick);

    return () => {
      if (animationRef.current) {
        cancelAnimationFrame(animationRef.current);
      }
    };
  }, [poll]);

  const handleTestTombola = () => {
    if (!poll) return;
    const start = performance.now();
    const duration = 1800;

    const spin = (now: number) => {
      const progress = Math.min((now - start) / duration, 1);
      const next: Record<string, number> = {};

      const intensity = 1 - progress;
      poll.options.forEach((option) => {
        const max = Math.max(3, option.votes + Math.round(30 * intensity));
        next[option.id] = Math.floor(Math.random() * max);
      });

      setDisplayVotes(next);

      if (progress < 1) {
        tombolaRef.current = requestAnimationFrame(spin);
      } else {
        const settle: Record<string, number> = {};
        poll.options.forEach((option) => {
          settle[option.id] = option.votes;
        });
        setDisplayVotes(settle);
      }
    };

    if (tombolaRef.current) {
      cancelAnimationFrame(tombolaRef.current);
    }
    tombolaRef.current = requestAnimationFrame(spin);
  };

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!selected) return;
    try {
      const response = await fetch("/api/poll/vote", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ optionId: selected }),
      });
      if (response.status === 409) {
        setError("Du har allerede stemt.");
        setSubmitted(true);
        setShowThankYou(true);
        return;
      }
      if (!response.ok) return;
      const data = (await response.json()) as PollState;
      setPoll(data);
      setSubmitted(true);
      setShowThankYou(true);
      setError(null);
    } catch {
      return;
    }
  };

  useEffect(() => {
    if (!showThankYou) return;
    const timer = setTimeout(() => setShowThankYou(false), 2500);
    return () => clearTimeout(timer);
  }, [showThankYou]);

  return (
    <div className="min-h-screen bg-[var(--background)] text-[var(--foreground)]">
      <div className="mx-auto flex min-h-screen w-full max-w-4xl flex-col gap-10 px-6 pb-16 pt-14">
        <header className="flex flex-col gap-2 animate-[fadeUp_0.5s_ease-out] motion-reduce:animate-none">
          <span className="text-xs font-semibold uppercase tracking-[0.3em] text-emerald-600">
            Elev
          </span>
          <p className="max-w-2xl text-sm text-[color:var(--muted)]">
            {poll?.active ? poll.description : "Ingen aktiv afstemning endnu."}
          </p>
        </header>

        <section className="grid gap-8 lg:grid-cols-[1.2fr_0.8fr]">
          <div className="rounded-2xl border border-[color:var(--border)] p-6 animate-[fadeUp_0.6s_ease-out] motion-reduce:animate-none">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="mt-2 text-xl font-semibold">
                  {poll?.active ? poll.title : "Afventer poll"}
                </h2>
              </div>
            </div>

            {loading ? (
              <div className="mt-6 text-sm text-[color:var(--muted)]">
                Henter afstemning...
              </div>
            ) : !poll?.active ? (
              <div className="mt-6 text-sm text-[color:var(--muted)]">
                Der er ingen aktiv afstemning lige nu.
              </div>
            ) : !submitted ? (
              <form className="mt-6 space-y-3" onSubmit={handleSubmit}>
                {poll?.options.map((option, index) => (
                  <label
                    key={option.id}
                    style={{ animationDelay: `${index * 70}ms` }}
                    className={`flex cursor-pointer items-center justify-between gap-4 rounded-xl border px-4 py-3 text-sm transition ${
                      selected === option.id
                        ? "border-emerald-500"
                        : "border-[color:var(--border)] hover:border-emerald-200"
                    } animate-[fadeUp_0.45s_ease-out] motion-reduce:animate-none hover:-translate-y-0.5 hover:shadow-[0_8px_24px_-18px_rgba(16,185,129,0.6)]`}
                  >
                    <div className="flex items-center gap-3">
                      <input
                        type="radio"
                        name="poll-option"
                        value={option.id}
                        checked={selected === option.id}
                        onChange={() => setSelected(option.id)}
                        className="h-4 w-4 accent-emerald-600"
                      />
                      <span className="font-medium">{option.label}</span>
                    </div>
                    <span className="text-xs text-[color:var(--muted)]">
                      Vælg
                    </span>
                  </label>
                ))}

                <button
                  type="submit"
                  className="mt-3 w-full rounded-xl bg-emerald-600 px-6 py-3 text-sm font-semibold text-white transition hover:bg-emerald-700 disabled:cursor-not-allowed disabled:opacity-60 hover:-translate-y-0.5 active:translate-y-0 motion-reduce:transform-none"
                  disabled={!selected || !poll?.active}
                >
                  Afgiv stemme
                </button>
              </form>
            ) : showThankYou ? (
              <div className="mt-6 rounded-xl border border-[color:var(--border)] bg-[color:var(--border)]/25 p-4 text-sm text-[color:var(--muted)]">
                {error ?? "Tak for din stemme."}
              </div>
            ) : null}

            {submitted && poll?.active && (
              <div className="mt-6 space-y-4 animate-[fadeIn_0.4s_ease-out] motion-reduce:animate-none">
                <div className="space-y-3">
                  {poll.options.map((option) => {
                    const shownVotes =
                      displayVotes[option.id] ?? option.votes ?? 0;
                    const percent = totalVotes
                      ? Math.round((shownVotes / totalVotes) * 100)
                      : 0;
                    return (
                      <div
                        key={`result-${option.id}`}
                        className="rounded-xl border border-[color:var(--border)] px-4 py-3"
                      >
                        <div className="flex items-center justify-between text-sm font-medium">
                          <span>{option.label}</span>
                          <span className="text-[color:var(--muted)]">
                            {percent}% - {shownVotes} stemmer
                          </span>
                        </div>
                        <div className="mt-2 h-2 w-full overflow-hidden rounded-full bg-[color:var(--border)]/60">
                          <div
                            className="h-full rounded-full bg-emerald-600 transition-[width] duration-500 ease-out"
                            style={{ width: `${percent}%` }}
                          />
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}
          </div>
        </section>
      </div>
    </div>
  );
}
