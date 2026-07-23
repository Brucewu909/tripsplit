import Link from "next/link";
import { TripDashboard } from "@/components/TripDashboard";
import { getTripByCode } from "@/lib/store";

type PageProps = {
  params: Promise<{ code: string }>;
};

export default async function TripPage({ params }: PageProps) {
  const { code } = await params;
  const trip = await getTripByCode(code);

  if (!trip) {
    return (
      <main className="mx-auto flex min-h-screen w-full max-w-xl flex-col justify-center px-6 py-16 text-center">
        <p className="brand-mark text-sm font-semibold text-lagoon">TripSplit</p>
        <h1 className="brand-mark mt-3 text-4xl font-semibold">
          Trip not found
        </h1>
        <p className="mt-3 text-ink-soft">
          Double-check the code, or start a new trip from the home page.
        </p>
        <Link href="/" className="btn btn-primary mx-auto mt-8">
          Back home
        </Link>
      </main>
    );
  }

  return <TripDashboard initialTrip={trip} />;
}
