import { Button } from "@ui-sdk/solid/button"
import { For, Show } from "solid-js"
import { wallOf } from "./data"
import { $, BANK, csv, day, findStatement, lineDate, payLabel, statements } from "./pay"

// Like the venue panel's Money: what's coming, where it goes, then a statement a month.
// The open month keeps growing until it's paid on the 1st.
export function Money(props: { selected?: string }) {
  const next = () => statements().find((s) => !s.paid)
  const paidThisYear = () =>
    statements()
      .filter((s) => s.paid && s.payDate.startsWith("2026"))
      .reduce((sum, s) => sum + s.total, 0)
  return (
    <main class="page">
      <h1 class="page-title">Statements</h1>
      <div class="stats">
        <Show when={next()}>
          {(s) => (
            <div class="stat">
              <span class="hint">Next payout · {day(s().payDate)}</span>
              <span class="stat-value">{$(s().total)}</span>
            </div>
          )}
        </Show>
        <div class="stat">
          <span class="hint">Paid in 2026</span>
          <span class="stat-value">{$(paidThisYear())}</span>
        </div>
      </div>

      <div class="payout-row">
        <span class="job-text">
          <span class="hint">Payouts to</span>
          <strong>{BANK}</strong>
        </span>
        <Button>Bank details</Button>
      </div>

      <h2 class="section-title">Statements</h2>
      <ul class="job-list">
        <For each={statements()}>
          {(s) => (
            <li>
              <a href={`#/money/${s.id}`} aria-current={s.id === props.selected ? "true" : undefined}>
                <span class="job-text">
                  <span class="job-name">{s.month}</span>
                  <span class="hint">
                    {s.lines.length} logo{s.lines.length === 1 ? "" : "s"} · {payLabel(s)}
                  </span>
                </span>
                <span class="amount">{$(s.total)}</span>
              </a>
            </li>
          )}
        </For>
      </ul>
      {/* Placeholder: Stripe's own dashboard goes here. */}
      <div class="stripe-embed">Embed Stripe Dashboard</div>
    </main>
  )
}

export function StatementPage(props: { id: string }) {
  return (
    <Show when={findStatement(props.id)} fallback={<p class="page">That statement doesn't exist.</p>}>
      {(s) => (
        <main class="page statement">
          <a class="back-link" href="#/money">
            ← Statements
          </a>
          <h1 class="page-title">{s().month}</h1>
          <p class="due-line">
            {$(s().total)} · {payLabel(s())} to {BANK}
          </p>
          <ul class="job-list">
            <For each={s().lines}>
              {(l) => (
                <li>
                  <div class="line">
                    <span class="job-text">
                      <span class="job-name">
                        {l.business} · {l.code}
                      </span>
                      <span class="hint">
                        {lineDate(l)} · {wallOf(l.wallId).name}
                      </span>
                    </span>
                    <span class="amount">{$(l.amount)}</span>
                  </div>
                </li>
              )}
            </For>
            <li>
              <div class="line total">
                <span class="job-text">Total</span>
                <span class="amount">{$(s().total)}</span>
              </div>
            </li>
          </ul>
          <a class="button" href={csv(s())} download={`blocparty-${s().id}.csv`}>
            Download CSV
          </a>
        </main>
      )}
    </Show>
  )
}
