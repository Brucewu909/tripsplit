import { NextResponse } from "next/server";
import { getTripByCode, joinTrip } from "@/lib/store";

type Params = { params: Promise<{ code: string }> };

export async function GET(_request: Request, { params }: Params) {
  const { code } = await params;
  const trip = await getTripByCode(code);

  if (!trip) {
    return NextResponse.json({ error: "Trip not found." }, { status: 404 });
  }

  return NextResponse.json({ trip });
}

export async function POST(request: Request, { params }: Params) {
  const { code } = await params;
  const body = (await request.json()) as { name?: string };
  const name = body.name?.trim();

  if (!name) {
    return NextResponse.json(
      { error: "Your name is required to join." },
      { status: 400 },
    );
  }

  const result = await joinTrip(code, name);
  if (!result) {
    return NextResponse.json({ error: "Trip not found." }, { status: 404 });
  }

  return NextResponse.json(result);
}
