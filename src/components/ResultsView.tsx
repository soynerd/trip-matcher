"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import type { TripStatus } from "@/lib/trips";
import { BUDGET_OPTIONS, labelOf } from "@/lib/constants";

async function fetchTripStatus(
  token: string,
): Promise<{ ok: true; data: TripStatus } | { ok: false; error: string }> {
  try {
    const res = await fetch(`/api/trips/${token}/status`, { cache: "no-store" });
    const json = await res.json();
    if (!res.ok) {
      return { ok: false, error: json.error ?? "Could not load this trip." };
    }
    return { ok: true, data: json as TripStatus };
  } catch {
    return { ok: false, error: "Network error." };
  }
}

export default function ResultsView({ token }: { token: string }) {
  const [state, setState] = useState<TripStatus | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [expanded, setExpanded] = useState<string | null>(null);
  const [retrying, setRetrying] = useState(false);

  const applyResult = useCallback((result: Awaited<ReturnType<typeof fetchTripStatus>>) => {
    if (result.ok) {
      setState(result.data);
      setLoadError(null);
    } else {
      setLoadError(result.error);
    }
  }, []);

  const status = state?.trip.status;
  const shouldPoll = !status || status === "collecting" || status === "generating";

  useEffect(() => {
    if (!shouldPoll) return;
    let active = true;
    const poll = async () => {
      const result = await fetchTripStatus(token);
      if (active) applyResult(result);
    };
    void poll();
    const interval = setInterval(() => {
      void poll();
    }, 5000);
    return () => {
      active = false;
      clearInterval(interval);
    };
  }, [token, shouldPoll, applyResult]);

  async function retryGenerate() {
    setRetrying(true);
    try {
      await fetch(`/api/trips/${token}/generate`, { method: "POST" });
      applyResult(await fetchTripStatus(token));
    } finally {
      setRetrying(false);
    }
  }

  if (loadError && !state) {
    return (
      <div className="p-10 text-center">
        <p className="text-red-500">{loadError}</p>
        <Link href="/" className="mt-3 inline-block text-sm text-emerald-600 underline">
          Back to home
        </Link>
      </div>
    );
  }
  if (!state) {
    return <p className="p-10 text-center text-zinc-500">Loading trip…</p>;
  }

  const { trip, participants, me } = state;
  const doneCount = participants.filter((p) => p.completed).length;

  return (
    <div className="mx-auto w-full max-w-3xl px-5 py-10">
      <p className="text-xs font-semibold tracking-widest text-emerald-600 uppercase">
        {me.isOrganizer ? "You organized this trip" : "Group trip"}
      </p>
      <h1 className="text-3xl font-extrabold text-zinc-900 dark:text-zinc-50">
        {trip.name || "Our group trip"}
      </h1>
      <p className="mt-1 text-sm text-zinc-500 dark:text-zinc-400">
        {trip.withCount} traveler(s) · Budget: {labelOf(BUDGET_OPTIONS, trip.budgetSlab)}
      </p>

      {/* group progress */}
      <div className="mt-6 rounded-2xl border border-zinc-200 bg-white p-4 dark:border-zinc-800 dark:bg-zinc-900">
        <div className="flex items-center justify-between">
          <h2 className="font-bold text-zinc-900 dark:text-zinc-100">Group progress</h2>
          <span className="text-sm font-semibold text-emerald-600">
            {doneCount}/{participants.length} completed
          </span>
        </div>
        <ul className="mt-3 space-y-2">
          {participants.map((p) => (
            <li key={p.link} className="flex items-center justify-between gap-2 text-sm">
              <span className="font-medium text-zinc-800 dark:text-zinc-200">
                {p.name}
                {p.isOrganizer && <span className="ml-2 text-xs text-zinc-400">(organizer)</span>}
              </span>
              <span className="flex items-center gap-2">
                {p.completed ? (
                  <span className="rounded-full bg-emerald-500/10 px-2 py-0.5 text-xs font-semibold text-emerald-600">✓ done</span>
                ) : (
                  <span className="rounded-full bg-amber-500/10 px-2 py-0.5 text-xs font-semibold text-amber-600">waiting</span>
                )}
                {!p.completed && !p.isOrganizer && p.inviteStatus !== "sent" && (
                  <a
                    href={p.waMeLink}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="rounded-full bg-[#25D366] px-2.5 py-0.5 text-xs font-semibold text-white"
                  >
                    WhatsApp
                  </a>
                )}
              </span>
            </li>
          ))}
        </ul>
      </div>

      {/* state-dependent body */}
      {trip.status === "collecting" && (
        <div className="mt-6 rounded-2xl border border-amber-300 bg-amber-50 p-5 text-center text-sm text-amber-800 dark:border-amber-800 dark:bg-amber-950/40 dark:text-amber-200">
          Waiting for everyone to finish the planner. The AI starts matching the
          moment all answers are in — check back or share more nudge-links above.
        </div>
      )}

      {trip.status === "generating" && (
        <div className="mt-6 rounded-2xl border border-emerald-200 bg-emerald-50 p-6 text-center dark:border-emerald-900 dark:bg-emerald-950/30">
          <div className="mx-auto mb-3 h-8 w-8 animate-spin rounded-full border-4 border-emerald-400 border-t-transparent" />
          <p className="font-semibold text-emerald-700 dark:text-emerald-300">
            Everyone is done! Our AI is comparing destinations that fit your whole group…
          </p>
          <p className="mt-1 text-xs text-emerald-600/70 dark:text-emerald-400/70">usually 30–60 seconds</p>
        </div>
      )}

      {trip.status === "error" && (
        <div className="mt-6 rounded-2xl border border-red-300 bg-red-50 p-5 text-center dark:border-red-900 dark:bg-red-950/30">
          <p className="font-semibold text-red-700 dark:text-red-300">
            Generating recommendations failed
          </p>
          <p className="mt-1 text-sm text-red-600/80 dark:text-red-400/80">{trip.recommendationsError}</p>
          <button
            onClick={retryGenerate}
            disabled={retrying}
            className="mt-3 rounded-xl bg-red-600 px-5 py-2.5 text-sm font-bold text-white hover:bg-red-700 disabled:opacity-50"
          >
            {retrying ? "Retrying…" : "Try again"}
          </button>
        </div>
      )}

      {trip.status === "ready" && trip.recommendations && (
        <div className="mt-8">
          <p className="rounded-2xl bg-emerald-50 px-4 py-3 text-sm leading-6 text-emerald-900 dark:bg-emerald-950/40 dark:text-emerald-200">
            {trip.recommendations.summary}
          </p>
          <div className="mt-5 space-y-4">
            {trip.recommendations.recommendations.map((r, i) => (
              <article
                key={r.name}
                className="overflow-hidden rounded-2xl border border-zinc-200 bg-white shadow-sm dark:border-zinc-800 dark:bg-zinc-900"
              >
                <button
                  onClick={() => setExpanded(expanded === r.name ? null : r.name)}
                  className="w-full p-5 text-left"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="rounded-full bg-zinc-900 px-2 py-0.5 text-xs font-bold text-white dark:bg-zinc-100 dark:text-zinc-900">
                          #{i + 1}
                        </span>
                        <h3 className="text-lg font-bold text-zinc-900 dark:text-zinc-50">{r.name}</h3>
                      </div>
                      <p className="text-xs text-zinc-500 dark:text-zinc-400">{r.region}</p>
                    </div>
                    <span className="shrink-0 text-xs text-zinc-400">{expanded === r.name ? "▲ hide" : "▼ details"}</span>
                  </div>
                  <p className="mt-2 text-sm leading-6 text-zinc-600 dark:text-zinc-300">{r.whyGreat}</p>
                  <div className="mt-3 flex flex-wrap gap-2 text-xs">
                    <span className="rounded-full bg-zinc-100 px-2.5 py-1 dark:bg-zinc-800">🗓 {r.bestTime}</span>
                    <span className="rounded-full bg-zinc-100 px-2.5 py-1 dark:bg-zinc-800">👥 {r.crowdLevel}</span>
                    <span className="rounded-full bg-emerald-100 px-2.5 py-1 font-semibold text-emerald-700 dark:bg-emerald-900/60 dark:text-emerald-300">
                      💰 {r.budget.perPerson} per person
                    </span>
                  </div>
                </button>

                {expanded === r.name && (
                  <div className="border-t border-zinc-100 p-5 text-sm leading-6 text-zinc-700 dark:border-zinc-800 dark:text-zinc-300">
                    <section className="grid gap-4 sm:grid-cols-2">
                      <SectionBlock title="🚆 Getting there & around">{r.transportNotes}</SectionBlock>
                      <SectionBlock title="🛏 Where to stay">
                        <BulletList items={r.staySuggestions} />
                      </SectionBlock>
                      <SectionBlock title="🍽 Food">{r.foodNotes}</SectionBlock>
                      <SectionBlock title="✨ Unique experiences">
                        <BulletList items={r.uniqueExperiences} />
                      </SectionBlock>
                    </section>

                    <SectionBlock title="🗺 Day-by-day">
                      <ol className="space-y-2">
                        {r.itinerary.map((d) => (
                          <li key={d.day} className="rounded-lg bg-zinc-50 p-3 dark:bg-zinc-800/60">
                            <span className="text-xs font-bold text-emerald-600">{d.day}</span>
                            <span className="ml-2 font-semibold text-zinc-900 dark:text-zinc-100">{d.title}</span>
                            <p className="mt-0.5 text-xs text-zinc-600 dark:text-zinc-400">{d.description}</p>
                          </li>
                        ))}
                      </ol>
                    </SectionBlock>

                    <SectionBlock title="💰 Budget for the group">
                      <p><strong>Per person:</strong> {r.budget.perPerson}</p>
                      <p><strong>Whole group:</strong> {r.budget.group}</p>
                      <p className="mt-1 text-xs text-zinc-500 dark:text-zinc-400">{r.budget.breakdown}</p>
                    </SectionBlock>

                    <SectionBlock title="💡 Tips">
                      <BulletList items={r.tips} />
                    </SectionBlock>
                  </div>
                )}
              </article>
            ))}
          </div>
        </div>
      )}

      <p className="mt-10 text-center text-xs text-zinc-400">
        Powered by tripmatch ·
        <Link href="/" className="ml-1 underline">plan another trip</Link>
      </p>
    </div>
  );
}

function BulletList({ items }: { items: string[] }) {
  return (
    <ul className="list-inside list-disc">
      {items.map((s, idx) => (
        <li key={idx}>{s}</li>
      ))}
    </ul>
  );
}

function SectionBlock({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div>
      <h4 className="text-sm font-bold text-zinc-900 dark:text-zinc-100">{title}</h4>
      <div className="mt-1 text-xs leading-6 sm:text-sm">{children}</div>
    </div>
  );
}
