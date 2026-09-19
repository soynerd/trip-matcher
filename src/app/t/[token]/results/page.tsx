import { Suspense } from "react";
import ResultsView from "@/components/ResultsView";

export default function ResultsPage({
  params,
}: {
  params: Promise<{ token: string }>;
}) {
  return (
    <Suspense
      fallback={<p className="p-10 text-center text-zinc-500">Loading…</p>}
    >
      <ResultsContent params={params} />
    </Suspense>
  );
}

async function ResultsContent({
  params,
}: {
  params: Promise<{ token: string }>;
}) {
  const { token } = await params;

  return <ResultsView token={token} />;
}
