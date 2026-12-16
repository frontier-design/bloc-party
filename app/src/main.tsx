import { cornerMenu } from "./corner-menu/corner-menu"
import { render } from "@solidjs/web"
import { createAgent } from "@ui-sdk/solid/agent"
import { App } from "./app"
import "./styles.css"

if (import.meta.env.DEV) {
  Object.assign(window, { __agent: createAgent() })
}

render(() => <App />, document.getElementById("root")!)
cornerMenu()
