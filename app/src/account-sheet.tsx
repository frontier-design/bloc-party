import { Button } from "@ui-sdk/solid/button"
import { Dialog, DialogClose, DialogContent, DialogDescription, DialogTitle } from "@ui-sdk/solid/dialog"
import { Field, FieldLabel } from "@ui-sdk/solid/field"
import { Input } from "@ui-sdk/solid/input"
import { animate } from "motion"
import { createSignal, flush, onCleanup, Show } from "solid-js"
import { easeOut, pause, reducedMotion } from "./motion-prefs"

// Test values for the autofill shortcut.
const SAMPLE = { email: "you@northsidecoffee.ca", password: "bloc-party-test" }

// Full-screen sheet inside the phone: sign in to save progress or to pay.
function AccountSheet(props: {
  open: boolean
  onOpenChange: (open: boolean) => void
  onDone: () => void
  /** Offered when leaving the booking: drop everything instead of saving. */
  onDiscard?: () => void
}) {
  const [email, setEmail] = createSignal("")
  const [password, setPassword] = createSignal("")
  const [signingIn, setSigningIn] = createSignal(false)
  let content: HTMLElement | undefined
  let ring: SVGCircleElement | undefined
  let tick: SVGPathElement | undefined
  const valid = () => /.+@.+\..+/.test(email()) && password().length >= 8

  // The sheet rises from the bottom of the screen and drops back down.
  // ui-sdk waits for an exit animation started in the same task as the close.
  const openChange = (open: boolean) => {
    if (!open && content) animate(content, { y: "100%" }, easeOut(250))
    props.onOpenChange(open)
  }
  const mounted = (el: HTMLElement) => {
    content = el
    animate(el, { y: ["100%", "0%"] }, easeOut(300))
  }
  // Signed in: a ring spins like it's loading, closes, a tick draws in, then the sheet drops away.
  const done = async () => {
    if (signingIn()) return
    setSigningIn(true)
    flush()
    content?.scrollTo({ top: 0 })
    if (ring && tick) {
      const spin = { duration: reducedMotion.matches ? 0 : 0.6, ease: "linear" as const }
      await animate(ring, { pathLength: [0.25, 0.25], pathOffset: [0, 1] }, { ...spin, repeat: 1 })
      await animate(ring, { pathLength: [0.25, 1], pathOffset: [0, 0] }, easeOut(300))
      await animate(tick, { pathLength: [0, 1] }, easeOut(300))
      await pause(400)
    }
    if (content) animate(content, { y: "100%" }, easeOut(250))
    props.onDone()
    setSigningIn(false)
  }

  const autofill = (event: KeyboardEvent) => {
    if (!props.open || !(event.metaKey || event.ctrlKey) || !event.shiftKey || event.key !== "Enter") return
    event.preventDefault()
    setEmail(SAMPLE.email)
    setPassword(SAMPLE.password)
  }
  document.addEventListener("keydown", autofill)
  onCleanup(() => document.removeEventListener("keydown", autofill))

  return (
    <Dialog modal="trap-focus" open={props.open} onOpenChange={openChange}>
      <DialogContent inline ref={mounted} class="sheet">
        <Show when={signingIn()}>
          <div class="sheet-success" role="status">
            <svg class="success-mark" viewBox="0 0 64 64" aria-hidden="true">
              <circle ref={ring} cx="32" cy="32" r="28" pathLength="1" stroke-dasharray="0 1" />
              <path ref={tick} d="M20 33l8 8 16-17" pathLength="1" stroke-dasharray="0 1" />
            </svg>
            <span class="visually-hidden">Signing you in</span>
          </div>
        </Show>
        <DialogClose class="sheet-close">Close</DialogClose>
        <div class="stack gap-6">
          <DialogTitle class="sheet-title">Save your bloc</DialogTitle>
          <DialogDescription class="hint">Log in or create an account to save your progress and pay.</DialogDescription>
        </div>
        <div class="stack gap-12">
          <Button class="continue" onClick={done}>
            Continue with Google
          </Button>
          <Button class="continue" onClick={done}>
            Continue with Apple
          </Button>
        </div>
        <p class="or hint">or</p>
        <form
          class="stack gap-12"
          onSubmit={(event) => {
            event.preventDefault()
            if (valid()) done()
          }}
        >
          <Field class="field">
            <FieldLabel>Email</FieldLabel>
            <Input
              class="text-input"
              type="email"
              placeholder="you@yourshop.ca"
              autocomplete="email"
              value={email()}
              onValueChange={setEmail}
            />
          </Field>
          <Field class="field">
            <FieldLabel>Password</FieldLabel>
            <Input
              class="text-input"
              type="password"
              autocomplete="current-password"
              value={password()}
              onValueChange={setPassword}
            />
          </Field>
          <Button type="submit" class="continue strong" disabled={!valid()} focusableWhenDisabled>
            Continue
          </Button>
        </form>
        <p class="center">
          New here? <button class="link-button">Create an account</button>
        </p>
        <Show when={props.onDiscard}>
          {(discard) => (
            <Button
              class="continue"
              onClick={() => {
                if (content) animate(content, { y: "100%" }, easeOut(250))
                discard()()
              }}
            >
              Discard
            </Button>
          )}
        </Show>
      </DialogContent>
    </Dialog>
  )
}

export { AccountSheet }
