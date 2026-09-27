// Shared option lists — single source of truth for the wizard UI and the
// prompt sent to the LLM. Values are the ids saved in the database/UI.

export type OptionItem = { readonly value: string; readonly label: string };

export const WHO_WITH_OPTIONS = [
  { value: "solo", label: "Solo" },
  { value: "friends", label: "Friends" },
  { value: "partner", label: "Partner" },
  { value: "family", label: "Family" },
  { value: "mixed", label: "Mixed group" },
] as const;

export const BUDGET_OPTIONS = [
  { value: "under-5000", label: "Under ₹5,000" },
  { value: "5000-10000", label: "₹5,000–₹10,000" },
  { value: "10000-15000", label: "₹10,000–₹15,000" },
  { value: "15000-25000", label: "₹15,000–₹25,000" },
  { value: "25000-40000", label: "₹25,000–₹40,000" },
  { value: "40000-75000", label: "₹40,000–₹75,000" },
  { value: "above-75000", label: "Above ₹75,000" },
] as const;

export const TRAVELER_COUNT_OPTIONS = [
  { value: "1", label: "Just me (solo)" },
  { value: "2", label: "2 travelers" },
  { value: "3-4", label: "3–4 travelers" },
  { value: "5-6", label: "5–6 travelers" },
  { value: "7-10", label: "7–10 travelers" },
  { value: "10+", label: "More than 10" },
] as const;

export const DURATION_OPTIONS = [
  { value: "2-3", label: "2–3 days" },
  { value: "4", label: "4 days" },
  { value: "5-7", label: "5–7 days" },
  { value: "8-10", label: "8–10 days" },
  { value: "11-14", label: "11–14 days" },
  { value: "15+", label: "15+ days" },
] as const;

export const TIMING_OPTIONS = [
  { value: "specific-dates", label: "I have specific dates" },
  { value: "flexible-season", label: "Flexible — recommend the best season" },
  { value: "next-2-weeks", label: "Within the next 2 weeks" },
  { value: "next-month", label: "Next month" },
  { value: "2-3-months", label: "Within 2–3 months" },
] as const;

export const INTEREST_OPTIONS = [
  "Mountains",
  "Forests",
  "Waterfalls",
  "Rivers and lakes",
  "Beaches",
  "Deserts",
  "Wildlife and national parks",
  "Historical places",
  "Temples and spirituality",
  "Adventure sports",
  "Camping and stargazing",
  "Photography",
  "Peace and quiet",
  "Nightlife and parties",
  "Local culture and food",
  "City exploration",
] as const;

export const ACTIVITY_OPTIONS = [
  "Easy walks",
  "Moderate trekking",
  "Difficult trekking",
  "Camping",
  "Water sports",
  "Biking or road trips",
  "Photography and sunrise viewpoints",
  "Nature exploration",
  "Adventure sports",
  "Cafes and sightseeing",
  "Relaxation",
] as const;

export const CLIMATE_OPTIONS = [
  { value: "cool-mountains", label: "Cool weather / mountains" },
  { value: "cold-snow", label: "Cold weather / snow" },
  { value: "pleasant-mild", label: "Pleasant and mild" },
  { value: "warm-sunny", label: "Warm and sunny" },
  { value: "no-preference", label: "No preference" },
] as const;

export const TRANSPORT_OPTIONS = [
  { value: "train", label: "Train + local transport" },
  { value: "bus", label: "Bus" },
  { value: "flight", label: "Flight" },
  { value: "own-vehicle", label: "Own vehicle / rented bike" },
  { value: "cheapest", label: "Cheapest practical option" },
  { value: "comfort", label: "Comfort over cost" },
] as const;

export const ACCOMMODATION_OPTIONS = [
  { value: "budget-hostel", label: "Budget hotel / hostel" },
  { value: "homestay", label: "Homestay / guesthouse" },
  { value: "camping", label: "Camping / tents" },
  { value: "mid-range", label: "Mid-range hotel" },
  { value: "premium", label: "Premium hotel / resort" },
  { value: "mix", label: "Mix of accommodation types" },
] as const;

export const PACE_OPTIONS = [
  { value: "relaxed", label: "Relaxed — fewer places, more time at each" },
  { value: "balanced", label: "Balanced — sightseeing and relaxation" },
  { value: "packed", label: "Packed — see as much as possible" },
] as const;

export const CROWD_OPTIONS = [
  { value: "quiet", label: "Quiet, less touristy places" },
  { value: "mix-crowds", label: "Mix of famous and hidden places" },
  { value: "popular", label: "Popular tourist destinations are fine" },
] as const;

export const FOOD_OPTIONS = [
  { value: "vegetarian", label: "Vegetarian" },
  { value: "veg-vegan", label: "Vegetarian / vegan" },
  { value: "non-vegetarian", label: "Non-vegetarian" },
  { value: "no-preference", label: "No preference" },
] as const;

export const SCOPE_OPTIONS = [
  { value: "india-only", label: "India only" },
  { value: "india-plus-nearby", label: "India + nearby countries, if affordable" },
  { value: "anywhere", label: "Anywhere, including international destinations" },
] as const;

export const PRIORITY_OPTIONS = [
  { value: "best-experience", label: "Best overall experience within budget" },
  { value: "lowest-cost", label: "Lowest possible cost" },
  { value: "unique", label: "Unique and less-known destinations" },
  { value: "adventure", label: "Adventure and memorable experiences" },
  { value: "scenery", label: "Scenery and photography" },
  { value: "comfort", label: "Comfort and convenience" },
] as const;

export function hasOptionValue(options: readonly OptionItem[], value: unknown): boolean {
  return typeof value === "string" && options.some((o) => o.value === value);
}

export function labelOf(options: readonly OptionItem[], value: string): string {
  return options.find((o) => o.value === value)?.label ?? value;
}
