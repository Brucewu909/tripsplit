import type { Balance, Expense, Member, Settlement, Transfer } from "./types";

const EPS = 0.005;

/**
 * Split expenses evenly, then settle debts with a FIFO greedy match.
 * Debtors and creditors stay in join order so earlier travelers are
 * matched first, which keeps the transfer graph small (at most n-1).
 */
export function calculateSettlement(
  members: Member[],
  expenses: Expense[],
): Settlement {
  const memberCount = members.length;
  const total = roundMoney(
    expenses.reduce((sum, expense) => sum + expense.amount, 0),
  );

  if (memberCount === 0) {
    return {
      total,
      share: 0,
      memberCount: 0,
      balances: [],
      transfers: [],
    };
  }

  const share = roundMoney(total / memberCount);

  const balances: Balance[] = members.map((member) => {
    const paid = roundMoney(
      expenses
        .filter((expense) => expense.memberId === member.id)
        .reduce((sum, expense) => sum + expense.amount, 0),
    );

    return {
      memberId: member.id,
      name: member.name,
      paid,
      share,
      net: roundMoney(paid - share),
    };
  });

  const debtors = balances
    .filter((balance) => balance.net < -EPS)
    .map((balance) => ({ ...balance, remaining: -balance.net }))
    .sort((a, b) => joinIndex(members, a.memberId) - joinIndex(members, b.memberId));

  const creditors = balances
    .filter((balance) => balance.net > EPS)
    .map((balance) => ({ ...balance, remaining: balance.net }))
    .sort((a, b) => joinIndex(members, a.memberId) - joinIndex(members, b.memberId));

  const transfers: Transfer[] = [];
  let debtorIndex = 0;
  let creditorIndex = 0;

  while (debtorIndex < debtors.length && creditorIndex < creditors.length) {
    const debtor = debtors[debtorIndex];
    const creditor = creditors[creditorIndex];
    const amount = roundMoney(Math.min(debtor.remaining, creditor.remaining));

    if (amount > EPS) {
      transfers.push({
        fromMemberId: debtor.memberId,
        fromName: debtor.name,
        toMemberId: creditor.memberId,
        toName: creditor.name,
        amount,
      });
    }

    debtor.remaining = roundMoney(debtor.remaining - amount);
    creditor.remaining = roundMoney(creditor.remaining - amount);

    if (debtor.remaining <= EPS) debtorIndex += 1;
    if (creditor.remaining <= EPS) creditorIndex += 1;
  }

  return {
    total,
    share,
    memberCount,
    balances,
    transfers,
  };
}

export function personalTransfers(
  settlement: Settlement,
  memberId: string,
): { youOwe: Transfer[]; owedToYou: Transfer[] } {
  return {
    youOwe: settlement.transfers.filter(
      (transfer) => transfer.fromMemberId === memberId,
    ),
    owedToYou: settlement.transfers.filter(
      (transfer) => transfer.toMemberId === memberId,
    ),
  };
}

function joinIndex(members: Member[], memberId: string): number {
  return members.findIndex((member) => member.id === memberId);
}

function roundMoney(value: number): number {
  return Math.round(value * 100) / 100;
}
