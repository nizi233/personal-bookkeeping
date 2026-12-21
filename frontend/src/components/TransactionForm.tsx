import { useEffect, useState } from "react";
import type { Category, Transaction, TransactionPayload, TransactionType } from "../types";

interface TransactionFormProps {
  categories: Category[];
  editingTx: Transaction | null;
  onSubmit: (payload: TransactionPayload, editingId: number | null) => Promise<void>;
  onCancelEdit: () => void;
}

function getToday(): string {
  const d = new Date();
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

export default function TransactionForm({
  categories,
  editingTx,
  onSubmit,
  onCancelEdit,
}: TransactionFormProps) {
  const [type, setType] = useState<TransactionType>("expense");
  const [categoryId, setCategoryId] = useState<string>("");
  const [amount, setAmount] = useState("");
  const [occurredOn, setOccurredOn] = useState(getToday);
  const [note, setNote] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  const filteredCategories = categories.filter((c) => c.type === type);

  // 进入/退出编辑模式时同步表单内容
  useEffect(() => {
    if (editingTx) {
      setType(editingTx.type);
      setCategoryId(String(editingTx.category_id));
      setAmount(editingTx.amount);
      setOccurredOn(editingTx.occurred_on);
      setNote(editingTx.note);
      setFormError(null);
    } else {
      setAmount("");
      setNote("");
      setOccurredOn(getToday());
    }
  }, [editingTx]);

  // 切换收支类型时，如果当前分类不属于该类型，自动选中该类型的第一个分类
  useEffect(() => {
    if (filteredCategories.length === 0) {
      setCategoryId("");
      return;
    }
    const stillValid = filteredCategories.some((c) => String(c.id) === categoryId);
    if (!stillValid) {
      setCategoryId(String(filteredCategories[0].id));
    }
  }, [type, categories, categoryId, filteredCategories]);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setFormError(null);

    const num = Number(amount);
    if (!amount || Number.isNaN(num) || num <= 0) {
      setFormError("请输入大于 0 的有效金额");
      return;
    }
    if (!categoryId) {
      setFormError("请选择分类");
      return;
    }

    setSubmitting(true);
    try {
      await onSubmit(
        {
          category_id: Number(categoryId),
          type,
          amount: num.toFixed(2),
          occurred_on: occurredOn,
          note: note.trim(),
        },
        editingTx ? editingTx.id : null
      );
      if (!editingTx) {
        setAmount("");
        setNote("");
      }
    } catch (err) {
      setFormError(err instanceof Error ? err.message : "保存失败");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <form
      onSubmit={handleSubmit}
      className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs"
    >
      <div className="mb-4 flex items-center justify-between">
        <h2 className="text-sm font-semibold text-slate-900">
          {editingTx ? "编辑账单" : "记一笔"}
        </h2>

        <div className="inline-flex rounded-xl bg-slate-100 p-1 text-xs font-medium">
          <button
            type="button"
            onClick={() => setType("expense")}
            className={`rounded-lg px-3 py-1 transition ${type === "expense"
              ? "bg-white text-rose-600 shadow-xs"
              : "text-slate-600 hover:text-slate-900"
              }`}
          >
            支出
          </button>
          <button
            type="button"
            onClick={() => setType("income")}
            className={`rounded-lg px-3 py-1 transition ${type === "income"
              ? "bg-white text-emerald-600 shadow-xs"
              : "text-slate-600 hover:text-slate-900"
              }`}
          >
            收入
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <input
          type="number"
          step="0.01"
          min="0.01"
          placeholder="金额（如 35.50）"
          value={amount}
          onChange={(e) => setAmount(e.target.value)}
          className="rounded-xl border border-slate-200 px-3 py-2 text-sm tabular-nums outline-none focus:border-slate-400"
        />

        <select
          value={categoryId}
          onChange={(e) => setCategoryId(e.target.value)}
          className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm outline-none focus:border-slate-400"
        >
          {filteredCategories.map((c) => (
            <option key={c.id} value={c.id}>
              {c.name}
            </option>
          ))}
        </select>

        <input
          type="date"
          value={occurredOn}
          onChange={(e) => setOccurredOn(e.target.value)}
          className="rounded-xl border border-slate-200 px-3 py-2 text-sm tabular-nums outline-none focus:border-slate-400"
        />

        <input
          type="text"
          maxLength={255}
          placeholder="备注（可选）"
          value={note}
          onChange={(e) => setNote(e.target.value)}
          className="rounded-xl border border-slate-200 px-3 py-2 text-sm outline-none focus:border-slate-400"
        />
      </div>

      {formError && <p className="mt-2.5 text-xs text-rose-600">{formError}</p>}

      <div className="mt-4 flex items-center justify-end gap-2">
        {editingTx && (
          <button
            type="button"
            onClick={onCancelEdit}
            className="rounded-xl border border-slate-200 px-4 py-2 text-sm font-medium text-slate-600 hover:bg-slate-50"
          >
            取消
          </button>
        )}
        <button
          type="submit"
          disabled={submitting}
          className="rounded-xl bg-slate-900 px-5 py-2 text-sm font-medium text-white hover:bg-slate-800 disabled:opacity-50"
        >
          {submitting ? "保存中..." : editingTx ? "保存修改" : "添加记录"}
        </button>
      </div>
    </form>
  );
}
