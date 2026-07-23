export type Member = {
  id: string;
  name: string;
  joinedAt: string;
};

export type Expense = {
  id: string;
  memberId: string;
  name: string;
  amount: number;
  receiptPath: string | null;
  createdAt: string;
};

export type Trip = {
  id: string;
  code: string;
  title: string;
  createdAt: string;
  members: Member[];
  expenses: Expense[];
};

export type Balance = {
  memberId: string;
  name: string;
  paid: number;
  share: number;
  net: number;
};

export type Transfer = {
  fromMemberId: string;
  fromName: string;
  toMemberId: string;
  toName: string;
  amount: number;
};

export type Settlement = {
  total: number;
  share: number;
  memberCount: number;
  balances: Balance[];
  transfers: Transfer[];
};
