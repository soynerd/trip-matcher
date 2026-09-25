import { prisma } from "./prisma";
import type { Prisma } from "../generated/prisma/client";
import type { CreateTripInput, Preferences, TripRecommendations } from "./types";
import { isValidPreferences } from "./types";
import { randomBytes } from "crypto";
import {
  defaultInviteText,
  sendTemplateMessage,
  waMeLink,
  whatsappConfigured,
} from "./whatsapp";
import { generateRecommendations } from "./ai";

type AppError = { message: string; status: number };

export function httpError(message: string, status = 400): AppError {
  return { message, status };
}

export function errorResponse(
  err: unknown,
  fallbackMessage: string,
  logContext?: string,
): Response {
  const { message, status } = (err ?? {}) as Partial<AppError>;
  const isHttp = typeof status === "number" && status >= 400 && status < 600;
  if (logContext) console.error(`${logContext} failed:`, err);
  return Response.json(
    { ok: false, error: isHttp && message ? message : fallbackMessage },
    { status: isHttp ? status : 500 },
  );
}

// ---------- phone normalization ----------

function normalizePhone(raw: string): string | null {
  const digits = raw.replace(/[^\d]/g, "");
  if (digits.length < 10 || digits.length > 15) return null;
  return digits;
}

function newToken(): string {
  return randomBytes(12).toString("hex");
}

// ---------- app origin ----------

function baseUrlFromHeaders(headers: Headers): string {
  const envUrl = process.env.NEXT_PUBLIC_APP_URL;
  if (envUrl) return envUrl.replace(/\/$/, "");
  const host = headers.get("host") ?? "localhost:3000";
  const proto =
    headers.get("x-forwarded-proto") ?? (host.startsWith("localhost") ? "http" : "https");
  return `${proto}://${host}`;
}

// ---------- create trip ----------

export type CreateTripResult = {
  tripId: string;
  organizerToken: string;
  participants: {
    name: string;
    phone: string;
    token: string;
    inviteStatus: string;
    waMeLink: string;
  }[];
};

export async function createTrip(
  input: CreateTripInput,
  headers: Headers,
): Promise<CreateTripResult> {
  if (!input || typeof input !== "object") {
    throw httpError("Invalid request body");
  }
  const organizerPhone = normalizePhone(input.organizer?.phone ?? "");
  const organizerName = (input.organizer?.name ?? "").trim();
  if (!organizerPhone) throw httpError("Organizer phone number is invalid");
  if (!organizerName) throw httpError("Organizer name is required");

  const friends = (input.friends ?? [])
    .map((f) => ({ name: (f.name ?? "").trim(), phone: normalizePhone(f.phone ?? "") }))
    .filter((f): f is { name: string; phone: string } => !!(f.name && f.phone));

  if (new Set([organizerPhone, ...friends.map((f) => f.phone)]).size !== friends.length + 1) {
    throw httpError("Duplicate phone numbers in the group");
  }

  const base = baseUrlFromHeaders(headers);
  const trip = await prisma.trip.create({
    data: {
      name: input.name?.trim() || null,
      whoWith: input.whoWith,
      travelerCount: parseTravelerCount(input.travelerCount),
      budgetSlab: input.budgetSlab,
      participants: {
        create: [
          {
            name: organizerName,
            phone: organizerPhone,
            isOrganizer: true,
            token: newToken(),
            inviteStatus: "skipped", // organizer is already on the site
          },
          ...friends.map((f) => ({
            name: f.name,
            phone: f.phone,
            isOrganizer: false,
            token: newToken(),
          })),
        ],
      },
    },
    include: { participants: true },
  });

  // Send WhatsApp invites (best-effort; wa.me fallback always returned).
  const linkFor = (token: string) => `${base}/t/${token}`;
  const results: CreateTripResult["participants"] = [];
  for (const p of trip.participants) {
    const link = linkFor(p.token);
    if (p.isOrganizer) {
      results.push({ name: p.name, phone: p.phone, token: p.token, inviteStatus: "skipped", waMeLink: waMeLink(p.phone, defaultInviteText(p.name, link)) });
      continue;
    }
    let inviteStatus = "failed";
    let inviteError: string | undefined;
    if (whatsappConfigured()) {
      const res = await sendTemplateMessage(p.phone, p.name, link);
      if (res.ok) inviteStatus = "sent";
      else inviteError = res.error;
    } else {
      // Not configured: leave pending and rely on manual wa.me sharing.
      inviteStatus = "pending";
    }
    await prisma.participant.update({
      where: { id: p.id },
      data: { inviteStatus, inviteError },
    });
    results.push({ name: p.name, phone: p.phone, token: p.token, inviteStatus, waMeLink: waMeLink(p.phone, defaultInviteText(p.name, link)) });
  }

  return {
    tripId: trip.id,
    organizerToken: trip.participants.find((p) => p.isOrganizer)!.token,
    participants: results,
  };
}

function parseTravelerCount(raw: string): number {
  const m = /^(\d+)/.exec(raw);
  if (!m) return 1;
  const n = parseInt(m[1], 10);
  if (raw.endsWith("+")) return Math.max(n, 10);
  return n;
}

