import { cornerMenu } from "../corner-menu/corner-menu"
import { render } from "@solidjs/web"
import { Dashboard } from "./dashboard"
import "./dashboard.css"

render(() => <Dashboard />, document.getElementById("root")!)
cornerMenu()
