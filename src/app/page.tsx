import {
  OpenTripModalButton,
  TripModalProvider,
} from "@/components/TripModalTrigger";

const FEATURES = [
  {
    icon: "👥",
    title: "Everyone plans together",
    text: "Share one link on WhatsApp. Each friend fills a quick preference wizard — dates, vibes, budget style, comfort level.",
  },
  {
    icon: "🧠",
    title: "AI finds the sweet spot",
    text: "When the group is done, recommendations blend everyone's inputs and your shared budget to find destinations you'll all love.",
  },
  {
    icon: "🗺️",
    title: "Full plans, not just names",
    text: "Each option comes with a day-by-day itinerary, stays, transport notes, food ideas and a clear budget breakdown.",
  },
];

export default function Home() {
  return (
    <TripModalProvider>
      <div className="flex min-h-screen flex-col bg-zinc-50 dark:bg-zinc-950">
        <header className="border-b border-zinc-200 dark:border-zinc-800">
          <div className="mx-auto flex max-w-5xl items-center justify-between px-5 py-4">
            <span className="text-lg font-black tracking-tight text-zinc-900 dark:text-zinc-50">
              trip<span className="text-emerald-500">match</span>
            </span>
            <OpenTripModalButton className="rounded-full bg-zinc-900 px-4 py-2 text-sm font-semibold text-white hover:bg-zinc-700 dark:bg-zinc-100 dark:text-zinc-900">
              Start planning
            </OpenTripModalButton>
          </div>
        </header>

        <main className="mx-auto w-full max-w-5xl flex-1 px-5 pb-16">
          <section className="pt-20 pb-14 text-center">
            <h1 className="mx-auto max-w-3xl text-4xl font-extrabold leading-tight tracking-tight text-zinc-900 sm:text-5xl dark:text-zinc-50">
              Stop the endless <span className="text-emerald-500 text-pretty">&ldquo;where should we go?&rdquo;</span> debate
            </h1>
            <p className="mx-auto mt-5 max-w-2xl text-lg text-zinc-600 dark:text-zinc-400">
              Collect everyone&apos;s travel style in one WhatsApp link, and get 3–4
              best-match destinations — with full itineraries and group budget
              breakdowns — for your friends&apos; trip.
            </p>
            <OpenTripModalButton className="mt-8 rounded-2xl bg-emerald-600 px-8 py-4 text-base font-bold text-white shadow-lg shadow-emerald-600/20 transition-colors hover:bg-emerald-700">
              Plan a trip →
            </OpenTripModalButton>
          </section>

          <section className="grid gap-4 sm:grid-cols-3">
            {FEATURES.map((f) => (
              <div
                key={f.title}
                className="rounded-2xl border border-zinc-200 bg-white p-5 dark:border-zinc-800 dark:bg-zinc-900"
              >
                <div className="text-2xl">{f.icon}</div>
                <h3 className="mt-3 font-bold text-zinc-900 dark:text-zinc-100">{f.title}</h3>
                <p className="mt-1 text-sm leading-6 text-zinc-600 dark:text-zinc-400">{f.text}</p>
              </div>
            ))}
          </section>

          <section className="mt-16 rounded-3xl border border-emerald-200 bg-gradient-to-br from-emerald-50 to-teal-50 p-8 text-center dark:border-emerald-900 dark:from-emerald-950/40 dark:to-teal-950/40">
            <h2 className="text-2xl font-bold text-zinc-900 dark:text-zinc-50">How it works</h2>
            <ol className="mx-auto mt-6 grid max-w-3xl gap-4 text-left sm:grid-cols-3">
              {[
                "Enter your friends' WhatsApp numbers — each gets a personal planner link.",
                "Everyone answers a 4-step preferences wizard (takes ~2 minutes).",
                "The moment all are done, AI-curated destination options land with details.",
              ].map((step, i) => (
                <li key={i} className="rounded-xl bg-white/70 p-4 text-sm font-medium text-zinc-700 dark:bg-zinc-900/70 dark:text-zinc-300">
                  <span className="mb-2 flex h-7 w-7 items-center justify-center rounded-full bg-emerald-600 text-xs font-bold text-white">
                    {i + 1}
                  </span>
                  {step}
                </li>
              ))}
            </ol>
          </section>
        </main>

        <footer className="border-t border-zinc-200 py-6 text-center text-xs text-zinc-400 dark:border-zinc-800">
          tripmatch — better group trips, fewer arguments.
        </footer>
      </div>
    </TripModalProvider>
  );
}
