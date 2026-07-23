"use client";

import { FormEvent, useState } from "react";
import { useRouter } from "next/navigation";
import { saveTripSession } from "@/lib/session";

type Mode = "create" | "join";

export function HomeActions() {
  const router = useRouter();
  const [mode, setMode] = useState<Mode>("create");
  const [title, setTitle] = useState("");
  const [code, setCode] = useState("");
  const [name, setName] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);

  async function onSubmit(event: FormEvent) {
    event.preventDefault();
    setError(null);
    setPending(true);

    try {
      if (mode === "create") {
        const response = await fetch("/api/trips", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ title, name }),
        });
        const data = await response.json();
        if (!response.ok) {
          throw new Error(data.error || "Could not create trip.");
        }
        saveTripSession(data.trip.code, {
          memberId: data.member.id,
          memberName: data.member.name,
        });
        router.push(`/trip/${data.trip.code}`);
        return;
      }

      const response = await fetch(`/api/trips/${code.trim().toUpperCase()}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name }),
      });
      const data = await response.json();
      if (!response.ok) {
        throw new Error(data.error || "Could not join trip.");
      }
      saveTripSession(data.trip.code, {
        memberId: data.member.id,
        memberName: data.member.name,
      });
      router.push(`/trip/${data.trip.code}`);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong.");
      setPending(false);
    }
  }

  return (
    <div className="panel w-full max-w-md rounded-3xl p-6 shadow-[var(--shadow)] sm:p-8">
      <div className="mb-6 grid grid-cols-2 gap-2 rounded-full bg-white/55 p-1">
        <button
          type="button"
          className={`rounded-full px-4 py-2 text-sm font-semibold transition ${
            mode === "create"
              ? "bg-lagoon text-white"
              : "text-ink-soft hover:text-ink"
          }`}
          onClick={() => setMode("create")}
        >
          Create trip
        </button>
        <button
          type="button"
          className={`rounded-full px-4 py-2 text-sm font-semibold transition ${
            mode === "join"
              ? "bg-lagoon text-white"
              : "text-ink-soft hover:text-ink"
          }`}
          onClick={() => setMode("join")}
        >
          Join trip
        </button>
      </div>

      <form className="space-y-4" onSubmit={onSubmit}>
        {mode === "create" ? (
          <label className="block space-y-2">
            <span className="text-sm font-semibold text-ink-soft">
              Trip name
            </span>
            <input
              className="field"
              value={title}
              onChange={(event) => setTitle(event.target.value)}
              placeholder="Lake weekend"
              required
              maxLength={80}
            />
          </label>
        ) : (
          <label className="block space-y-2">
            <span className="text-sm font-semibold text-ink-soft">
              Trip code
            </span>
            <input
              className="field uppercase tracking-[0.18em]"
              value={code}
              onChange={(event) => setCode(event.target.value.toUpperCase())}
              placeholder="AB12CD"
              required
              maxLength={8}
            />
          </label>
        )}

        <label className="block space-y-2">
          <span className="text-sm font-semibold text-ink-soft">Your name</span>
          <input
            className="field"
            value={name}
            onChange={(event) => setName(event.target.value)}
            placeholder="Alex"
            required
            maxLength={40}
          />
        </label>

        {error ? (
          <p className="text-sm font-medium text-coral-rock" role="alert">
            {error}
          </p>
        ) : null}

        <button className="btn btn-primary w-full" disabled={pending}>
          {pending
            ? "Working…"
            : mode === "create"
              ? "Start trip"
              : "Join trip"}
        </button>
      </form>
    </div>
  );
}
