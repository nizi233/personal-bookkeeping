import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import type { CategoryStat, DailyTrend } from "../types";

interface StatsChartsProps {
  categoryStats: CategoryStat[];
  dailyTrend: DailyTrend[];
  loading: boolean;
}

function formatMoney(value: number): string {
  return value.toLocaleString("zh-CN", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
}

export default function StatsCharts({
  categoryStats,
  dailyTrend,
  loading,
}: StatsChartsProps) {
  if (loading) {
    return (
      <div className="rounded-2xl border border-slate-200 bg-white p-8 text-center text-sm text-slate-400">
        正在加载统计图表...
      </div>
    );
  }

  // Recharts 需要数值型数据，仅在图表映射层将 Decimal 字符串转为 number
  const pieData = categoryStats.map((item) => ({
    name: item.name,
    value: Number(item.total),
    count: item.count,
    color: item.color ?? "#6B7280",
  }));
  const totalExpense = pieData.reduce((acc, item) => acc + item.value, 0);

  const barData = dailyTrend.map((item) => ({
    day: item.date.slice(5), // 显示 MM-DD 更紧凑
    income: Number(item.income),
    expense: Number(item.expense),
  }));

  if (pieData.length === 0 && barData.length === 0) {
    return (
      <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-10 text-center text-sm text-slate-400">
        本月暂无统计数据，记几笔账后再来看看图表吧。
      </div>
    );
  }

  return (
    <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
      {/* 支出分类占比环形图 */}
      <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
        <h3 className="mb-4 text-sm font-semibold text-slate-900">本月支出分类占比</h3>
        {pieData.length === 0 ? (
          <p className="py-16 text-center text-xs text-slate-400">本月暂无支出记录</p>
        ) : (
          <div className="flex flex-col items-center gap-4 sm:flex-row">
            <div className="h-52 w-full sm:w-52">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={pieData}
                    dataKey="value"
                    nameKey="name"
                    innerRadius={52}
                    outerRadius={80}
                    paddingAngle={2}
                  >
                    {pieData.map((entry) => (
                      <Cell key={entry.name} fill={entry.color} />
                    ))}
                  </Pie>
                  <Tooltip formatter={(val) => `¥${formatMoney(Number(val))}`} />
                </PieChart>
              </ResponsiveContainer>
            </div>

            <ul className="w-full flex-1 space-y-2 text-xs">
              {pieData.map((item) => {
                const pct = totalExpense > 0 ? ((item.value / totalExpense) * 100).toFixed(1) : "0.0";
                return (
                  <li key={item.name} className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <span
                        className="h-2.5 w-2.5 rounded-full"
                        style={{ backgroundColor: item.color }}
                      />
                      <span className="font-medium text-slate-700">{item.name}</span>
                      <span className="text-slate-400">{item.count}笔</span>
                    </div>
                    <div className="tabular-nums">
                      <span className="font-semibold text-slate-900">¥{formatMoney(item.value)}</span>
                      <span className="ml-1.5 text-slate-400">{pct}%</span>
                    </div>
                  </li>
                );
              })}
            </ul>
          </div>
        )}
      </div>

      {/* 每日收支柱状图 */}
      <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
        <h3 className="mb-4 text-sm font-semibold text-slate-900">本月每日收支趋势</h3>
        <div className="h-52 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={barData} margin={{ top: 8, right: 8, left: -12, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" vertical={false} />
              <XAxis dataKey="day" tick={{ fontSize: 11, fill: "#64748B" }} />
              <YAxis tick={{ fontSize: 11, fill: "#64748B" }} />
              <Tooltip formatter={(val) => `¥${formatMoney(Number(val))}`} />
              <Bar dataKey="expense" name="支出" fill="#E11D48" radius={[4, 4, 0, 0]} />
              <Bar dataKey="income" name="收入" fill="#059669" radius={[4, 4, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>
    </div>
  );
}
