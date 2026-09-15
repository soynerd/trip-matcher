import { NextRequest } from "next/server";
import { savePreferences, httpError, errorResponse } from "@/lib/trips";
import type { Preferences } from "@/lib/types";

export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ token: string }> },
) {
  const { token } = await params;
  try {
    const body = (await request.json()) as { preferences: Preferences; startingCity?: string };
    if (!body?.preferences) {
      throw httpError("preferences payload is required");
    }
    const result = await savePreferences(token, body.preferences, body.startingCity);
    return Response.json({ ok: true, ...result });
  } catch (err) {
    return errorResponse(
      err,
      "Something went wrong. Try again.",
      "POST /api/participants/[token]/preferences",
    );
  }
}