// ---------- participant state ----------

export async function getParticipantByToken(token: string) {
  const participant = await prisma.participant.findUnique({
    where: { token },
    include: { trip: true },
  });
  if (!participant) throw httpError("Trip link not found", 404);
  return participant;
}

// ---------- save preferences ----------

type SavePreferencesResult = {
  allCompleted: boolean;
  generationStarted: boolean;
};

export async function savePreferences(
  token: string,
  prefs: Preferences,
  startingCity?: string,
): Promise<SavePreferencesResult> {
  if (!isValidPreferences(prefs)) throw httpError("Invalid preferences payload");

  const participant = await getParticipantByToken(token);
  if (participant.completedAt) return { allCompleted: true, generationStarted: false };

  await prisma.participant.update({
    where: { id: participant.id },
    data: {
      preferences: prefs,
      completedAt: new Date(),
      startingCity: startingCity?.trim() || null,
    },
  });

  const trip = participant.trip;
  const allParticipants = await prisma.participant.findMany({
    where: { tripId: trip.id },
  });
  const allCompleted = allParticipants.every((p) => p.completedAt !== null);

  let generationStarted = false;
  if (allCompleted && trip.status === "collecting") {
    generationStarted = true;
    // Kick off generation in the background; the status page polls.
    void generateForTrip(trip.id).catch(() => {
      /* error state already recorded */
    });
  }

  return { allCompleted, generationStarted };
}

export async function generateForTrip(tripId: string): Promise<TripRecommendations | null> {
  const trip = await prisma.trip.findUnique({ where: { id: tripId } });
  if (!trip) throw httpError("Trip not found", 404);

  if (trip.status === "ready" && trip.recommendations) {
    return trip.recommendations as unknown as TripRecommendations;
  }

  const participants = await prisma.participant.findMany({
    where: { tripId, completedAt: { not: null } },
  });
  const withPrefs = participants.filter((p) => isValidPreferences(p.preferences));
  if (withPrefs.length === 0) {
    throw httpError("No completed preferences to work from", 400);
  }

  await prisma.trip.update({
    where: { id: tripId },
    data: { status: "generating", recommendationsError: null },
  });

  try {
    const recs = await generateRecommendations({
      tripName: trip.name,
      whoWith: trip.whoWith,
      travelerCount: trip.travelerCount,
      budgetSlab: trip.budgetSlab,
      participants: withPrefs.map((p) => ({
        name: p.name,
        startingCity: p.startingCity,
        preferences: p.preferences as Preferences,
      })),
    });
    await prisma.trip.update({
      where: { id: tripId },
      data: {
        status: "ready",
        recommendations: recs as unknown as Prisma.InputJsonValue,
        recommendationsGeneratedAt: new Date(),
        recommendationsError: null,
      },
    });
    return recs;
  } catch (err) {
    await prisma.trip.update({
      where: { id: tripId },
      data: {
        status: "error",
        recommendationsError: err instanceof Error ? err.message : "Generation failed",
      },
    });
    return null;
  }
}

// ---------- status aggregated for a participant ----------

export type TripStatus = {
  me: { name: string; isOrganizer: boolean; completed: boolean };
  trip: {
    id: string;
    name: string | null;
    budgetSlab: string;
    withCount: number;
    status: "collecting" | "generating" | "ready" | "error";
    recommendations?: TripRecommendations;
    recommendationsError?: string | null;
  };
  participants: {
    name: string;
    isOrganizer: boolean;
    completed: boolean;
    inviteStatus: string;
    inviteError?: string | null;
    link: string;
    waMeLink: string;
  }[];
  whatsappConfigured: boolean;
};

export async function getTripStatus(
  token: string,
  headers: Headers,
): Promise<TripStatus> {
  const participant = await getParticipantByToken(token);
  const base = baseUrlFromHeaders(headers);
  const siblings = await prisma.participant.findMany({
    where: { tripId: participant.tripId },
    orderBy: { createdAt: "asc" },
  });
  const trip = participant.trip;

  return {
    me: {
      name: participant.name,
      isOrganizer: participant.isOrganizer,
      completed: participant.completedAt !== null,
    },
    trip: {
      id: trip.id,
      name: trip.name,
      budgetSlab: trip.budgetSlab,
      withCount: trip.travelerCount,
      status: trip.status as TripStatus["trip"]["status"],
      recommendations:
        trip.status === "ready"
          ? (trip.recommendations as unknown as TripRecommendations)
          : undefined,
      recommendationsError: trip.status === "error" ? trip.recommendationsError : null,
    },
    participants: siblings.map((p) => {
      const link = `${base}/t/${p.token}`;
      return {
        name: p.name,
        isOrganizer: p.isOrganizer,
        completed: p.completedAt !== null,
        inviteStatus: p.inviteStatus,
        inviteError: p.inviteError,
        link,
        waMeLink: waMeLink(p.phone, defaultInviteText(p.name, link)),
      };
    }),
    whatsappConfigured: whatsappConfigured(),
  };
}
