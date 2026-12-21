import { useCallback, useEffect, useState } from "react";
import { ChevronLeft, ChevronRight, Wallet } from "lucide-react";
import { api } from "./api";
import TransactionForm from "./components/TransactionForm";
import TransactionList from "./components/TransactionList";
import type { Category, CategoryStat, DailyTrend, MonthlySummary, Transaction, TransactionPayload } from "./types";
import StatsCharts from "./components/StatsCharts";

function getCurrentMonth(): string {
  const now = new Date();
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}`;
}

function shiftMonth(month: string, delta: number): string {
  const [y, m] = month.split("-").map(Number);
  const d = new Date(y, m - 1 + delta, 1);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
}

function formatMoney(value: string): string {
  return Number(value).toLocaleString("zh-CN", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
}

export default function App() {
  const [month, setMonth] = useState<string>(getCurrentMonth);
  const [categories, setCategories] = useState<Category[]>([]);
  const [summary, setSummary] = useState<MonthlySummary | null>(null);
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [editingTx, setEditingTx] = useState<Transaction | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<"list" | "stats">("list");
  const [categoryStats, setCategoryStats] = useState<CategoryStat[]>([]);
  const [dailyTrend, setDailyTrend] = useState<DailyTrend[]>([]);


  // 初始化加载一次分类列表
  useEffect(() => {
    api.getCategories().then(setCategories).catch((err: Error) => setError(err.message));
  }, []);

  // 按月并行拉取汇总和明细，确保单一数据源来自 PostgreSQL
  const loadMonthData = useCallback(async (targetMonth: string) => {
    setLoading(true);
    setError(null);
    try {
      const [sumData, listData, catStats, trendData] = await Promise.all([
        api.getSummary(targetMonth),
        api.getTransactions(targetMonth),
        api.getStatsByCategory(targetMonth, "expense"),
        api.getDailyTrend(targetMonth),
      ]);
      setSummary(sumData);
      setTransactions(listData);
      setCategoryStats(catStats);
      setDailyTrend(trendData);
    } catch (err) {
      setError(err instanceof Error ? err.message : "数据加载失败");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadMonthData(month);
  }, [month, loadMonthData]);

  async function handleSaveTransaction(
    payload: TransactionPayload,
    editingId: number | null
  ) {
    if (editingId !== null) {
      await api.updateTransaction(editingId, payload);
      setEditingTx(null);
    } else {
      await api.createTransaction(payload);
    }
    const txMonth = payload.occurred_on.slice(0, 7);
    if (txMonth !== month) {
      setMonth(txMonth); // 自动切到账单所在月份，避免用户以为没保存成功
    } else {
      await loadMonthData(month);
    }
  }

  async function handleDeleteTransaction(tx: Transaction) {
    try {
      await api.deleteTransaction(tx.id);
      if (editingTx?.id === tx.id) setEditingTx(null);
      await loadMonthData(month);
    } catch (err) {
      setError(err instanceof Error ? err.message : "删除失败");
    }
  }

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900">
      <main className="mx-auto max-w-3xl space-y-6 px-4 py-8">
        <header className="flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-slate-900 text-white">
              <Wallet className="h-5 w-5" />
            </div>
            <h1 className="text-xl font-semibold tracking-tight">个人记账本</h1>
          </div>

          <div className="flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-2 py-1 shadow-xs">
            <button
              type="button"
              onClick={() => setMonth((m) => shiftMonth(m, -1))}
              className="rounded-lg p-1.5 text-slate-600 hover:bg-slate-100"
              aria-label="上个月"
            >
              <ChevronLeft className="h-4 w-4" />
            </button>
            <span className="min-w-[84px] text-center text-sm font-medium tabular-nums">
              {month}
            </span>
            <button
              type="button"
              onClick={() => setMonth((m) => shiftMonth(m, 1))}
              className="rounded-lg p-1.5 text-slate-600 hover:bg-slate-100"
              aria-label="下个月"
            >
              <ChevronRight className="h-4 w-4" />
            </button>
          </div>
        </header>

        {error && (
          <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
            {error}
          </div>
        )}

        <section className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
            <p className="text-xs font-medium text-slate-500">本月支出</p>
            <p className="mt-2 text-2xl font-semibold tracking-tight text-rose-600 tabular-nums">
              {loading ? "—" : `¥${formatMoney(summary?.total_expense ?? "0")}`}
            </p>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
            <p className="text-xs font-medium text-slate-500">本月收入</p>
            <p className="mt-2 text-2xl font-semibold tracking-tight text-emerald-600 tabular-nums">
              {loading ? "—" : `¥${formatMoney(summary?.total_income ?? "0")}`}
            </p>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
            <p className="text-xs font-medium text-slate-500">本月结余</p>
            <p className="mt-2 text-2xl font-semibold tracking-tight text-slate-900 tabular-nums">
              {loading ? "—" : `¥${formatMoney(summary?.balance ?? "0")}`}
            </p>
          </div>
        </section>

        <TransactionForm
          categories={categories}
          editingTx={editingTx}
          onSubmit={handleSaveTransaction}
          onCancelEdit={() => setEditingTx(null)}
        />

        <section>
          <div className="mb-3 flex items-center justify-between">
            <div className="inline-flex rounded-xl bg-slate-200/70 p-1 text-xs font-medium">
              <button
                type="button"
                onClick={() => setActiveTab("list")}
                className={`rounded-lg px-3.5 py-1.5 transition ${activeTab === "list"
                  ? "bg-white text-slate-900 shadow-xs"
                  : "text-slate-600 hover:text-slate-900"
                  }`}
              >
                本月明细
              </button>
              <button
                type="button"
                onClick={() => setActiveTab("stats")}
                className={`rounded-lg px-3.5 py-1.5 transition ${activeTab === "stats"
                  ? "bg-white text-slate-900 shadow-xs"
                  : "text-slate-600 hover:text-slate-900"
                  }`}
              >
                统计图表
              </button>
            </div>
          </div>

          {activeTab === "list" ? (
            <TransactionList
              transactions={transactions}
              loading={loading}
              onEdit={setEditingTx}
              onDelete={handleDeleteTransaction}
            />
          ) : (
            <StatsCharts
              categoryStats={categoryStats}
              dailyTrend={dailyTrend}
              loading={loading}
            />
          )}
        </section>

      </main>
    </div>
  );
}
