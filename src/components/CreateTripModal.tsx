"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import {
  WHO_WITH_OPTIONS,
  BUDGET_OPTIONS,
  TRAVELER_COUNT_OPTIONS,
} from "@/lib/constants";
import type { CreateTripResult } from "@/lib/trips";
import { OptionPills, Field, inputClass } from "./ui";

type CreateResponse = {
  ok: boolean;
  error?: string;
  organizerToken: string;
  participants: CreateTripResult["participants"];
};

export default function CreateTripModal({ onClose }: { onClose: () => void }) {
  const router = useRouter();
  const [tripName, setTripName] = useState("");
  const [whoWith, setWhoWith] = useState("");
  const [travelerCount, setTravelerCount] = useState("");
  const [budgetSlab, setBudgetSlab] = useState("");
  const [organizerName, setOrganizerName] = useState("");
  const [organizerPhone, setOrganizerPhone] = useState("+91");
  const [friends, setFriends] = useState<
    { name: string; phone: string }[]
  >([]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState<CreateResponse | null>(null);

  const canCreate = whoWith && travelerCount && budgetSlab && organizerName.trim() && organizerPhone.trim();

  const updateFriend = (index: number, patch: Partial<{ name: string; phone: string }>) =>
    setFriends((prev) => prev.map((f, j) => (j === index ? { ...f, ...patch } : f)));

  async function create() {
    setBusy(true);
    setError(null);
    try {
      const res = await fetch("/api/trips", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: tripName.trim() || undefined,
          whoWith,
          travelerCount,
          budgetSlab,
          organizer: { name: organizerName.trim(), phone: organizerPhone.trim() },
          friends: friends.filter((f) => f.name.trim() && f.phone.trim()),
        }),
      });
      const json = (await res.json()) as CreateResponse;
      if (!res.ok || !json.ok) {
        setError(json.error ?? "Could not create the trip. Try again.");
        return;
      }
      setDone(json);
    } catch {
      setError("Network error. Try again.");
    } finally {
      setBusy(false);
    }
  }

  if (done) {
    return (
      <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/60 p-4 backdrop-blur-sm sm:items-center">
        <div className="w-full max-w-lg rounded-2xl bg-white p-6 shadow-xl dark:bg-zinc-900">
          <h2 className="text-lg font-bold text-emerald-600 dark:text-emerald-400">
            🎉 Trip created!
          </h2>
          <p className="mt-1 text-sm text-zinc-600 dark:text-zinc-400">
            Invite links were sent via WhatsApp where configured. For anyone not yet
            messaged, tap their WhatsApp button to send the link yourself.
          </p>
          <ul className="mt-4 max-h-64 space-y-2 overflow-y-auto">
            {done.participants.map((p) => (
              <li
                key={p.token}
                className="flex items-center justify-between gap-3 rounded-lg border border-zinc-200 px-3 py-2 text-sm dark:border-zinc-700"
              >
                <span className="min-w-0 truncate font-medium text-zinc-900 dark:text-zinc-100">
                  {p.name}
                  <span className="ml-2 text-xs font-normal text-zinc-500">{p.phone}</span>
                </span>
                <span
                  className={`shrink-0 rounded-full px-2 py-0.5 text-xs ${
                    p.inviteStatus === "sent"
                      ? "bg-emerald-500/10 text-emerald-600"
                      : p.inviteStatus === "failed"
                        ? "bg-red-500/10 text-red-600"
                        : "bg-amber-500/10 text-amber-600"
                  }`}
                >
                  {p.inviteStatus === "sent"
                    ? "sent ✓"
                    : p.inviteStatus === "failed"
                      ? "failed"
                      : "not sent"}
                </span>
                <a
                  href={p.waMeLink}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="shrink-0 rounded-full bg-[#25D366] px-3 py-1 text-xs font-semibold text-white"
                >
                  WhatsApp
                </a>
              </li>
            ))}
          </ul>
          <button
            onClick={() => router.push(`/t/${done.organizerToken}`)}
            className="mt-5 w-full rounded-xl bg-emerald-600 px-4 py-3 font-semibold text-white hover:bg-emerald-700"
          >
            Continue to my preferences →
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/60 p-4 backdrop-blur-sm sm:items-center">
      <div className="max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-2xl bg-white p-6 shadow-xl dark:bg-zinc-900">
        <div className="flex items-start justify-between">
          <h2 className="text-xl font-bold text-zinc-900 dark:text-zinc-100">
            Plan a group trip
          </h2>
          <button
            onClick={onClose}
            className="rounded-full px-2 text-xl text-zinc-400 hover:text-zinc-600"
            aria-label="Close"
          >
            ✕
          </button>
        </div>

        <div className="mt-5 space-y-5">
          <Field label="Trip name (optional)">
            <input
              className={inputClass}
              value={tripName}
              onChange={(e) => setTripName(e.target.value)}
              placeholder="e.g. Uttarakhand winter trip"
            />
          </Field>

          <Field label="Number of travelers">
            <OptionPills options={TRAVELER_COUNT_OPTIONS} selected={travelerCount} onSelect={setTravelerCount} />
          </Field>

          <Field label="Who are you traveling with?">
            <OptionPills options={WHO_WITH_OPTIONS} selected={whoWith} onSelect={setWhoWith} />
          </Field>

          <Field
            label="Total budget for the entire group (₹)"
            hint="Includes travel, accommodation, food, activities, local transport, and a small emergency buffer."
          >
            <OptionPills options={BUDGET_OPTIONS} selected={budgetSlab} onSelect={setBudgetSlab} />
          </Field>

          <div className="grid gap-3 border-t border-zinc-200 pt-4 dark:border-zinc-700 sm:grid-cols-2">
            <Field label="Your name">
              <input className={inputClass} value={organizerName} onChange={(e) => setOrganizerName(e.target.value)} placeholder="e.g. Arjun" />
            </Field>
            <Field label="Your WhatsApp number">
              <input
                className={inputClass}
                value={organizerPhone}
                onChange={(e) => setOrganizerPhone(e.target.value)}
                placeholder="+91 98765 43210"
                inputMode="tel"
              />
            </Field>
          </div>

          <div className="border-t border-zinc-200 pt-4 dark:border-zinc-700">
            <p className="text-sm font-medium text-zinc-700 dark:text-zinc-300">
              Friends joining (WhatsApp numbers)
            </p>
            <p className="mb-2 text-xs text-zinc-500 dark:text-zinc-400">
              Each friend gets a personal link to fill their preferences.
            </p>
            <div className="space-y-2">
              {friends.map((f, i) => (
                <div key={i} className="grid gap-2 sm:grid-cols-[1fr_1fr_auto]">
                  <input
                    className={inputClass}
                    value={f.name}
                    onChange={(e) => updateFriend(i, { name: e.target.value })}
                    placeholder="Name"
                  />
                  <input
                    className={inputClass}
                    value={f.phone}
                    onChange={(e) => updateFriend(i, { phone: e.target.value })}
                    placeholder="+91 …"
                    inputMode="tel"
                  />
                  <button
                    onClick={() => setFriends(friends.filter((_, j) => j !== i))}
                    className="rounded-lg px-3 text-zinc-400 hover:text-red-500"
                    aria-label={`Remove ${f.name || "friend"}`}
                  >
                    ✕
                  </button>
                </div>
              ))}
              <button
                onClick={() => setFriends([...friends, { name: "", phone: "+91" }])}
                className="rounded-lg border border-dashed border-zinc-300 px-4 py-2 text-sm font-medium text-zinc-600 hover:border-emerald-400 hover:text-emerald-600 dark:border-zinc-600 dark:text-zinc-300"
              >
                + Add friend
              </button>
            </div>
          </div>

          {error && (
            <p className="rounded-lg bg-red-500/10 px-3 py-2 text-sm text-red-600">{error}</p>
          )}

          <button
            disabled={!canCreate || busy}
            onClick={create}
            className="w-full rounded-xl bg-emerald-600 px-4 py-3 font-semibold text-white transition-colors hover:bg-emerald-700 disabled:cursor-not-allowed disabled:opacity-40"
          >
            {busy ? "Creating group…" : "Create trip & invite friends"}
          </button>
        </div>
      </div>
    </div>
  );
}
