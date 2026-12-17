import { For, Show } from "solid-js"

// Questions still open on each screen, shown beside the phone during walkthroughs.
const QUESTIONS = {
  landing: [
    "What is support a cause? What is this exactly and what is the purpose of it?",
    "Are there other benefits when they sign up for a bloc? Is there any other reason other than I want to support the team and be seen in this stadium?",
    "Is there another reason people should sign up other than the fact that they wanna buy a bloc?",
  ],
  spot: [
    "Can you get an area of blocs rather than one? If you have a bloc can you have more than 1 per wall/venue?",
  ],
  held: [
    "Do we let people keep a bloc for longer than the hold? We thought about a mechanic where it keeps a bloc for you for a span of time or until someone else makes an offer for it.",
  ],
  business: ["How does the conflict of interest work, is this supposed to feel like backing the venue or joining a club?"],
}

export type QuestionScreen = keyof typeof QUESTIONS

export function OpenQuestions(props: { screen: QuestionScreen | null }) {
  return (
    <Show when={props.screen} keyed>
      {(screen) => (
        <aside class="open-questions" aria-label="Open questions">
          <For each={QUESTIONS[screen]}>
            {(q, i) => <p style={{ "--i": i() }}>{q}</p>}
          </For>
        </aside>
      )}
    </Show>
  )
}
