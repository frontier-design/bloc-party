import { Button } from "@ui-sdk/solid/button"
import { For, Show } from "solid-js"
import { BlocStatus, type BookedBloc } from "./confirmation"

// My account: a saved draft to pick back up, then every bloc already booked.
function Account(props: {
  draft: { title: string; step: string } | null
  booked: BookedBloc[]
  onResume: () => void
  onFind: () => void
  onClose: () => void
}) {
  return (
    <>
      <button class="cancel-x account-section" aria-label="Close account" onClick={props.onClose}>
        <svg class="icon" viewBox="0 0 24 24" aria-hidden="true">
          <path d="M6 6l12 12M18 6 6 18" />
        </svg>
      </button>
      <h1 class="booked-title account-section">My account</h1>

      <Show when={props.draft}>
        {(draft) => (
          <section class="step-card pad stack gap-12 account-section" aria-labelledby="draft-title">
            <div class="stack gap-6">
              <h2 id="draft-title" class="step-title">
                Continue your booking
              </h2>
              <p class="hint">
                {draft().title} · {draft().step}
              </p>
            </div>
            <Button class="continue strong" onClick={props.onResume}>
              Continue
            </Button>
          </section>
        )}
      </Show>

      <For each={props.booked}>
        {(item, i) => (
          <>
            <h2 class="step-title account-section">
              Bloc {item.bloc.name} at {item.venue.name}
            </h2>
            <BlocStatus {...item} section="account-section" id={`bloc-${i()}`} />
          </>
        )}
      </For>

      <Show when={!props.draft && props.booked.length === 0}>
        <section class="step-card pad stack gap-12 account-section" aria-labelledby="empty-title">
          <h2 id="empty-title" class="step-title">
            No blocs saved yet
          </h2>
          <Button class="continue strong" onClick={props.onFind}>
            Find your Bloc
          </Button>
        </section>
      </Show>
    </>
  )
}

export { Account }
