import { NextResponse } from "next/server";
import { createTrip } from "@/lib/store";

export async function POST(request: Request) {
  const body = (await request.json()) as {
    title?: string;
    name?: string;
  };

  const title = body.title?.trim();
  const name = body.name?.trim();

  if (!title || !name) {
    return NextResponse.json(
      { error: "Trip name and your name are required." },
      { status: 400 },
    );
  }

  const { trip, member } = await createTrip(title, name);
  return NextResponse.json({ trip, member }, { status: 201 });
}
