import { createSignal } from "solid-js"

// Whether the person has signed in; any step can read it.
const [signedIn, setSignedIn] = createSignal(false)

export { setSignedIn, signedIn }
