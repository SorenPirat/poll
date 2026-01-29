"use client";

import { useEffect, useMemo, useState } from "react";

type PollState = {
  active: boolean;
  title: string;
  description: string;
  timed: boolean;
  endsAt: string | null;
  options: Array<{ id: string; label: string; votes: number }>;
};

export default function Home() {
  const [poll, setPoll] = useState<PollState | null>(null);
  const [loading, setLoading] = useState(true);
  const [origin, setOrigin] = useState("");

  useEffect(() => {
    if (typeof window !== "undefined") {
      setOrigin(window.location.origin);
    }
  }, []);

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

  const studentUrl = useMemo(() => {
    if (!origin) return "";
    return `${origin}/student`;
  }, [origin]);

  const qrUrl = useMemo(() => {
    if (!studentUrl) return "";
    return `https://api.qrserver.com/v1/create-qr-code/?size=320x320&margin=10&ecc=H&format=png&data=${encodeURIComponent(
      studentUrl
    )}`;
  }, [studentUrl]);

  return (
    <div className="min-h-screen bg-[var(--background)] text-[var(--foreground)]">
      <main className="mx-auto flex min-h-screen w-full max-w-4xl flex-col gap-10 px-6 pb-16 pt-14">
        <header className="flex flex-col gap-2">
          <span className="text-xs font-semibold uppercase tracking-[0.3em] text-emerald-600">
            Poll Hub
          </span>
          <h1 className="text-3xl font-semibold">Del afstemningen</h1>
          <p className="max-w-2xl text-sm text-[color:var(--muted)]">
            Scan QR-koden for at åbne student-siden.
          </p>
        </header>

        <section className="rounded-2xl border border-[color:var(--border)] p-6">
          {loading ? (
            <div className="text-sm text-[color:var(--muted)]">
              Henter status...
            </div>
          ) : poll?.active ? (
            <div className="flex flex-col gap-6 md:flex-row md:items-center md:justify-between">
              <div>
                <h2 className="text-xl font-semibold">{poll.title}</h2>
                <p className="mt-2 text-sm text-[color:var(--muted)]">
                  {poll.description}
                </p>
                {studentUrl && (
                  <p className="mt-4 text-xs text-[color:var(--muted)]">
                    Link: {studentUrl}
                  </p>
                )}
              </div>
              {qrUrl && (
                <div className="self-start rounded-2xl border border-[color:var(--border)] bg-white p-6 shadow-sm">
                  <img
                    src={qrUrl}
                    alt="QR kode til student"
                    className="h-56 w-56"
                  />
                </div>
              )}
            </div>
          ) : (
            <div className="text-sm text-[color:var(--muted)]">
              Ingen aktiv afstemning endnu. Slå den til under teacher.
            </div>
          )}
        </section>
      </main>
    </div>
  );
}
