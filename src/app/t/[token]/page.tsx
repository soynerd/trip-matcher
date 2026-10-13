import { Suspense } from "react";
import SetupWizard from "@/components/SetupWizard";

type Props = {
  params: Promise<{ token: string }>;
};

export default function PlannerPage({ params }: Props) {
  return (
    <Suspense
      fallback={<p className="p-10 text-center text-zinc-500">Loading…</p>}
    >
      <PlannerContent params={params} />
    </Suspense>
  );
}

async function PlannerContent({ params }: Props) {
  const { token } = await params;

  return <SetupWizard token={token} />;
}
