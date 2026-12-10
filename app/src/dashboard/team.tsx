import { Button } from "@ui-sdk/solid/button"
import { Dialog, DialogBackdrop, DialogClose, DialogContent, DialogTitle } from "@ui-sdk/solid/dialog"
import { createSignal, For, Show } from "solid-js"
import { today } from "./data"
import { TextField } from "./fields"
import { toaster } from "./review"

type Person = { name: string; email: string; invited?: string; you?: boolean }

const [people, setPeople] = createSignal<Person[]>([
  { name: "Sam Lee", email: "sam@venue.ca", you: true },
  { name: "Priya Shah", email: "priya@venue.ca" },
  { name: "Jordan Park", email: "jordan@venue.ca" },
  { name: "Alex Kim", email: "alex@venue.ca", invited: "Dec 8" },
])

const short = () => today().replace(/, \d{4}$/, "")

export function Team() {
  const [open, setOpen] = createSignal(false)
  const [name, setName] = createSignal("")
  const [email, setEmail] = createSignal("")

  const invite = (event: SubmitEvent) => {
    event.preventDefault()
    const n = name().trim()
    const e = email().trim()
    if (!n || !e.includes("@")) return
    setPeople((list) => [...list, { name: n, email: e, invited: short() }])
    toaster(`Invite sent to ${e}`)
    setName("")
    setEmail("")
    setOpen(false)
  }

  // Removing can be undone for 8 seconds.
  const remove = (p: Person) => {
    const before = people()
    setPeople((list) => list.filter((x) => x !== p))
    toaster(`Removed ${p.name}`, { action: { label: "Undo", onAction: () => setPeople(before) } })
  }

  return (
    <main class="page">
      <div class="page-head">
        <h1 class="page-title">Team</h1>
        <Button class="strong" data-primary="" onClick={() => setOpen(true)}>
          Invite
        </Button>
      </div>
      <table class="table">
        <thead>
          <tr>
            <th>Name</th>
            <th>Email</th>
            <th>Status</th>
            <th>
              <span class="visually-hidden">Actions</span>
            </th>
          </tr>
        </thead>
        <tbody>
          <For each={people()}>
            {(p) => (
              <tr>
                <td class="strong">
                  {p.name}
                  {p.you ? " (you)" : ""}
                </td>
                <td>{p.email}</td>
                <td class={p.invited ? "hint" : undefined}>{p.invited ? `Invited ${p.invited}` : "Active"}</td>
                <td>
                  <span class="table-links">
                    <Show when={p.invited}>
                      <button type="button" class="link-button" onClick={() => toaster(`Invite resent to ${p.email}`)}>
                        Resend
                      </button>
                    </Show>
                    <Show when={!p.you}>
                      <button type="button" class="link-button" onClick={() => remove(p)}>
                        Remove
                      </button>
                    </Show>
                  </span>
                </td>
              </tr>
            )}
          </For>
        </tbody>
      </table>

      <Dialog open={open()} onOpenChange={setOpen}>
        <DialogBackdrop class="dialog-backdrop" />
        <DialogContent class="dialog" initialFocus=".dialog-form input">
          <div class="dialog-head">
            <DialogTitle class="dialog-title">Invite</DialogTitle>
            <DialogClose class="dialog-close" aria-label="Close">
              ×
            </DialogClose>
          </div>
          <form class="dialog-form" onSubmit={invite}>
            <TextField label="Name" value={name()} onChange={setName} />
            <TextField label="Email" value={email()} onChange={setEmail} />
            <Button type="submit" class="strong dialog-submit" data-primary="">
              Send invite
            </Button>
            <p class="hint">They set up two-step sign-in when they accept</p>
          </form>
        </DialogContent>
      </Dialog>
    </main>
  )
}
