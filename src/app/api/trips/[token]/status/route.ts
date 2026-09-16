import { NextRequest } from "next/server";
import { errorResponse, getTripStatus } from "@/lib/trips";

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ token: string }> },
) {
  const { token } = await params;
  try {
    const status = await getTripStatus(token, request.headers);
    return Response.json(status, {
      headers: { "cache-control": "no-store" },
    });
  } catch (err) {
    return errorResponse(err, "Something went wrong.");
  }
}
