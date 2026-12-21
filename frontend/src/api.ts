import type {
  Category,
  CategoryStat,
  DailyTrend,
  MonthlySummary,
  Transaction,
  TransactionPayload,
  TransactionType,
} from "./types";

async function request<T>(url: string, options?: RequestInit): Promise<T> {
  const res = await fetch(url, {
    headers: { "Content-Type": "application/json" },
    ...options,
  });

  if (!res.ok) {
    // 尝试提取 FastAPI 返回的 { detail: "..." } 错误信息
    const errBody = await res.json().catch(() => null);
    const message = errBody?.detail ?? `请求失败 (${res.status})`;
    throw new Error(
      typeof message === "string" ? message : JSON.stringify(message),
    );
  }

  // DELETE 返回 204 No Content，无响应体
  if (res.status === 204) {
    return undefined as T;
  }
  return res.json() as Promise<T>;
}

export const api = {
  getCategories: (type?: TransactionType) =>
    request<Category[]>(
      type ? `/api/categories?type=${type}` : "/api/categories",
    ),

  getSummary: (month: string) =>
    request<MonthlySummary>(`/api/transactions/summary?month=${month}`),

  getTransactions: (month: string) =>
    request<Transaction[]>(`/api/transactions?month=${month}`),

  createTransaction: (payload: TransactionPayload) =>
    request<Transaction>("/api/transactions", {
      method: "POST",
      body: JSON.stringify(payload),
    }),

  updateTransaction: (id: number, payload: Partial<TransactionPayload>) =>
    request<Transaction>(`/api/transactions/${id}`, {
      method: "PATCH",
      body: JSON.stringify(payload),
    }),

  deleteTransaction: (id: number) =>
    request<void>(`/api/transactions/${id}`, { method: "DELETE" }),

  getStatsByCategory: (month: string, type: TransactionType = "expense") =>
    request<CategoryStat[]>(
      `/api/stats/by-category?month=${month}&type=${type}`,
    ),

  getDailyTrend: (month: string) =>
    request<DailyTrend[]>(`/api/stats/daily-trend?month=${month}`),
};
