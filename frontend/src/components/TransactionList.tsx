import { Pencil, Trash2 } from "lucide-react";
import type { Transaction } from "../types";

interface TransactionListProps {
  transactions: Transaction[];
  loading: boolean;
  onEdit: (tx: Transaction) => void;
  onDelete: (tx: Transaction) => Promise<void>;
}

function formatMoney(value: string): string {
  return Number(value).toLocaleString("zh-CN", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
}

export default function TransactionList({
  transactions,
  loading,
  onEdit,
  onDelete,
}: TransactionListProps) {
  if (loading) {
    return (
      <div className="rounded-2xl border border-slate-200 bg-white p-8 text-center text-sm text-slate-400">
        正在加载账单...
      </div>
    );
  }

  if (transactions.length === 0) {
    return (
      <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-10 text-center text-sm text-slate-400">
        本月还没有记录，先在上方记一笔吧。
      </div>
    );
  }

  // 按 occurred_on 分组（后端已按日期倒序排好，Map 保留插入顺序）
  const groups = new Map<string, Transaction[]>();
  for (const tx of transactions) {
    const list = groups.get(tx.occurred_on) ?? [];
    list.push(tx);
    groups.set(tx.occurred_on, list);
  }

  return (
    <div className="space-y-4">
      {Array.from(groups.entries()).map(([dateStr, items]) => (
        <div
          key={dateStr}
          className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xs"
        >
          <div className="border-b border-slate-100 bg-slate-50/70 px-4 py-2 text-xs font-medium text-slate-500 tabular-nums">
            {dateStr}
          </div>

          <ul className="divide-y divide-slate-100">
            {items.map((tx) => (
              <li
                key={tx.id}
                className="flex items-center justify-between gap-4 px-4 py-3 hover:bg-slate-50/50"
              >
                <div className="flex min-w-0 items-center gap-3">
                  <span
                    className="h-2.5 w-2.5 shrink-0 rounded-full"
                    style={{ backgroundColor: tx.category.color ?? "#6B7280" }}
                  />
                  <div className="min-w-0">
                    <p className="text-sm font-medium text-slate-900">
                      {tx.category.name}
                    </p>
                    {tx.note && (
                      <p className="truncate text-xs text-slate-500">{tx.note}</p>
                    )}
                  </div>
                </div>

                <div className="flex shrink-0 items-center gap-3">
                  <span
                    className={`text-sm font-semibold tabular-nums ${tx.type === "expense" ? "text-rose-600" : "text-emerald-600"
                      }`}
                  >
                    {tx.type === "expense" ? "-" : "+"}¥{formatMoney(tx.amount)}
                  </span>

                  <button
                    type="button"
                    onClick={() => onEdit(tx)}
                    className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
                    aria-label="编辑"
                  >
                    <Pencil className="h-4 w-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      if (window.confirm(`确定删除这条「${tx.category.name} ¥${tx.amount}」吗？`)) {
                        void onDelete(tx);
                      }
                    }}
                    className="rounded-lg p-1.5 text-slate-400 hover:bg-rose-50 hover:text-rose-600"
                    aria-label="删除"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </li>
            ))}
          </ul>
        </div>
      ))}
    </div>
  );
}
