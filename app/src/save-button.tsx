import { signedIn } from "./session"

// Under each step's Continue: keeps the booking to finish later. Signed out, it asks to sign up first.
export function SaveButton(props: { class?: string; onClick: () => void }) {
  return (
    <a
      href="#"
      class={`save-link ${props.class ?? ""}`}
      onClick={(e) => {
        e.preventDefault()
        props.onClick()
      }}
    >
      {signedIn() ? "Save for later" : "Register to Save"}
    </a>
  )
}
