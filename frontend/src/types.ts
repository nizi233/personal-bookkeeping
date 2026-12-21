export type TransactionType = "expense" | "income";

export interface Category {
  id: number;
  name: string;
  type: TransactionType;
  icon: string | null;
  color: string | null;
  is_archived: boolean;
  created_at: string;
}

export interface Transaction {
  id: number;
  category_id: number;
  type: TransactionType;
  amount: string;
  occurred_on: string; // YYYY-MM-DD
  note: string;
  created_at: string;
  updated_at: string;
  category: Category;
}

export interface TransactionPayload {
  category_id: number;
  type: TransactionType;
  amount: string;
  occurred_on: string;
  note?: string;
}

export interface MonthlySummary {
  month: string; // YYYY-MM
  total_income: string;
  total_expense: string;
  balance: string;
}

export interface CategoryStat {
  category_id: number;
  name: string;
  color: string | null;
  total: string;
  count: number;
}

export interface DailyTrend {
  date: string; // YYYY-MM-DD
  income: string;
  expense: string;
}
