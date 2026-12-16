import { cornerMenu } from "../corner-menu/corner-menu"
import { render } from "@solidjs/web"
import { Fabricator } from "./fabricator"
import "../styles.css"
import "./fabricator.css"

render(() => <Fabricator />, document.getElementById("root")!)
cornerMenu()
