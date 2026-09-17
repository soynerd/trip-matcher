import { NextRequest } from "next/server";
import { createTrip, errorResponse, httpError } from "@/lib/trips";
import type { CreateTripInput } from "@/lib/types";
import {
  WHO_WITH_OPTIONS,
  BUDGET_OPTIONS,
  TRAVELER_COUNT_OPTIONS,
  hasOptionValue,
} from "@/lib/constants";

export async function POST(request: NextRequest) {
  try {
    const body = (await request.json()) as CreateTripInput;
    if (!hasOptionValue(WHO_WITH_OPTIONS, body.whoWith)) {
      throw httpError("Invalid 'who are you traveling with' value");
    }
    if (!hasOptionValue(BUDGET_OPTIONS, body.budgetSlab)) {
      throw httpError("Invalid budget selection");
    }
    if (!hasOptionValue(TRAVELER_COUNT_OPTIONS, body.travelerCount)) {
      throw httpError("Invalid traveler count");
    }
    if (!body.organizer?.name || !body.organizer?.phone) {
      throw httpError("Organizer name and phone are required");
    }
    const result = await createTrip(body, request.headers);
    return Response.json({ ok: true, ...result });
  } catch (err) {
    return errorResponse(err, "Something went wrong. Try again.", "POST /api/trips");
  }
}
