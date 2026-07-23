export type TripSession = {
  memberId: string;
  memberName: string;
};

const keyFor = (code: string) => `tripsplit:${code.toUpperCase()}`;
const SESSION_EVENT = "tripsplit-session";

let cachedSnapshot: {
  key: string;
  value: TripSession | null;
} | null = null;

export function saveTripSession(code: string, session: TripSession): void {
  if (typeof window === "undefined") return;
  localStorage.setItem(keyFor(code), JSON.stringify(session));
  cachedSnapshot = null;
  window.dispatchEvent(new Event(SESSION_EVENT));
}

export function loadTripSession(code: string): TripSession | null {
  if (typeof window === "undefined") return null;
  const raw = localStorage.getItem(keyFor(code));
  if (!raw) return null;
  try {
    return JSON.parse(raw) as TripSession;
  } catch {
    return null;
  }
}

export function subscribeTripSession(onStoreChange: () => void): () => void {
  if (typeof window === "undefined") return () => {};
  const handle = () => {
    cachedSnapshot = null;
    onStoreChange();
  };
  window.addEventListener("storage", handle);
  window.addEventListener(SESSION_EVENT, handle);
  return () => {
    window.removeEventListener("storage", handle);
    window.removeEventListener(SESSION_EVENT, handle);
  };
}

export function getTripSessionSnapshot(
  code: string,
  memberIds: string[],
): TripSession | null {
  const existing = loadTripSession(code);
  const value =
    existing && memberIds.includes(existing.memberId) ? existing : null;
  const key = `${code.toUpperCase()}|${memberIds.join(",")}|${
    value ? `${value.memberId}:${value.memberName}` : "null"
  }`;

  if (cachedSnapshot?.key === key) {
    return cachedSnapshot.value;
  }

  cachedSnapshot = { key, value };
  return value;
}
