import { Suspense } from "react";
import SetupWizard from "@/components/SetupWizard";

export default async function PlannerPage({
  params,
}: {
  params: Promise<{ token: string }>;
}) {
  const { token } = await params;
  return (
    <Suspense fallback={<p className="p-10 text-center text-zinc-500">Loading…</p>}>
      <SetupWizard token={token} />
    </Suspense>
  );
}
