import { NextResponse } from "next/server";
import { addExpense } from "@/lib/store";

type Params = { params: Promise<{ code: string }> };

const MAX_RECEIPT_BYTES = 5 * 1024 * 1024;
const ALLOWED_TYPES = new Set([
  "image/jpeg",
  "image/jpg",
  "image/png",
  "image/webp",
  "image/gif",
]);

export async function POST(request: Request, { params }: Params) {
  const { code } = await params;
  const formData = await request.formData();

  const memberId = String(formData.get("memberId") ?? "").trim();
  const name = String(formData.get("name") ?? "").trim();
  const amountRaw = String(formData.get("amount") ?? "").trim();
  const amount = Number(amountRaw);
  const receiptFile = formData.get("receipt");

  if (!memberId || !name || !Number.isFinite(amount) || amount <= 0) {
    return NextResponse.json(
      { error: "Name and a positive dollar amount are required." },
      { status: 400 },
    );
  }

  let receipt:
    | { buffer: Buffer; mimeType: string; originalName: string }
    | null = null;

  if (receiptFile instanceof File && receiptFile.size > 0) {
    if (!ALLOWED_TYPES.has(receiptFile.type)) {
      return NextResponse.json(
        { error: "Receipt must be an image (JPG, PNG, WEBP, or GIF)." },
        { status: 400 },
      );
    }
    if (receiptFile.size > MAX_RECEIPT_BYTES) {
      return NextResponse.json(
        { error: "Receipt must be 5MB or smaller." },
        { status: 400 },
      );
    }

    const buffer = Buffer.from(await receiptFile.arrayBuffer());
    receipt = {
      buffer,
      mimeType: receiptFile.type,
      originalName: receiptFile.name,
    };
  }

  const result = await addExpense({
    code,
    memberId,
    name,
    amount,
    receipt,
  });

  if (!result) {
    return NextResponse.json(
      { error: "Trip or member not found." },
      { status: 404 },
    );
  }

  return NextResponse.json(result, { status: 201 });
}
