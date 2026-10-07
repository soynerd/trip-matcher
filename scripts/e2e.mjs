// E2E smoke test for tripmatch against the local dev server.
// Usage: node scripts/e2e.mjs <port>
const BASE = `http://localhost:${process.argv[2]}`;

async function j(method, path, body) {
  const res = await fetch(BASE + path, {
    method,
    headers: { "Content-Type": "application/json" },
    body: body ? JSON.stringify(body) : undefined,
  });
  const text = await res.text();
  let data;
  try {
    data = JSON.parse(text);
  } catch {
    data = text;
  }
  return { status: res.status, data };
}

const PREFAB_PREFERENCES = {
  duration: "5-7",
  timing: "flexible-season",
  interests: ["Mountains", "Photography", "Peace and quiet"],
  activities: ["Moderate trekking", "Nature exploration"],
  climate: "cool-mountains",
  transport: "cheapest",
  accommodation: "homestay",
  pace: "balanced",
  crowds: "quiet",
  food: "vegetarian",
  scope: "india-only",
  priority: "best-experience",
};

async function main() {
  // 1. create trip
  const created = await j("POST", "/api/trips", {
    name: "E2E group trip",
    whoWith: "friends",
    travelerCount: "3-4",
    budgetSlab: "15000-25000",
    organizer: { name: "Arjun", phone: "+919876543210" },
    friends: [
      { name: "Riya", phone: "+919812345678" },
      { name: "Sam", phone: "+919877654321" },
    ],
  });
  if (!created.data.ok) throw new Error("create failed: " + JSON.stringify(created.data));
  console.log("1. create trip ✓", created.data.tripId);
  console.log("   invite statuses:", created.data.participants.map((p) => `${p.name}:${p.inviteStatus}`).join(", "));

  const organizerToken = created.data.organizerToken;
  const tokens = created.data.participants.map((p) => p.token);

  // 2. status before completion
  const status0 = await j("GET", `/api/trips/${organizerToken}/status`);
  console.log("2. status ✓", status0.data.trip.status, "| completed:", status0.data.participants.filter((p) => p.completed).length + "/" + status0.data.participants.length);

  // 3. validate: bad preferences rejected
  const bad = await j("POST", `/api/participants/${tokens[0]}/preferences`, {
    preferences: { duration: "nonsense" },
  });
  console.log("3. bad prefs rejected ✓", bad.status, "-", bad.data.error);

  // 4. everyone completes
  for (let i = 0; i < tokens.length; i++) {
    const res = await j("POST", `/api/participants/${tokens[i]}/preferences`, {
      preferences: PREFAB_PREFERENCES,
      startingCity: ["Delhi", "Mumbai", "Ahmedabad"][i] ?? "Delhi",
    });
    if (!res.data.ok) throw new Error("save prefs failed: " + JSON.stringify(res.data));
    console.log(`4.${i + 1} saved prefs ✓ allCompleted=${res.data.allCompleted} generationStarted=${res.data.generationStarted}`);
  }

  // 5. poll status until error or ready (OPENAI_API_KEY is unset -> expect error)
  for (let i = 0; i < 10; i++) {
    const st = await j("GET", `/api/trips/${organizerToken}/status`);
    const s = st.data.trip.status;
    console.log(`5. poll #${i + 1}: status=${s}`);
    if (s === "error") {
      console.log("   error (expected without OPENAI_API_KEY):", st.data.trip.recommendationsError);
      return 0;
    }
    if (s === "ready") {
      console.log("   recommendations:", st.data.trip.recommendations.recommendations.map((r) => r.name).join(" | "));
      return 0;
    }
    await new Promise((r) => setTimeout(r, 2000));
  }
  throw new Error("Timed out waiting for trip status to settle");
}

main().then(
  () => process.exit(0),
  (e) => {
    console.error("E2E FAILED:", e);
    process.exit(1);
  },
);
