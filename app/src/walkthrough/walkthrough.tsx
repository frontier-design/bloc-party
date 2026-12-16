import { Button } from '@ui-sdk/solid/button'
import { createSignal, onSettled, Show } from 'solid-js'
import { Minimap, Stage, type Script } from './engine'
import './walkthrough.css'

type Props = {
  script: Script
  /** The flow chart's drawing, copied for the minimap. */
  world: HTMLElement
  node: (id: string) => { id: string; x: number; y: number }
  /** The flow's selected node; the walkthrough opens on its step. */
  start?: string
  onExit: () => void
}

// Steps through a script over the page: Next plays the next step, Skip finishes it instantly,
// Back plays the one before it again, Play runs the rest. Arrow keys step, Escape leaves.
export function Walkthrough(props: Props) {
  const steps = props.script.steps
  // Plain state for the async work, since a signal reads its old value until the next flush;
  // each change is copied into the signals the view reads.
  const now = { done: 0, busy: false, playing: false }
  const [view, setView] = createSignal({ ...now })
  const set = (change: Partial<typeof now>) => { Object.assign(now, change); setView({ ...now }) }
  const [failed, setFailed] = createSignal('')
  let stageEl!: HTMLDivElement, mapEl!: HTMLDivElement, stage: Stage, minimap: Minimap
  // Starting new work makes any step still running give up at its next check.
  let run = 0

  const play = async (i: number, fast: boolean) => {
    const step = steps[i]
    if (step.node) minimap.focus(props.node(step.node), fast)
    stage.fast = fast
    try { await step.run(stage.ctx()) }
    // A click in a page moves the keyboard into it; take it back so the arrow keys and Escape work.
    finally { if (document.activeElement instanceof HTMLIFrameElement) document.activeElement.blur() }
  }
  const guard = async (work: (id: number) => Promise<void>) => {
    const id = ++run
    set({ busy: true })
    setFailed('')
    try { await work(id) } catch (error) { if (id === run) { setFailed(String((error as Error).message ?? error)); set({ playing: false }) } }
    finally { if (id === run) set({ busy: false }) }
  }
  const advance = (fast: boolean) => guard(async (id) => {
    if (now.done >= steps.length) return
    await play(now.done, fast)
    if (id === run) set({ done: now.done + 1 })
  })
  const next = () => advance(false)
  // A running step finishes at once; otherwise the next one runs with no motion.
  const skip = () => { if (now.busy) stage.fast = true; else advance(true) }
  // Opens on step `i`: its pages are set up directly, out of sight, and then it plays.
  const jump = (i: number) => {
    set({ playing: false })
    return guard(async (id) => {
      stage.reset()
      props.script.reset?.()
      set({ done: i })
      stageEl.dataset.replaying = ''
      try {
        stage.fast = true
        const from = steps[i].from
        // A step that can't set itself up falls back to running the ones before it.
        if (from) await from(stage.ctx())
        else for (let j = 0; j < i && id === run; j++) await play(j, true)
      } finally { if (id === run) delete stageEl.dataset.replaying }
      if (id !== run) return
      await play(i, false)
      if (id === run) set({ done: i + 1 })
    })
  }
  const back = () => { if (now.done > 1) jump(now.done - 2) }
  const toggle = async () => {
    if (now.playing) return set({ playing: false })
    set({ playing: true })
    while (now.playing && now.done < steps.length) {
      await next()
      if (now.playing && now.done < steps.length) await new Promise((r) => setTimeout(r, 700))
    }
    set({ playing: false })
  }
  const keys = (e: KeyboardEvent) => {
    if (e.key === 'Escape') props.onExit()
    else if (e.key === 'ArrowRight' && !now.busy) next()
    else if (e.key === 'ArrowLeft' && !now.busy) back()
  }

  onSettled(() => {
    stage = new Stage(stageEl)
    minimap = new Minimap(mapEl, props.world)
    addEventListener('keydown', keys)
    // Open on the step for the flow's selected node, or the first one.
    const at = steps.findIndex((s) => s.node === props.start)
    jump(Math.max(0, at))
    return () => { run++; stage.destroy(); removeEventListener('keydown', keys) }
  })

  const step = () => steps[Math.min(steps.length - 1, Math.max(0, view().done - (view().busy ? 0 : 1)))]
  // A white wash over the toolbar and chart holds the minimap and a browser window; clicking the
  // wash leaves (around a phone, the bare window counts as wash). The controls take the place of the
  // flow's own bottom bar.
  const outside = (e: MouseEvent) => e.target === e.currentTarget || (stageEl.dataset.device === 'phone' && (e.target === stageEl || e.target === stageEl.parentElement))
  return <div class="walkthrough"><div class="wt-overlay" onClick={(e) => { if (outside(e)) props.onExit() }}>
    <div class="wt-minimap" ref={mapEl} aria-hidden="true" />
    <section class="wt-window" aria-label={`Walkthrough: ${props.script.title}`} aria-busy={view().busy ? "true" : "false"}>
    <Button class="wt-close" aria-label="Exit walkthrough" onClick={() => props.onExit()}>×</Button>
    <div class="wt-stage" ref={stageEl} />
    </section></div>
    <footer>
      <span aria-live="polite"><span class="wt-count">{Math.min(steps.length, view().done + (view().busy ? 1 : 0))} / {steps.length}</span> {step().title}<Show when={failed()}><span class="wt-failed"> · {failed()}</span></Show></span>
      <div>
        <Button disabled={view().busy || view().done <= 1} onClick={back}>Back</Button>
        <Button disabled={view().done >= steps.length && !view().playing} onClick={toggle}>{view().playing ? 'Pause' : 'Play'}</Button>
        <Button disabled={view().done >= steps.length} onClick={skip}>Skip</Button>
        <Button class="flow-next" disabled={view().busy || view().done >= steps.length} onClick={next}>Next →</Button>
      </div>
    </footer>
  </div>
}
