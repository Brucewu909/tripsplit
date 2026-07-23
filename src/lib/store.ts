import { randomBytes } from "crypto";
import { mkdir, readFile, writeFile } from "fs/promises";
import path from "path";
import type { Expense, Member, Trip } from "./types";

const DATA_DIR = path.join(process.cwd(), "data");
const DB_PATH = path.join(DATA_DIR, "trips.json");
const RECEIPTS_DIR = path.join(process.cwd(), "public", "uploads");

type Database = {
  trips: Trip[];
};

async function ensureDirs(): Promise<void> {
  await mkdir(DATA_DIR, { recursive: true });
  await mkdir(RECEIPTS_DIR, { recursive: true });
}

async function readDb(): Promise<Database> {
  await ensureDirs();
  try {
    const raw = await readFile(DB_PATH, "utf8");
    return JSON.parse(raw) as Database;
  } catch {
    return { trips: [] };
  }
}

async function writeDb(db: Database): Promise<void> {
  await ensureDirs();
  await writeFile(DB_PATH, JSON.stringify(db, null, 2), "utf8");
}

function makeCode(): string {
  const alphabet = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  const bytes = randomBytes(6);
  let code = "";
  for (let i = 0; i < 6; i += 1) {
    code += alphabet[bytes[i] % alphabet.length];
  }
  return code;
}

function makeId(prefix: string): string {
  return `${prefix}_${randomBytes(8).toString("hex")}`;
}

export async function createTrip(
  title: string,
  creatorName: string,
): Promise<{ trip: Trip; member: Member }> {
  const db = await readDb();
  let code = makeCode();
  while (db.trips.some((trip) => trip.code === code)) {
    code = makeCode();
  }

  const member: Member = {
    id: makeId("mem"),
    name: creatorName.trim(),
    joinedAt: new Date().toISOString(),
  };

  const trip: Trip = {
    id: makeId("trip"),
    code,
    title: title.trim(),
    createdAt: new Date().toISOString(),
    members: [member],
    expenses: [],
  };

  db.trips.push(trip);
  await writeDb(db);
  return { trip, member };
}

export async function getTripByCode(code: string): Promise<Trip | null> {
  const db = await readDb();
  return (
    db.trips.find(
      (trip) => trip.code.toUpperCase() === code.trim().toUpperCase(),
    ) ?? null
  );
}

export async function joinTrip(
  code: string,
  name: string,
): Promise<{ trip: Trip; member: Member } | null> {
  const db = await readDb();
  const trip = db.trips.find(
    (item) => item.code.toUpperCase() === code.trim().toUpperCase(),
  );
  if (!trip) return null;

  const trimmed = name.trim();
  const existing = trip.members.find(
    (member) => member.name.toLowerCase() === trimmed.toLowerCase(),
  );

  if (existing) {
    return { trip, member: existing };
  }

  const member: Member = {
    id: makeId("mem"),
    name: trimmed,
    joinedAt: new Date().toISOString(),
  };
  trip.members.push(member);
  await writeDb(db);
  return { trip, member };
}

export async function addExpense(input: {
  code: string;
  memberId: string;
  name: string;
  amount: number;
  receipt?: { buffer: Buffer; mimeType: string; originalName: string } | null;
}): Promise<{ trip: Trip; expense: Expense } | null> {
  const db = await readDb();
  const trip = db.trips.find(
    (item) => item.code.toUpperCase() === input.code.trim().toUpperCase(),
  );
  if (!trip) return null;

  const member = trip.members.find((item) => item.id === input.memberId);
  if (!member) return null;

  let receiptPath: string | null = null;
  if (input.receipt) {
    const extension = extensionFromMime(
      input.receipt.mimeType,
      input.receipt.originalName,
    );
    const fileName = `${makeId("rcpt")}${extension}`;
    await ensureDirs();
    await writeFile(path.join(RECEIPTS_DIR, fileName), input.receipt.buffer);
    receiptPath = `/uploads/${fileName}`;
  }

  const expense: Expense = {
    id: makeId("exp"),
    memberId: member.id,
    name: input.name.trim(),
    amount: Math.round(input.amount * 100) / 100,
    receiptPath,
    createdAt: new Date().toISOString(),
  };

  trip.expenses.push(expense);
  await writeDb(db);
  return { trip, expense };
}

function extensionFromMime(mimeType: string, originalName: string): string {
  if (mimeType === "image/png") return ".png";
  if (mimeType === "image/webp") return ".webp";
  if (mimeType === "image/gif") return ".gif";
  if (mimeType === "image/jpeg" || mimeType === "image/jpg") return ".jpg";
  const fromName = path.extname(originalName);
  return fromName || ".jpg";
}
