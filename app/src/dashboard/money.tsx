import { Button } from "@ui-sdk/solid/button"
import { For } from "solid-js"

// Made-up figures: Blocparty keeps 20% of sales and pays out on the 1st.
const MONTHS = [
  { month: "December 2026", blocs: 23, sales: 2340, date: "Jan 1", paid: false },
  { month: "November 2026", blocs: 22, sales: 2180, date: "Dec 1", paid: true },
  { month: "October 2026", blocs: 21, sales: 2060, date: "Nov 1", paid: true },
  { month: "September 2026", blocs: 19, sales: 1880, date: "Oct 1", paid: true },
  { month: "August 2026", blocs: 16, sales: 1600, date: "Sep 1", paid: true },
]
// The headline figures, shared with Home.
export const MONEY = [
  { label: "Next payout · Jan 1", value: "$1,872" },
  { label: "Paid out in 2026", value: "$14,960" },
  { label: "Awaiting approval", value: "$1,260" },
]
const $ = (n: number) => `$${n.toLocaleString()}`
const fee = (sales: number) => Math.round(sales * 0.2)

export function Money() {
  return (
    <main class="page">
      <h1 class="page-title">Money</h1>
      <div class="stats">
        <For each={MONEY}>{(s) => <Stat label={s.label} value={s.value} />}</For>
      </div>

      <div class="payout-row">
        <span class="hint">Payouts to</span>
        <strong>TD Bank ····4821</strong>
        <span class="hint payout-note">Opens Stripe</span>
        <Button>Bank details</Button>
      </div>

      <h2 class="section-title">Statements</h2>
      <table class="table">
        <thead>
          <tr>
            <th>Month</th>
            <th>Blocs</th>
            <th>Sales</th>
            <th>Blocparty fee</th>
            <th>Payout</th>
            <th>Payout date</th>
            <th>Statement</th>
          </tr>
        </thead>
        <tbody>
          <For each={MONTHS}>
            {(m) => (
              <tr>
                <td class="strong">{m.month}</td>
                <td>{m.blocs}</td>
                <td>{$(m.sales)}</td>
                <td>{$(fee(m.sales))}</td>
                <td>{$(m.sales - fee(m.sales))}</td>
                <td class={m.paid ? "hint" : undefined}>{m.paid ? `Paid ${m.date}` : m.date}</td>
                <td>
                  {m.paid ? (
                    <span class="table-links">
                      <a href="#/money">PDF</a>
                      <a href="#/money">CSV</a>
                    </span>
                  ) : (
                    <span class="hint">–</span>
                  )}
                </td>
              </tr>
            )}
          </For>
        </tbody>
      </table>
      {/* Placeholder: Stripe's own dashboard goes here. */}
      <div class="stripe-embed">Embed Stripe Dashboard</div>
    </main>
  )
}

function Stat(props: { label: string; value: string }) {
  return (
    <div class="stat">
      <span class="hint">{props.label}</span>
      <span class="stat-value">{props.value}</span>
    </div>
  )
}
