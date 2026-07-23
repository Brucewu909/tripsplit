import { NextResponse } from "next/server";
import { calculateSettlement, personalTransfers } from "@/lib/settle";
import { getTripByCode } from "@/lib/store";

type Params = { params: Promise<{ code: string }> };

export async function GET(request: Request, { params }: Params) {
  const { code } = await params;
  const trip = await getTripByCode(code);

  if (!trip) {
    return NextResponse.json({ error: "Trip not found." }, { status: 404 });
  }

  if (trip.members.length === 0) {
    return NextResponse.json(
      { error: "Add travelers before calculating." },
      { status: 400 },
    );
  }

  const settlement = calculateSettlement(trip.members, trip.expenses);
  const { searchParams } = new URL(request.url);
  const memberId = searchParams.get("memberId");

  if (!memberId) {
    return NextResponse.json({ settlement });
  }

  const balance = settlement.balances.find(
    (item) => item.memberId === memberId,
  );
  if (!balance) {
    return NextResponse.json(
      { error: "Member not found on this trip." },
      { status: 404 },
    );
  }

  const { youOwe, owedToYou } = personalTransfers(settlement, memberId);

  return NextResponse.json({
    settlement,
    personal: {
      balance,
      youOwe,
      owedToYou,
    },
  });
}
