import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "tripmatch — plan the perfect group trip",
  description:
    "Collect everyone's travel preferences over one WhatsApp link and get AI-matched destinations with full itineraries and group budgets.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      className="h-full antialiased"
    >
      <body className="min-h-full flex flex-col" suppressHydrationWarning>
        {children}
      </body>
    </html>
  );
}
