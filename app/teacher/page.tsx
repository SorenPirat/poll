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

export default function TeacherPollPage() {
  const [poll, setPoll] = useState<PollState | null>(null);
  const [form, setForm] = useState<PollState | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [isDirty, setIsDirty] = useState(false);
  const isDirtyRef = useRef(false);

  const totalVotes = useMemo(
    () => poll?.options.reduce((sum, option) => sum + option.votes, 0) ?? 0,
    [poll]
  );

  useEffect(() => {
    isDirtyRef.current = isDirty;
  }, [isDirty]);

  useEffect(() => {
    const source = new EventSource("/api/poll/stream");

    source.onmessage = (event) => {
      try {
        const data = JSON.parse(event.data) as PollState;
        setPoll(data);
        if (!isDirtyRef.current) {
          const normalized =
            data.options.length >= 2
              ? data
              : {
                  ...data,
                  options: [
                    { id: "a", label: "", votes: 0 },
                    { id: "b", label: "", votes: 0 },
                  ],
                };
          setForm(normalized);
          setIsDirty(false);
        }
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

  const updateForm = (next: PollState) => {
    setForm(next);
    setIsDirty(true);
  };

  const handleSave = async () => {
    if (!form) return;
    setSaving(true);
    try {
      const response = await fetch("/api/poll", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(form),
      });
      if (response.ok) {
        const data = (await response.json()) as PollState;
        setPoll(data);
        setForm(data);
        setIsDirty(false);
      }
    } finally {
      setSaving(false);
    }
  };

  const handleReset = async () => {
    const response = await fetch("/api/poll/reset", { method: "POST" });
    if (response.ok) {
      const data = (await response.json()) as PollState;
      setPoll(data);
      if (!isDirty) setForm(data);
    }
  };

  const handleAddOption = () => {
    if (!form) return;
    const nextId = String.fromCharCode(97 + form.options.length);
    updateForm({
      ...form,
      options: [...form.options, { id: nextId, label: "", votes: 0 }],
    });
  };

  const handleRemoveOption = (id: string) => {
    if (!form) return;
    updateForm({
      ...form,
      options: form.options.filter((option) => option.id !== id),
    });
  };

  return (
    <div className="min-h-screen bg-[var(--background)] text-[var(--foreground)]">
      <div className="mx-auto flex min-h-screen w-full max-w-5xl flex-col gap-10 px-6 pb-16 pt-14">
        <header className="flex flex-col gap-2">
          <span className="text-xs font-semibold uppercase tracking-[0.3em] text-emerald-600">
            Teacher
          </span>
          <h1 className="text-3xl font-semibold">Opret og styr afstemning</h1>
          <p className="max-w-2xl text-sm text-[color:var(--muted)]">
            Opsæt afstemning og se resultaterne med det samme.
          </p>
        </header>

        <div className="grid gap-8 lg:grid-cols-[1.2fr_0.8fr]">
          <section className="rounded-2xl border border-[color:var(--border)] p-6">
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-semibold">Indstillinger</h2>
              <span className="text-xs text-[color:var(--muted)]">
                {loading ? "Indlæser..." : poll?.active ? "Aktiv" : "Inaktiv"}
              </span>
            </div>

            <div className="mt-6 grid gap-4">
              <div className="flex items-center justify-between rounded-xl border border-[color:var(--border)] px-4 py-3">
                <div>
                  <p className="text-sm font-semibold text-[var(--foreground)]">
                    Aktivér afstemning
                  </p>
                  <p className="text-xs text-[color:var(--muted)]">
                    Afstemningen er kun synlig for elever når den er aktiv.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() =>
                    form &&
                    updateForm({
                      ...form,
                      active: !form.active,
                    })
                  }
                  className={`flex h-7 w-12 items-center rounded-full px-1 transition ${
                    form?.active ? "bg-emerald-600" : "bg-slate-200"
                  }`}
                  aria-pressed={form?.active ?? false}
                >
                  <span
                    className={`h-5 w-5 rounded-full bg-white transition ${
                      form?.active ? "translate-x-5" : "translate-x-0"
                    }`}
                  />
                </button>
              </div>
              <label className="text-sm font-semibold text-[var(--foreground)]">
                Afstemningens navn
                <input
                  value={form?.title ?? ""}
                  onChange={(event) =>
                    form && updateForm({ ...form, title: event.target.value })
                  }
                  className="mt-2 w-full rounded-xl border border-[color:var(--border)] px-4 py-3 text-sm outline-none focus:border-emerald-500"
                />
              </label>

              <label className="text-sm font-semibold text-[var(--foreground)]">
                Spørgsmål / intro
                <textarea
                  value={form?.description ?? ""}
                  onChange={(event) =>
                    form &&
                    updateForm({ ...form, description: event.target.value })
                  }
                  rows={3}
                  className="mt-2 w-full resize-none rounded-xl border border-[color:var(--border)] px-4 py-3 text-sm outline-none focus:border-emerald-500"
                />
              </label>

              <div className="grid gap-3">
                <p className="text-sm font-semibold text-[var(--foreground)]">
                  Valgmuligheder
                </p>
                {form?.options.map((option) => (
                  <div
                    key={option.id}
                    className="flex items-center gap-3 rounded-xl border border-[color:var(--border)] px-4 py-3"
                  >
                    <span className="text-xs font-semibold text-slate-400">
                      {option.id.toUpperCase()}
                    </span>
                    <input
                      value={option.label}
                      onChange={(event) =>
                        form &&
                        updateForm({
                          ...form,
                          options: form.options.map((item) =>
                            item.id === option.id
                              ? { ...item, label: event.target.value }
                              : item
                          ),
                        })
                      }
                      className="w-full bg-transparent text-sm text-[var(--foreground)] outline-none"
                    />
                    <button
                      type="button"
                      className="text-xs font-semibold text-[color:var(--muted)]"
                      onClick={() => handleRemoveOption(option.id)}
                    >
                      Fjern
                    </button>
                  </div>
                ))}
                <button
                  type="button"
                  className="rounded-xl border border-dashed border-[color:var(--border)] px-4 py-3 text-sm font-semibold text-[color:var(--muted)]"
                  onClick={handleAddOption}
                >
                  + Tilføj valgmulighed
                </button>
              </div>

              <div className="rounded-xl border border-[color:var(--border)] px-4 py-3">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm font-semibold text-[var(--foreground)]">
                      Tidsbegrænset afstemning
                    </p>
                    <p className="text-xs text-[color:var(--muted)]">
                      Sæt en slutdato hvis den skal lukke automatisk.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() =>
                      form &&
                      updateForm({
                        ...form,
                        timed: !form.timed,
                        endsAt: form.timed ? null : form.endsAt,
                      })
                    }
                    className={`flex h-7 w-12 items-center rounded-full px-1 transition ${
                      form?.timed ? "bg-emerald-600" : "bg-slate-200"
                    }`}
                    aria-pressed={form?.timed ?? false}
                  >
                    <span
                      className={`h-5 w-5 rounded-full bg-white transition ${
                        form?.timed ? "translate-x-5" : "translate-x-0"
                      }`}
                    />
                  </button>
                </div>

                {form?.timed && (
                  <div className="mt-4 grid gap-3 md:grid-cols-2">
                    <label className="text-xs font-semibold text-slate-500">
                      Slutdato
                      <input
                        type="date"
                        className="mt-2 w-full rounded-lg border border-[color:var(--border)] px-3 py-2 text-sm text-[var(--foreground)]"
                        value={
                          form?.endsAt ? form.endsAt.slice(0, 10) : ""
                        }
                        onChange={(event) => {
                          if (!form) return;
                          const dateValue = event.target.value;
                          const timeValue = form.endsAt?.slice(11, 16) ?? "12:00";
                          updateForm({
                            ...form,
                            endsAt: dateValue ? `${dateValue}T${timeValue}` : null,
                          });
                        }}
                      />
                    </label>
                    <label className="text-xs font-semibold text-slate-500">
                      Sluttid
                      <input
                        type="time"
                        className="mt-2 w-full rounded-lg border border-[color:var(--border)] px-3 py-2 text-sm text-[var(--foreground)]"
                        value={
                          form?.endsAt ? form.endsAt.slice(11, 16) : ""
                        }
                        onChange={(event) => {
                          if (!form) return;
                          const dateValue = form.endsAt?.slice(0, 10) ?? "";
                          const timeValue = event.target.value;
                          updateForm({
                            ...form,
                            endsAt: dateValue ? `${dateValue}T${timeValue}` : null,
                          });
                        }}
                      />
                    </label>
                  </div>
                )}
              </div>

              <div className="flex flex-wrap gap-3 pt-2">
                <button
                  className="rounded-xl bg-emerald-600 px-6 py-3 text-sm font-semibold text-white disabled:opacity-60"
                  onClick={handleSave}
                  disabled={!form || saving}
                >
                  {saving ? "Gemmer..." : "Gem ændringer"}
                </button>
              </div>
            </div>
          </section>

          <aside className="space-y-6">
            <div className="rounded-2xl border border-[color:var(--border)] p-6">
              <div className="flex items-center justify-between">
                <h3 className="text-xs uppercase tracking-[0.2em] text-[color:var(--muted)]">
                  Resultater
                </h3>
                <span className="text-xs text-[color:var(--muted)]">
                  {loading ? "Opdaterer..." : `${totalVotes} stemmer`}
                </span>
              </div>
              <div className="mt-4 space-y-3">
                {poll?.options.map((option) => {
                  const percent = totalVotes
                    ? Math.round((option.votes / totalVotes) * 100)
                    : 0;
                  return (
                    <div
                      key={`teacher-result-${option.id}`}
                      className="rounded-xl border border-[color:var(--border)] px-4 py-3"
                    >
                      <div className="flex items-center justify-between text-sm font-medium">
                        <span>{option.label}</span>
                        <span className="text-[color:var(--muted)]">
                          {percent}% - {option.votes} stemmer
                        </span>
                      </div>
                      <div className="mt-2 h-2 w-full overflow-hidden rounded-full bg-[color:var(--border)]/60">
                        <div
                          className="h-full rounded-full bg-emerald-600"
                          style={{ width: `${percent}%` }}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
              <div className="mt-5 flex flex-wrap gap-3">
                <button
                  className="rounded-xl border border-emerald-600 px-4 py-2 text-sm font-semibold text-emerald-600"
                  onClick={handleReset}
                >
                  Nulstil afstemning
                </button>
              </div>
            </div>

            <div className="rounded-2xl border border-[color:var(--border)] p-6">
              <h3 className="text-xs uppercase tracking-[0.2em] text-[color:var(--muted)]">
                Status
              </h3>
              <div className="mt-4 space-y-3 text-sm text-[color:var(--muted)]">
                <div className="flex items-center justify-between">
                </div>
                <div className="flex items-center justify-between">
                  <span>Samlede stemmer</span>
                  <span className="font-semibold text-[var(--foreground)]">
                    {totalVotes}
                  </span>
                </div>
                <div className="flex items-center justify-between">
                  <span>Tidsbegrænset</span>
                  <span className="font-semibold text-[var(--foreground)]">
                    {poll?.timed ? "Ja" : "Nej"}
                  </span>
                </div>
              </div>
            </div>
          </aside>
        </div>
      </div>
    </div>
  );
}
