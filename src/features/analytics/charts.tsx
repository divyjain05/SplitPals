"use client";

// recharts wrappers matching PayPals' analytics charts. All values are in major
// units (rupees); sym prefixes tooltips/axes.
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
  Legend,
} from "recharts";

export const CHART_COLORS = ["#46B29D", "#FF6B6B", "#FFD93D", "#6C5CE7", "#A2DED0", "#008080"];

const fmt = (sym: string) => (v: number | string) =>
  `${sym}${Number(v).toLocaleString("en-IN")}`;

const tooltipStyle = {
  borderRadius: "8px",
  border: "none",
  boxShadow: "0 4px 6px -1px rgb(0 0 0 / 0.1)",
} as const;

// Vertical bars — monthly spend.
export function MonthlyBars({ data, sym }: { data: { name: string; amount: number }[]; sym: string }) {
  return (
    <div className="h-72">
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={data}>
          <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#eeeeee" />
          <XAxis dataKey="name" axisLine={false} tickLine={false} tick={{ fontSize: 12, fill: "#666" }} />
          <YAxis
            axisLine={false}
            tickLine={false}
            tick={{ fontSize: 12, fill: "#666" }}
            tickFormatter={(v) => `${sym}${v}`}
            width={52}
          />
          <Tooltip formatter={(v) => [fmt(sym)(v as number), "Amount"]} contentStyle={tooltipStyle} cursor={{ fill: "#46b29d14" }} />
          <Bar dataKey="amount" fill="#46B29D" radius={[4, 4, 0, 0]} />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}

// Donut — category / group distribution.
export function Donut({ data, sym }: { data: { name: string; value: number }[]; sym: string }) {
  return (
    <div className="h-72">
      <ResponsiveContainer width="100%" height="100%">
        <PieChart>
          <Pie data={data} cx="50%" cy="50%" innerRadius={60} outerRadius={100} paddingAngle={4} dataKey="value" nameKey="name">
            {data.map((_, i) => (
              <Cell key={i} fill={CHART_COLORS[i % CHART_COLORS.length]} />
            ))}
          </Pie>
          <Tooltip formatter={(v) => fmt(sym)(v as number)} contentStyle={tooltipStyle} />
          <Legend iconType="circle" wrapperStyle={{ fontSize: 12 }} />
        </PieChart>
      </ResponsiveContainer>
    </div>
  );
}

// Horizontal bars — member net balance (green = to receive, red = to pay).
export function MemberBalanceBars({
  data,
  sym,
}: {
  data: { name: string; balance: number }[];
  sym: string;
}) {
  return (
    <div className="h-72">
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={data} layout="vertical" margin={{ left: 8, right: 16 }}>
          <CartesianGrid strokeDasharray="3 3" horizontal={false} stroke="#eeeeee" />
          <XAxis type="number" hide />
          <YAxis dataKey="name" type="category" width={90} tick={{ fontSize: 12, fill: "#2c3e50" }} axisLine={false} tickLine={false} />
          <Tooltip formatter={(v) => fmt(sym)(v as number)} contentStyle={tooltipStyle} cursor={{ fill: "transparent" }} />
          <Bar dataKey="balance" radius={[0, 4, 4, 0]}>
            {data.map((d, i) => (
              <Cell key={i} fill={d.balance >= 0 ? "#46B29D" : "#EF4444"} />
            ))}
          </Bar>
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}

// Horizontal bars — cost share per member.
export function ShareBars({ data, sym }: { data: { name: string; share: number }[]; sym: string }) {
  return (
    <div className="h-80">
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={data} layout="vertical" margin={{ top: 5, right: 24, left: 8, bottom: 5 }}>
          <CartesianGrid strokeDasharray="3 3" horizontal={false} stroke="#eeeeee" />
          <XAxis type="number" tick={{ fontSize: 12, fill: "#666" }} tickFormatter={(v) => `${sym}${v}`} />
          <YAxis dataKey="name" type="category" width={90} tick={{ fontSize: 12, fill: "#2c3e50" }} axisLine={false} tickLine={false} />
          <Tooltip formatter={(v) => fmt(sym)(v as number)} contentStyle={tooltipStyle} cursor={{ fill: "transparent" }} />
          <Bar dataKey="share" name="Total share" fill="#6C5CE7" radius={[0, 4, 4, 0]} />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}
