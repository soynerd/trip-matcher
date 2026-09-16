import { NextRequest } from "next/server";
import { getParticipantByToken, generateForTrip, httpError, errorResponse } from "@/lib/trips";
import { prisma } from "@/lib/prisma";

export async function POST(
  _request: NextRequest,
  { params }: { params: Promise<{ token: string }> },
) {
  const { token } = await params;
  try {
    const participant = await getParticipantByToken(token);
    const trip = participant.trip;

    if (trip.status === "ready" || trip.status === "generating") {
      return Response.json({ ok: true, status: trip.status });
    }
    if (trip.status === "collecting") {
      const pending = await prisma.participant.count({
        where: { tripId: trip.id, completedAt: null },
      });
      if (pending > 0) {
        throw httpError(
          "Not everyone has finished planning yet — generation starts when the whole group is done.",
          409,
        );
      }
    }

    const recs = await generateForTrip(trip.id);
    return Response.json({ ok: true, status: recs ? "ready" : "error" });
  } catch (err) {
    return errorResponse(
      err,
      "Generation failed. Try again.",
      "POST /api/trips/[token]/generate",
    );
  }
}
