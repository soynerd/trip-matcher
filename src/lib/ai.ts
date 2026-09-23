import type { Preferences, TripRecommendations } from "./types";
import {
  BUDGET_OPTIONS,
  DURATION_OPTIONS,
  TIMING_OPTIONS,
  CLIMATE_OPTIONS,
  TRANSPORT_OPTIONS,
  ACCOMMODATION_OPTIONS,
  PACE_OPTIONS,
  CROWD_OPTIONS,
  FOOD_OPTIONS,
  SCOPE_OPTIONS,
  PRIORITY_OPTIONS,
  WHO_WITH_OPTIONS,
  labelOf,
} from "./constants";

type ParticipantPref = {
  name: string;
  startingCity: string | null;
  preferences: Preferences;
};

type GenerationInput = {
  tripName: string | null;
  whoWith: string;
  travelerCount: number;
  budgetSlab: string;
  participants: ParticipantPref[];
};

const RECOMMENDATION_SCHEMA = {
  type: "object",
  properties: {
    summary: {
      type: "string",
      description:
        "One-paragraph summary of what the group wants and how these destinations fit.",
    },
    recommendations: {
      type: "array",
      minItems: 3,
      maxItems: 4,
      items: {
        type: "object",
        properties: {
          name: { type: "string", description: "Destination, e.g. 'Coorg, Karnataka'" },
          region: { type: "string", description: "State / country / region" },
          whyGreat: {
            type: "string",
            description:
              "2-4 sentences on why this fits the combined group preferences, referencing their actual stated interests and constraints.",
          },
          bestTime: { type: "string", description: "Recommended time to visit + ideal season" },
          crowdLevel: { type: "string", description: "How touristy it is, aligned with their crowd preference" },
          transportNotes: {
            type: "string",
            description:
              "Realistic way to get there from the group's starting cities and get around locally, matching their transport preference.",
          },
          staySuggestions: {
            type: "array",
            minItems: 2,
            maxItems: 4,
            items: { type: "string" },
            description: "Types and example areas/kinds of stays matching their accommodation preference",
          },
          foodNotes: { type: "string", description: "Local food scene aligned with their food preference" },
          itinerary: {
            type: "array",
            minItems: 2,
            maxItems: 10,
            items: {
              type: "object",
              properties: {
                day: { type: "string", description: "Day label like 'Day 1'" },
                title: { type: "string" },
                description: { type: "string", description: "1-2 sentences per day" },
              },
              required: ["day", "title", "description"],
              additionalProperties: false,
            },
            description: "Skeleton itinerary matching the trip duration",
          },
          budget: {
            type: "object",
            properties: {
              perPerson: { type: "string", description: "Estimated cost per person in ₹" },
              group: { type: "string", description: "Estimated total for the whole group in ₹" },
              breakdown: {
                type: "string",
                description:
                  "Rough split: travel, accommodation, food, activities, local transport, plus a small emergency buffer (~5-10%).",
              },
            },
            required: ["perPerson", "group", "breakdown"],
            additionalProperties: false,
          },
          uniqueExperiences: {
            type: "array",
            minItems: 2,
            maxItems: 5,
            items: { type: "string" },
            description: "Signature experiences specific to this place",
          },
          tips: {
            type: "array",
            minItems: 2,
            maxItems: 4,
            items: { type: "string" },
            description: "Practical booking/logistics tips",
          },
        },
        required: [
          "name",
          "region",
          "whyGreat",
          "bestTime",
          "crowdLevel",
          "transportNotes",
          "staySuggestions",
          "foodNotes",
          "itinerary",
          "budget",
          "uniqueExperiences",
          "tips",
        ],
        additionalProperties: false,
      },
    },
  },
  required: ["summary", "recommendations"],
  additionalProperties: false,
} as const;

