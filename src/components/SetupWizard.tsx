"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  DURATION_OPTIONS,
  TIMING_OPTIONS,
  INTEREST_OPTIONS,
  ACTIVITY_OPTIONS,
  CLIMATE_OPTIONS,
  TRANSPORT_OPTIONS,
  ACCOMMODATION_OPTIONS,
  PACE_OPTIONS,
  CROWD_OPTIONS,
  FOOD_OPTIONS,
  SCOPE_OPTIONS,
  PRIORITY_OPTIONS,
} from "@/lib/constants";
import type { Preferences } from "@/lib/types";
import { OptionPills, CheckablePill, Section, Field, inputClass } from "./ui";

const TITLES = [
  { heading: "Trip basics", sub: "How long, and when" },
  { heading: "What kind of trip do you want?", sub: "Select all that appeal to you" },
  { heading: "Travel comfort & logistics", sub: "How do you like to move and stay" },
  { heading: "Destination scope & priorities", sub: "Where to, and what matters most" },
];

const EMPTY: Preferences = {
  duration: "",
  timing: "",
  interests: [],
  activities: [],
  climate: "",
  transport: "",
  accommodation: "",
  pace: "",
  crowds: "",
  food: "",
  scope: "",
  priority: "",
};

export default function SetupWizard({ token }: { token: string }) {
  const router = useRouter();
  const [step, setStep] = useState(0);
  const [prefs, setPrefs] = useState<Preferences>(EMPTY);
  const [startingCity, setStartingCity] = useState("");
  const [specificDates, setSpecificDates] = useState("");
  const [myName, setMyName] = useState("");
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    (async () => {
      try {
        const res = await fetch(`/api/trips/${token}/status`, { cache: "no-store" });
        const json = await res.json();
        if (!res.ok) {
          setError(json.error ?? "This trip link is not valid.");
          return;
        }
        setMyName(json.me.name);
        if (json.me.completed) {
          router.replace(`/t/${token}/results`);
          return;
        }
      } catch {
        setError("Could not load the planner. Check your connection.");
      } finally {
        setLoading(false);
      }
    })();
  }, [token, router]);

  const set = <K extends keyof Preferences>(key: K, value: Preferences[K]) =>
    setPrefs((p) => ({ ...p, [key]: value }));

  const toggleMulti = (key: "interests" | "activities", item: string) =>
    set(
      key,
      prefs[key].includes(item)
        ? prefs[key].filter((x) => x !== item)
        : [...prefs[key], item],
    );

  const stepValid = useMemo(() => {
    switch (step) {
      case 0:
        return (
          prefs.duration &&
          prefs.timing &&
          (prefs.timing !== "specific-dates" || specificDates.trim())
        );
      case 1:
        return prefs.interests.length > 0 && prefs.activities.length > 0 && prefs.climate;
      case 2:
        return [
          prefs.transport,
          prefs.accommodation,
          prefs.pace,
          prefs.crowds,
          prefs.food,
        ].every(Boolean);
      default:
        return Boolean(prefs.scope && prefs.priority);
    }
  }, [step, prefs, specificDates]);

  async function submit() {
    setBusy(true);
    setError(null);
    try {
      const res = await fetch(`/api/participants/${token}/preferences`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          preferences: { ...prefs, specificDates: specificDates.trim() || undefined },
          startingCity: startingCity.trim(),
        }),
      });
      const json = await res.json();
      if (!res.ok || !json.ok) {
        setError(json.error ?? "Could not save. Try again.");
        return;
      }
      router.replace(`/t/${token}/results`);
    } catch {
      setError("Network error. Try again.");
    } finally {
      setBusy(false);
    }
  }

  if (loading) {
    return <p className="p-10 text-center text-zinc-500">Loading your planner…</p>;
  }
  if (error && !myName) {
    return (
      <div className="p-10 text-center text-red-500">
        {error}
        <div className="mt-3">
          <Link href="/" className="text-sm text-emerald-600 underline">
            Back to home
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto w-full max-w-2xl px-5 py-10">
      {/* progress */}
      <div className="mb-6 flex items-center gap-2">
        {TITLES.map((_, i) => (
          <div
            key={i}
            className={`h-1.5 flex-1 rounded-full ${i <= step ? "bg-emerald-500" : "bg-zinc-200 dark:bg-zinc-800"}`}
          />
        ))}
      </div>
      <p className="text-xs font-semibold tracking-widest text-emerald-600 uppercase">
        Step {step + 1} of 4 · Welcome, {myName}
      </p>
      <h1 className="text-2xl font-bold text-zinc-900 dark:text-zinc-50">{TITLES[step].heading}</h1>
      <p className="text-sm text-zinc-500 dark:text-zinc-400">{TITLES[step].sub}</p>

      <div className="mt-6 space-y-7">
        {step === 0 && (
          <>
            <Section title="Total trip duration (including travel days)">
              <OptionPills options={DURATION_OPTIONS} selected={prefs.duration} onSelect={(v) => set("duration", v)} />
            </Section>
            <Section title="When do you want to travel?">
              <OptionPills options={TIMING_OPTIONS} selected={prefs.timing} onSelect={(v) => set("timing", v)} />
              {prefs.timing === "specific-dates" && (
                <div className="mt-2">
                  <Field label="Your dates" hint="e.g. 20 Dec – 26 Dec 2026">
                    <input className={inputClass} value={specificDates} onChange={(e) => setSpecificDates(e.target.value)} placeholder="Your dates" />
                  </Field>
                </div>
              )}
            </Section>
          </>
        )}

        {step === 1 && (
          <>
            <Section title="Landscapes & vibes" hint="What appeals to you? Select all.">
              <div className="flex flex-wrap gap-2">
                {INTEREST_OPTIONS.map((o) => (
                  <CheckablePill
                    key={o}
                    label={o}
                    checked={prefs.interests.includes(o)}
                    onToggle={() => toggleMulti("interests", o)}
                  />
                ))}
              </div>
            </Section>
            <Section title="Activities you'd enjoy" hint="Select all.">
              <div className="flex flex-wrap gap-2">
                {ACTIVITY_OPTIONS.map((o) => (
                  <CheckablePill
                    key={o}
                    label={o}
                    checked={prefs.activities.includes(o)}
                    onToggle={() => toggleMulti("activities", o)}
                  />
                ))}
              </div>
            </Section>
            <Section title="Preferred climate">
              <OptionPills options={CLIMATE_OPTIONS} selected={prefs.climate} onSelect={(v) => set("climate", v)} />
            </Section>
          </>
        )}

        {step === 2 && (
          <>
            <Field label="Starting city" hint="Where will you start the journey from? (helps with plan realism)">
              <input className={inputClass} value={startingCity} onChange={(e) => setStartingCity(e.target.value)} placeholder="e.g. Delhi" />
            </Field>
            <Section title="Preferred transport from your starting city">
              <OptionPills options={TRANSPORT_OPTIONS} selected={prefs.transport} onSelect={(v) => set("transport", v)} />
            </Section>
            <Section title="Accommodation preference">
              <OptionPills options={ACCOMMODATION_OPTIONS} selected={prefs.accommodation} onSelect={(v) => set("accommodation", v)} />
            </Section>
            <Section title="How busy should the itinerary be?">
              <OptionPills options={PACE_OPTIONS} selected={prefs.pace} onSelect={(v) => set("pace", v)} />
            </Section>
            <Section title="Tourist crowds">
              <OptionPills options={CROWD_OPTIONS} selected={prefs.crowds} onSelect={(v) => set("crowds", v)} />
            </Section>
            <Section title="Food preference">
              <OptionPills options={FOOD_OPTIONS} selected={prefs.food} onSelect={(v) => set("food", v)} />
            </Section>
          </>
        )}

        {step === 3 && (
          <>
            <Section title="Where are you willing to travel?">
              <OptionPills options={SCOPE_OPTIONS} selected={prefs.scope} onSelect={(v) => set("scope", v)} />
            </Section>
            <Section title="What matters most to you?">
              <OptionPills options={PRIORITY_OPTIONS} selected={prefs.priority} onSelect={(v) => set("priority", v)} />
            </Section>
          </>
        )}

        {error && (
          <p className="rounded-lg bg-red-500/10 px-3 py-2 text-sm text-red-600">{error}</p>
        )}

        <div className="flex items-center justify-between gap-3 pt-2">
          <button
            onClick={() => setStep((s) => Math.max(0, s - 1))}
            disabled={step === 0 || busy}
            className="rounded-xl border border-zinc-300 px-5 py-3 text-sm font-semibold text-zinc-600 hover:border-zinc-400 disabled:opacity-30 dark:border-zinc-700 dark:text-zinc-300"
          >
            ← Back
          </button>
          {step < 3 ? (
            <button
              onClick={() => setStep((s) => s + 1)}
              disabled={!stepValid}
              className="rounded-xl bg-emerald-600 px-6 py-3 text-sm font-bold text-white hover:bg-emerald-700 disabled:cursor-not-allowed disabled:opacity-40"
            >
              Next →
            </button>
          ) : (
            <button
              onClick={submit}
              disabled={busy}
              className="rounded-xl bg-emerald-600 px-6 py-3 text-sm font-bold text-white hover:bg-emerald-700 disabled:opacity-50"
            >
              {busy ? "Saving…" : "Finish → see group results"}
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
