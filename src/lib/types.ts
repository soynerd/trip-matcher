import {
  ACCOMMODATION_OPTIONS,
  CLIMATE_OPTIONS,
  CROWD_OPTIONS,
  FOOD_OPTIONS,
  PACE_OPTIONS,
  PRIORITY_OPTIONS,
  SCOPE_OPTIONS,
  TIMING_OPTIONS,
  TRANSPORT_OPTIONS,
  INTEREST_OPTIONS,
  ACTIVITY_OPTIONS,
  DURATION_OPTIONS,
  hasOptionValue,
  type OptionItem,
} from "./constants";

export type Preferences = {
  duration: string;
  timing: string;
  specificDates?: string;
  interests: string[];
  activities: string[];
  climate: string;
  transport: string;
  accommodation: string;
  pace: string;
  crowds: string;
  food: string;
  scope: string;
  priority: string;
};

export type CreateTripInput = {
  name?: string;
  whoWith: string;
  travelerCount: string; // e.g. "3-4"
  budgetSlab: string;
  organizer: {
    name: string;
    phone: string;
  };
  friends: {
    name: string;
    phone: string;
  }[];
};

export type RecommendationBudget = {
  perPerson: string;
  group: string;
  breakdown: string;
};

export type RecommendationItineraryDay = {
  day: string;
  title: string;
  description: string;
};

export type Recommendation = {
  name: string;
  region: string;
  whyGreat: string;
  bestTime: string;
  crowdLevel: string;
  transportNotes: string;
  staySuggestions: string[];
  foodNotes: string;
  itinerary: RecommendationItineraryDay[];
  budget: RecommendationBudget;
  uniqueExperiences: string[];
  tips: string[];
};

export type TripRecommendations = {
  summary: string;
  recommendations: Recommendation[];
};

const SINGLE_SELECT_FIELDS: readonly [keyof Preferences, readonly OptionItem[]][] = [
  ["duration", DURATION_OPTIONS],
  ["timing", TIMING_OPTIONS],
  ["climate", CLIMATE_OPTIONS],
  ["transport", TRANSPORT_OPTIONS],
  ["accommodation", ACCOMMODATION_OPTIONS],
  ["pace", PACE_OPTIONS],
  ["crowds", CROWD_OPTIONS],
  ["food", FOOD_OPTIONS],
  ["scope", SCOPE_OPTIONS],
  ["priority", PRIORITY_OPTIONS],
];

const isStringArraySubset = (value: unknown, allowed: readonly string[]): boolean =>
  Array.isArray(value) && value.every((v) => typeof v === "string" && allowed.includes(v));

export const isValidPreferences = (p: unknown): p is Preferences => {
  if (typeof p !== "object" || p === null) return false;
  const prefs = p as Record<string, unknown>;
  return (
    isStringArraySubset(prefs.interests, INTEREST_OPTIONS) &&
    isStringArraySubset(prefs.activities, ACTIVITY_OPTIONS) &&
    SINGLE_SELECT_FIELDS.every(([key, options]) => hasOptionValue(options, prefs[key]))
  );
};