function buildPrompt(input: GenerationInput): string {
  const budget = labelOf(BUDGET_OPTIONS, input.budgetSlab);
  const who = labelOf(WHO_WITH_OPTIONS, input.whoWith);

  const peopleBlocks = input.participants
    .map((p, i) => {
      const prefs = p.preferences;
      const interests = prefs.interests.join(", ") || "none listed";
      const activities = prefs.activities.join(", ") || "none listed";
      return [
        `TRAVELER ${i + 1}: ${p.name}` +
          (p.startingCity ? ` (starting from ${p.startingCity})` : ""),
        `- Trip duration wanted: ${labelOf(DURATION_OPTIONS, prefs.duration)}`,
        `- Travel timing: ${labelOf(TIMING_OPTIONS, prefs.timing)}${
          prefs.specificDates ? `, dates: ${prefs.specificDates}` : ""
        }`,
        `- Landscape interests: ${interests}`,
        `- Activities: ${activities}`,
        `- Climate: ${labelOf(CLIMATE_OPTIONS, prefs.climate)}`,
        `- Transport from home: ${labelOf(TRANSPORT_OPTIONS, prefs.transport)}`,
        `- Accommodation: ${labelOf(ACCOMMODATION_OPTIONS, prefs.accommodation)}`,
        `- Itinerary pace: ${labelOf(PACE_OPTIONS, prefs.pace)}`,
        `- Crowds: ${labelOf(CROWD_OPTIONS, prefs.crowds)}`,
        `- Food: ${labelOf(FOOD_OPTIONS, prefs.food)}`,
        `- Destination scope: ${labelOf(SCOPE_OPTIONS, prefs.scope)}`,
        `- What matters most: ${labelOf(PRIORITY_OPTIONS, prefs.priority)}`,
      ]
        .map((l) => `  ${l}`)
        .join("\n");
    })
    .join("\n\n");

  return `You are an expert Indian travel planner. A group has told you their preferences and you must recommend 3-4 destinations that best fit EVERYONE together.

TRIP CONTEXT:
- Trip name: ${input.tripName ?? "Unnamed trip"}
- Group: ${who}, ${input.travelerCount} traveler(s)
- TOTAL BUDGET for the ENTIRE group: ${budget}. This budget covers travel, accommodation, food, activities, local transport, and a small emergency buffer. All estimates must stay inside it.
- If durations differ between travelers, pick a duration that works for the group (a short trip if most want short, etc.).

INDIVIDUAL PREFERENCES:

${peopleBlocks}

RULES:
- Recommend destinations that satisfy the intersection of interests; where the group is split, choose options that cover the majority and explain trade-offs in whyGreat.
- Respect the destination scope of the strictest traveler (if anyone says India only, stay in India).
- Food preference: if anyone is vegetarian, mention veg-friendly food explicitly.
- Budgets must be realistic for ${input.travelerCount} traveler(s) and include the emergency buffer.
- 3-4 DISTINCT destinations with varied character (e.g. one epic-value, one offbeat, one scenery-focused) suited to ${who.toLowerCase()} travel.`;
}

export async function generateRecommendations(
  input: GenerationInput,
): Promise<TripRecommendations> {
  const apiKey = process.env.OPENAI_API_KEY;
  if (!apiKey) {
    throw new Error("OPENAI_API_KEY is not set");
  }
  const preferred = process.env.OPENAI_MODEL || "gpt-6.1-sol";
  const fallbackModels = ["gpt-6.1-sol", "gpt-5.1", "gpt-4.1-mini"];

  const models = [
    preferred,
    ...fallbackModels.filter((m) => m !== preferred),
  ];

  let lastError: Error | null = null;
  for (const model of models) {
    try {
      const { default: OpenAI } = await import("openai");
      const client = new OpenAI({ apiKey });
      const res = await client.responses.create({
        model,
        input: buildPrompt(input),
        text: {
          format: {
            type: "json_schema",
            name: "trip_recommendations",
            strict: true,
            schema: RECOMMENDATION_SCHEMA,
          },
        },
      });
      const text = res.output_text;
      if (!text) throw new Error("Empty response from model");
      const parsed = JSON.parse(text) as TripRecommendations;
      if (!Array.isArray(parsed.recommendations) || parsed.recommendations.length === 0) {
        throw new Error("Model returned no recommendations");
      }
      return parsed;
    } catch (err) {
      lastError = err instanceof Error ? err : new Error(String(err));
      // Try the next model if this one looks unavailable; otherwise rethrow real errors.
      const msg = lastError.message.toLowerCase();
      const retryable =
        msg.includes("model") ||
        msg.includes("404") ||
        msg.includes("unavailable") ||
        msg.includes("capacity");
      if (!retryable) throw lastError;
    }
  }
  throw lastError ?? new Error("Failed to generate recommendations");
}
