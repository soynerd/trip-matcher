"use client";

import { createContext, useContext, useState, type ReactNode } from "react";
import dynamic from "next/dynamic";

const CreateTripModal = dynamic(() => import("./CreateTripModal"), {
  ssr: false,
  loading: () => (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-sm">
      <div className="rounded-2xl bg-white px-6 py-5 text-sm font-medium text-zinc-600 shadow-xl dark:bg-zinc-900 dark:text-zinc-300">
        Loading trip planner…
      </div>
    </div>
  ),
});

const TripModalContext = createContext<(() => void) | null>(null);

export function TripModalProvider({ children }: { children: ReactNode }) {
  const [modalOpen, setModalOpen] = useState(false);

  return (
    <TripModalContext.Provider value={() => setModalOpen(true)}>
      {children}
      {modalOpen && <CreateTripModal onClose={() => setModalOpen(false)} />}
    </TripModalContext.Provider>
  );
}

export function OpenTripModalButton({
  className,
  children,
}: {
  className: string;
  children: ReactNode;
}) {
  const openModal = useContext(TripModalContext);
  return (
    <button type="button" onClick={() => openModal?.()} className={className}>
      {children}
    </button>
  );
}
