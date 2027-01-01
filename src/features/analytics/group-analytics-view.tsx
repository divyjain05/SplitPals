"use client";

import { useState } from "react";
import { Wallet, TrendingUp, Calendar, PieChart } from "lucide-react";
import { StatCard, PanelCard } from "./analytics-ui";
import { Donut, MemberBalanceBars, ShareBars } from "./charts";

type Member = { name: string; paid: number; share: number; balance: number };

export type GroupAnalyticsData = {
  sym: string;
  totalSpent: number;
  avgDaily: number;
  highestDay: { date: string; amount: number };
  expenseCount: number;
  categories: { name: string; value: number }[];
  members: Member[];
};

function TabButton({
  active,
  label,
  onClick,
}: {
  active: boolean;
  label: string;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`relative px-5 py-3 text-sm font-medium transition-colors ${
        active ? "text-primary" : "text-muted hover:text-ink"
      }`}
    >
      {label}
      {active ? (
        <span className="absolute bottom-0 left-0 h-0.5 w-full rounded-t-full bg-primary" />
      ) : null}
    </button>
  );
}

export function GroupAnalyticsView({ data }: { data: GroupAnalyticsData }) {
  const [tab, setTab] = useState<"group" | "individual">("group");
  const { sym, members, totalSpent } = data;
  const money = (n: number) =>
    sym + n.toLocaleString("en-IN", { minimumFractionDigits: 2, maximumFractionDigits: 2 });

  return (
    <div>
      <div className="mb-8 flex border-b border-line">
        <TabButton active={tab === "group"} label="Group stats" onClick={() => setTab("group")} />
        <TabButton
          active={tab === "individual"}
          label="Individual spending"
          onClick={() => setTab("individual")}
        />
      </div>

      {tab === "group" ? (
        <div className="space-y-8">
          <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
            <StatCard label="Total spent" value={money(totalSpent)} icon={<Wallet className="h-5 w-5" />} />
            <StatCard
              label="Avg daily spend"
              value={money(data.avgDaily)}
              hint="Per active day"
              icon={<TrendingUp className="h-5 w-5" />}
            />
            <StatCard
              label="Highest spending day"
              value={data.highestDay.date || "—"}
              hint={data.highestDay.amount ? money(data.highestDay.amount) : undefined}
              chip="teal"
              icon={<Calendar className="h-5 w-5" />}
            />
            <StatCard
              label="Total expenses"
              value={String(data.expenseCount)}
              hint="Transactions logged"
              icon={<PieChart className="h-5 w-5" />}
            />
          </div>

          <div className="grid grid-cols-1 gap-8 lg:grid-cols-2">
            <PanelCard title="Category breakdown">
              <Donut data={data.categories} sym={sym} />
            </PanelCard>
            <PanelCard title="Member balances (paid − share)">
              <MemberBalanceBars data={members.map((m) => ({ name: m.name, balance: m.balance }))} sym={sym} />
              <p className="mt-4 text-center text-xs text-muted">
                <span className="font-bold text-primary">Green</span>: to receive ·{" "}
                <span className="font-bold text-red-500">Red</span>: to pay
              </p>
            </PanelCard>
          </div>

          <section className="card overflow-hidden">
            <h3 className="border-b border-line p-5 text-lg font-bold">Member contributions</h3>
            <div className="overflow-x-auto">
              <table className="w-full text-left">
                <thead className="bg-canvas text-xs tracking-wide text-muted uppercase">
                  <tr>
                    <th className="px-5 py-3 font-medium">Member</th>
                    <th className="px-5 py-3 font-medium">Paid</th>
                    <th className="px-5 py-3 font-medium">Share owed</th>
                    <th className="px-5 py-3 font-medium">Net balance</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-line">
                  {members.map((m) => (
                    <tr key={m.name} className="transition hover:bg-canvas">
                      <td className="px-5 py-4 font-medium">{m.name}</td>
                      <td className="px-5 py-4 text-muted">{money(m.paid)}</td>
                      <td className="px-5 py-4 text-muted">{money(m.share)}</td>
                      <td className={`px-5 py-4 font-bold ${m.balance >= 0 ? "text-primary" : "text-red-500"}`}>
                        {m.balance >= 0 ? "+" : "−"}
                        {money(Math.abs(m.balance))}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>
        </div>
      ) : (
        <div className="space-y-8">
          <PanelCard title="Cost share by member">
            <ShareBars data={members.map((m) => ({ name: m.name, share: m.share }))} sym={sym} />
            <p className="mt-4 text-center text-sm text-muted">
              The total each member is responsible for (their share of expenses).
            </p>
          </PanelCard>

          <section className="card overflow-hidden">
            <h3 className="border-b border-line p-5 text-lg font-bold">Individual spending breakdown</h3>
            <div className="overflow-x-auto">
              <table className="w-full text-left">
                <thead className="bg-canvas text-xs tracking-wide text-muted uppercase">
                  <tr>
                    <th className="px-5 py-3 font-medium">Member</th>
                    <th className="px-5 py-3 font-medium">Total share</th>
                    <th className="px-5 py-3 font-medium">% of total</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-line">
                  {[...members]
                    .sort((a, b) => b.share - a.share)
                    .map((m) => (
                      <tr key={m.name} className="transition hover:bg-canvas">
                        <td className="px-5 py-4 font-medium">{m.name}</td>
                        <td className="px-5 py-4 font-medium text-muted">{money(m.share)}</td>
                        <td className="px-5 py-4 text-muted">
                          {totalSpent > 0 ? ((m.share / totalSpent) * 100).toFixed(1) : "0.0"}%
                        </td>
                      </tr>
                    ))}
                </tbody>
              </table>
            </div>
          </section>
        </div>
      )}
    </div>
  );
}
