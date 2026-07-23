"use client";

import Image from "next/image";
import Link from "next/link";
import { FormEvent, useMemo, useState, useSyncExternalStore } from "react";
import { formatMoney } from "@/lib/format";
import {
  getTripSessionSnapshot,
  saveTripSession,
  subscribeTripSession,
  TripSession,
} from "@/lib/session";
import type { Balance, Settlement, Transfer, Trip } from "@/lib/types";

type PersonalResult = {
  balance: Balance;
  youOwe: Transfer[];
  owedToYou: Transfer[];
};

type SettleResponse = {
  settlement: Settlement;
  personal?: PersonalResult;
};

export function TripDashboard({
  initialTrip,
}: {
  initialTrip: Trip;
}) {
  const [trip, setTrip] = useState(initialTrip);
  const [joinName, setJoinName] = useState("");
  const [expenseName, setExpenseName] = useState("");
  const [amount, setAmount] = useState("");
  const [receipt, setReceipt] = useState<File | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [pendingExpense, setPendingExpense] = useState(false);
  const [pendingJoin, setPendingJoin] = useState(false);
  const [pendingSettle, setPendingSettle] = useState(false);
  const [settleData, setSettleData] = useState<SettleResponse | null>(null);
  const [copied, setCopied] = useState(false);

  const memberIds = useMemo(
    () => trip.members.map((member) => member.id),
    [trip.members],
  );
  const session = useSyncExternalStore(
    subscribeTripSession,
    () => getTripSessionSnapshot(trip.code, memberIds),
    () => null as TripSession | null,
  );

  const totalSpent = useMemo(
    () => trip.expenses.reduce((sum, expense) => sum + expense.amount, 0),
    [trip.expenses],
  );

  const yourPaid = useMemo(() => {
    if (!session) return 0;
    return trip.expenses
      .filter((expense) => expense.memberId === session.memberId)
      .reduce((sum, expense) => sum + expense.amount, 0);
  }, [session, trip.expenses]);

  async function refreshTrip() {
    const response = await fetch(`/api/trips/${trip.code}`);
    const data = await response.json();
    if (response.ok) setTrip(data.trip);
  }

  async function onJoin(event: FormEvent) {
    event.preventDefault();
    setError(null);
    setPendingJoin(true);
    try {
      const response = await fetch(`/api/trips/${trip.code}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name: joinName }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Could not join.");
      saveTripSession(data.trip.code, {
        memberId: data.member.id,
        memberName: data.member.name,
      });
      setTrip(data.trip);
      setJoinName("");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not join.");
    } finally {
      setPendingJoin(false);
    }
  }

  async function onAddExpense(event: FormEvent) {
    event.preventDefault();
    if (!session) return;
    setError(null);
    setPendingExpense(true);

    try {
      const formData = new FormData();
      formData.set("memberId", session.memberId);
      formData.set("name", expenseName);
      formData.set("amount", amount);
      if (receipt) formData.set("receipt", receipt);

      const response = await fetch(`/api/trips/${trip.code}/expenses`, {
        method: "POST",
        body: formData,
      });
      const data = await response.json();
      if (!response.ok) {
        throw new Error(data.error || "Could not add expense.");
      }

      setTrip(data.trip);
      setExpenseName("");
      setAmount("");
      setReceipt(null);
      setSettleData(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not add expense.");
    } finally {
      setPendingExpense(false);
    }
  }

  async function onCalculate() {
    if (!session) return;
    setError(null);
    setPendingSettle(true);
    try {
      await refreshTrip();
      const response = await fetch(
        `/api/trips/${trip.code}/settle?memberId=${encodeURIComponent(session.memberId)}`,
      );
      const data = await response.json();
      if (!response.ok) {
        throw new Error(data.error || "Could not calculate.");
      }
      setSettleData(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not calculate.");
    } finally {
      setPendingSettle(false);
    }
  }

  async function copyCode() {
    await navigator.clipboard.writeText(trip.code);
    setCopied(true);
    window.setTimeout(() => setCopied(false), 1500);
  }

  return (
    <main className="mx-auto w-full max-w-6xl px-5 py-6 sm:px-8 sm:py-10">
      <header className="animate-rise mb-8 flex flex-wrap items-end justify-between gap-4">
        <div>
          <Link
            href="/"
            className="brand-mark text-sm font-semibold text-lagoon hover:text-lagoon-deep"
          >
            TripSplit
          </Link>
          <h1 className="brand-mark mt-2 text-4xl font-semibold tracking-tight text-ink sm:text-5xl">
            {trip.title}
          </h1>
          <p className="mt-2 text-ink-soft">
            {session
              ? `Signed in as ${session.memberName}`
              : "Join this trip to add expenses and settle up."}
          </p>
        </div>

        <button
          type="button"
          onClick={copyCode}
          className="btn btn-ghost rounded-2xl px-4 py-3"
        >
          <span className="text-xs uppercase tracking-[0.2em] text-ink-soft">
            Code
          </span>
          <span className="brand-mark text-xl font-semibold tracking-[0.18em]">
            {trip.code}
          </span>
          <span className="text-sm text-lagoon">
            {copied ? "Copied" : "Copy"}
          </span>
        </button>
      </header>

      {!session ? (
        <section className="panel animate-rise-delay mb-8 max-w-lg rounded-3xl p-6">
          <h2 className="brand-mark text-2xl font-semibold">Join this trip</h2>
          <p className="mt-1 text-sm text-ink-soft">
            Enter the name you want others to see on expenses and settlements.
          </p>
          <form className="mt-5 space-y-4" onSubmit={onJoin}>
            <input
              className="field"
              value={joinName}
              onChange={(event) => setJoinName(event.target.value)}
              placeholder="Your name"
              required
              maxLength={40}
            />
            <button className="btn btn-primary" disabled={pendingJoin}>
              {pendingJoin ? "Joining…" : "Join trip"}
            </button>
          </form>
        </section>
      ) : null}

      <div className="grid gap-6 lg:grid-cols-[1.05fr_0.95fr]">
        <section className="panel animate-rise-delay rounded-3xl p-6 sm:p-7">
          <div className="flex items-start justify-between gap-4">
            <div>
              <h2 className="brand-mark text-2xl font-semibold">Expenses</h2>
              <p className="mt-1 text-sm text-ink-soft">
                Name, amount, optional receipt.
              </p>
            </div>
            <p className="text-right">
              <span className="block text-xs uppercase tracking-[0.16em] text-ink-soft">
                Trip total
              </span>
              <span className="brand-mark text-2xl font-semibold">
                {formatMoney(totalSpent)}
              </span>
            </p>
          </div>

          {session ? (
            <form className="mt-6 space-y-4" onSubmit={onAddExpense}>
              <div className="grid gap-4 sm:grid-cols-2">
                <label className="block space-y-2 sm:col-span-1">
                  <span className="text-sm font-semibold text-ink-soft">
                    Name
                  </span>
                  <input
                    className="field"
                    value={expenseName}
                    onChange={(event) => setExpenseName(event.target.value)}
                    placeholder="Groceries"
                    required
                    maxLength={80}
                  />
                </label>
                <label className="block space-y-2">
                  <span className="text-sm font-semibold text-ink-soft">
                    Dollar amount
                  </span>
                  <input
                    className="field"
                    value={amount}
                    onChange={(event) => setAmount(event.target.value)}
                    placeholder="42.50"
                    inputMode="decimal"
                    required
                  />
                </label>
              </div>

              <label className="block space-y-2">
                <span className="text-sm font-semibold text-ink-soft">
                  Receipt picture{" "}
                  <span className="font-normal">(optional)</span>
                </span>
                <input
                  className="field file:mr-3 file:rounded-full file:border-0 file:bg-mist file:px-3 file:py-1.5 file:text-sm file:font-semibold"
                  type="file"
                  accept="image/*"
                  onChange={(event) =>
                    setReceipt(event.target.files?.[0] ?? null)
                  }
                />
              </label>

              <button className="btn btn-primary" disabled={pendingExpense}>
                {pendingExpense ? "Saving…" : "Submit expense"}
              </button>
            </form>
          ) : null}

          <ul className="mt-8 space-y-3">
            {trip.expenses.length === 0 ? (
              <li className="rounded-2xl border border-dashed border-[var(--line)] px-4 py-8 text-center text-ink-soft">
                No expenses yet. Add the first one when someone pays.
              </li>
            ) : (
              [...trip.expenses].reverse().map((expense) => {
                const payer =
                  trip.members.find((member) => member.id === expense.memberId)
                    ?.name ?? "Unknown";
                return (
                  <li
                    key={expense.id}
                    className="flex items-center justify-between gap-4 rounded-2xl bg-white/55 px-4 py-3"
                  >
                    <div className="min-w-0">
                      <p className="truncate font-semibold">{expense.name}</p>
                      <p className="text-sm text-ink-soft">Paid by {payer}</p>
                    </div>
                    <div className="flex items-center gap-3">
                      {expense.receiptPath ? (
                        <a
                          href={expense.receiptPath}
                          target="_blank"
                          rel="noreferrer"
                          className="relative h-12 w-12 overflow-hidden rounded-xl border border-[var(--line)]"
                        >
                          <Image
                            src={expense.receiptPath}
                            alt={`Receipt for ${expense.name}`}
                            fill
                            className="object-cover"
                            sizes="48px"
                            unoptimized
                          />
                        </a>
                      ) : null}
                      <p className="brand-mark text-lg font-semibold">
                        {formatMoney(expense.amount)}
                      </p>
                    </div>
                  </li>
                );
              })
            )}
          </ul>
        </section>

        <aside className="space-y-6">
          <section className="panel animate-rise-delay-2 rounded-3xl p-6 sm:p-7">
            <h2 className="brand-mark text-2xl font-semibold">Travelers</h2>
            <ul className="mt-4 space-y-2">
              {trip.members.map((member, index) => (
                <li
                  key={member.id}
                  className="flex items-center justify-between rounded-2xl bg-white/55 px-4 py-3"
                >
                  <span className="font-semibold">{member.name}</span>
                  <span className="text-xs uppercase tracking-[0.16em] text-ink-soft">
                    {index === 0 ? "Host" : `Joined #${index + 1}`}
                  </span>
                </li>
              ))}
            </ul>
          </section>

          <section className="panel animate-rise-delay-2 rounded-3xl p-6 sm:p-7">
            <h2 className="brand-mark text-2xl font-semibold">Settle up</h2>
            <p className="mt-1 text-sm text-ink-soft">
              When the trip is done, calculate balances with a FIFO match that
              keeps transfers few.
            </p>

            {session ? (
              <div className="mt-5 rounded-2xl bg-white/55 px-4 py-4">
                <p className="text-sm text-ink-soft">You submitted</p>
                <p className="brand-mark text-3xl font-semibold">
                  {formatMoney(yourPaid)}
                </p>
              </div>
            ) : null}

            <button
              type="button"
              className="btn btn-accent mt-5 w-full"
              onClick={onCalculate}
              disabled={!session || pendingSettle || trip.members.length === 0}
            >
              {pendingSettle ? "Calculating…" : "Calculate"}
            </button>

            {settleData?.personal ? (
              <SettlementPanel
                personal={settleData.personal}
                settlement={settleData.settlement}
              />
            ) : null}
          </section>
        </aside>
      </div>

      {error ? (
        <p className="mt-6 text-sm font-medium text-coral-rock" role="alert">
          {error}
        </p>
      ) : null}
    </main>
  );
}

