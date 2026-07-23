import assert from "node:assert/strict";
import { calculateSettlement, personalTransfers } from "./settle";
import type { Expense, Member } from "./types";

function member(id: string, name: string, index: number): Member {
  return {
    id,
    name,
    joinedAt: new Date(Date.UTC(2026, 0, index + 1)).toISOString(),
  };
}

function expense(
  id: string,
  memberId: string,
  amount: number,
  name = "Item",
): Expense {
  return {
    id,
    memberId,
    name,
    amount,
    receiptPath: null,
    createdAt: new Date().toISOString(),
  };
}

const members = [
  member("a", "Alex", 0),
  member("b", "Blake", 1),
  member("c", "Casey", 2),
];

const expenses = [
  expense("1", "a", 90),
  expense("2", "b", 30),
  expense("3", "c", 0),
];

const settlement = calculateSettlement(members, expenses);

assert.equal(settlement.total, 120);
assert.equal(settlement.share, 40);

const alex = settlement.balances.find((item) => item.memberId === "a");
const blake = settlement.balances.find((item) => item.memberId === "b");
const casey = settlement.balances.find((item) => item.memberId === "c");

assert.ok(alex && blake && casey);
assert.equal(alex.net, 50);
assert.equal(blake.net, -10);
assert.equal(casey.net, -40);

assert.equal(settlement.transfers.length, 2);
assert.deepEqual(settlement.transfers[0], {
  fromMemberId: "b",
  fromName: "Blake",
  toMemberId: "a",
  toName: "Alex",
  amount: 10,
});
assert.deepEqual(settlement.transfers[1], {
  fromMemberId: "c",
  fromName: "Casey",
  toMemberId: "a",
  toName: "Alex",
  amount: 40,
});

const caseyView = personalTransfers(settlement, "c");
assert.equal(caseyView.youOwe.length, 1);
assert.equal(caseyView.youOwe[0].toName, "Alex");
assert.equal(caseyView.owedToYou.length, 0);

console.log("settle.test.ts passed");
