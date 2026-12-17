import {
  Accordion,
  AccordionHeader,
  AccordionItem,
  AccordionPanel,
  AccordionTrigger,
} from "@ui-sdk/solid/accordion"
import { Button } from "@ui-sdk/solid/button"
import { For, Show } from "solid-js"
import { LogoWall } from "./logo-wall"

const HOW = [
  { title: "Pick your bloc + term", text: "Choose a bloc on the wall and a term." },
  { title: "Add your business + logo", text: "Tell us who you are, upload your logo." },
  { title: "Venue approves, we install", text: "You're charged only once it's approved." },
]

const FAQ = [
  {
    q: "What is Blocparty?",
    a: "A way to put your business's logo on a wall at a stadium or venue near you.",
  },
  {
    q: "How long does a term last?",
    a: "Each venue sets its own terms, usually Full season, Annual or Three years. Your term starts on the venue's next install day after approval.",
  },
  {
    q: "What if my bloc isn't approved?",
    a: "The venue reviews your logo within 5 business days. If it isn't approved, your payment is released and you're never charged.",
  },
  { q: "Can I have multiple blocs?", a: "Yes. Book each one on its own, at the same venue or another." },
]

// The rest of the landing page, under the venue search.
function LandingInfo(props: { onSignUp: () => void; onFind: () => void; perks?: string[] }) {
  return (
    <>
      <div class="placeholder-img x-box hero landing-section">
        <span class="preview-label">Hero — photo of the wall / blocs</span>
      </div>
      <div class="hero-actions landing-section">
        <Button class="strong" onClick={props.onSignUp}>
          SIGN UP
        </Button>
        <Button class="strong" onClick={props.onFind}>
          Join the party
        </Button>
      </div>

      <Show when={props.perks?.length}>
        <hr class="rule landing-section" />
        <section class="stack gap-16 landing-section" aria-labelledby="perks-title">
          <h2 id="perks-title" class="landing-title">
            Perks
          </h2>
          <ul class="perks">
            <For each={props.perks}>{(perk) => <li>{perk}</li>}</For>
          </ul>
        </section>
      </Show>

      <hr class="rule landing-section" />

      <section class="stack landing-section pitch">
        <h2 class="pitch-title">Put your business on the Blocparty wall</h2>
        <p class="pitch-text">One bloc. Your logo. On the wall your neighbours walk past every game day.</p>
      </section>

      <hr class="rule landing-section" />

      <section class="stack gap-16 landing-section" aria-labelledby="how-title">
        <h2 id="how-title" class="landing-title">
          How does this work?
        </h2>
        <ol class="how-steps">
          <For each={HOW}>
            {(step, i) => (
              <li>
                <span class="step-num">{i() + 1}</span>
                <span class="stack">
                  <strong>{step.title}</strong>
                  <span class="hint">{step.text}</span>
                </span>
              </li>
            )}
          </For>
        </ol>
        <div class="placeholder-img x-box how-graphic">
          <span class="preview-label">Graphic — how it works</span>
        </div>
      </section>

      <hr class="rule landing-section" />

      <LogoWall />

      <hr class="rule landing-section" />

      <section class="stack gap-16 landing-section" aria-labelledby="faq-title">
        <h2 id="faq-title" class="landing-title">
          FAQ
        </h2>
        <Accordion class="faq">
          <For each={FAQ}>
            {(item) => (
              <AccordionItem value={item.q} class="faq-item">
                <AccordionHeader class="faq-header">
                  <AccordionTrigger class="faq-trigger">
                    {item.q}
                    <span class="faq-toggle hint" aria-hidden="true" />
                  </AccordionTrigger>
                </AccordionHeader>
                <AccordionPanel class="faq-panel">
                  <p class="hint">{item.a}</p>
                </AccordionPanel>
              </AccordionItem>
            )}
          </For>
        </Accordion>
      </section>

      <section class="step-card pad stack gap-6 landing-section" aria-labelledby="questions-title">
        <h2 id="questions-title" class="step-title">
          Still have questions?
        </h2>
        <p class="hint">Contact us · hello@blocparty.ca</p>
      </section>

      <Button class="continue strong landing-section" onClick={props.onSignUp}>
        SIGN UP
      </Button>

      <footer class="site-footer hint landing-section">
        © Blocparty · <button class="link-button">Terms</button> · <button class="link-button">Privacy</button>
      </footer>
    </>
  )
}

export { LandingInfo }