function SettlementPanel({
  personal,
  settlement,
}: {
  personal: PersonalResult;
  settlement: Settlement;
}) {
  const net = personal.balance.net;
  const status =
    Math.abs(net) < 0.005
      ? "even"
      : net < 0
        ? "owe"
        : "receive";

  return (
    <div className="animate-settle mt-6 space-y-4">
      <div className="grid gap-3 sm:grid-cols-3">
        <Stat label="Trip total" value={formatMoney(settlement.total)} />
        <Stat label="Your share" value={formatMoney(personal.balance.share)} />
        <Stat
          label="You submitted"
          value={formatMoney(personal.balance.paid)}
        />
      </div>

      <div className="rounded-2xl border border-[var(--line)] bg-white/70 px-4 py-4">
        {status === "even" ? (
          <p className="font-semibold text-lagoon">
            You are even — no money to send or receive.
          </p>
        ) : null}

        {status === "owe" ? (
          <>
            <p className="font-semibold text-coral-rock">
              You owe {formatMoney(Math.abs(net))}
            </p>
            <ul className="mt-3 space-y-2">
              {personal.youOwe.map((transfer) => (
                <li
                  key={`${transfer.fromMemberId}-${transfer.toMemberId}-${transfer.amount}`}
                  className="rounded-xl bg-foam px-3 py-2 text-sm"
                >
                  Pay <strong>{transfer.toName}</strong>{" "}
                  {formatMoney(transfer.amount)}
                </li>
              ))}
            </ul>
          </>
        ) : null}

        {status === "receive" ? (
          <>
            <p className="font-semibold text-lagoon">
              You get back {formatMoney(net)}
            </p>
            <ul className="mt-3 space-y-2">
              {personal.owedToYou.map((transfer) => (
                <li
                  key={`${transfer.fromMemberId}-${transfer.toMemberId}-${transfer.amount}`}
                  className="rounded-xl bg-foam px-3 py-2 text-sm"
                >
                  Collect <strong>{formatMoney(transfer.amount)}</strong> from{" "}
                  <strong>{transfer.fromName}</strong>
                </li>
              ))}
            </ul>
          </>
        ) : null}
      </div>

      <details className="rounded-2xl bg-white/45 px-4 py-3 text-sm text-ink-soft">
        <summary className="cursor-pointer font-semibold text-ink">
          All transfers
        </summary>
        <ul className="mt-3 space-y-2">
          {settlement.transfers.length === 0 ? (
            <li>Everyone is settled.</li>
          ) : (
            settlement.transfers.map((transfer) => (
              <li
                key={`${transfer.fromMemberId}-${transfer.toMemberId}-${transfer.amount}`}
              >
                {transfer.fromName} → {transfer.toName}:{" "}
                {formatMoney(transfer.amount)}
              </li>
            ))
          )}
        </ul>
      </details>
    </div>
  );
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-2xl bg-white/55 px-3 py-3">
      <p className="text-xs uppercase tracking-[0.14em] text-ink-soft">
        {label}
      </p>
      <p className="brand-mark mt-1 text-lg font-semibold">{value}</p>
    </div>
  );
}
