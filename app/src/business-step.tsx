import { Button } from "@ui-sdk/solid/button"
import { Field, FieldLabel } from "@ui-sdk/solid/field"
import { Input } from "@ui-sdk/solid/input"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@ui-sdk/solid/select"
import { animate, stagger } from "motion"
import { createSignal, For, onCleanup, Show } from "solid-js"
import { closeFold, openFold } from "./folds"
import { easeOut } from "./motion-prefs"

const CATEGORIES = [
  "Restaurant & food",
  "Cafe & bakery",
  "Retail",
  "Fitness",
  "Health & beauty",
  "Professional services",
  "Entertainment",
]

const MAX_MB = 5
const CAPTION_MAX = 40
const LOGO_TYPES = ["image/png", "image/svg+xml", "image/jpeg"]

const SAMPLE = {
  legal: "Northside Coffee Inc.",
  trading: "Northside Coffee",
  number: "123456789",
  website: "northsidecoffee.ca",
  address: "123 Queen St W, Toronto, M5H 2M9",
  category: "Cafe & bakery",
  caption: "northsidecoffee.ca",
}

// A plain stand-in logo for the autofill shortcut.
const sampleLogo = `data:image/svg+xml,${encodeURIComponent(
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 200 80"><rect x="1" y="1" width="198" height="78" fill="#fff" stroke="#000" stroke-width="2"/><text x="100" y="50" font-family="system-ui,sans-serif" font-size="22" font-weight="700" text-anchor="middle">NORTHSIDE</text></svg>`,
)}`

type Business = {
  legal: string
  trading: string
  number: string
  website: string
  address: string
  category: string
  logo: { name: string; url: string }
  caption: string
}

// Step 3 of booking: business details, then the logo that goes on the bloc.
// Coming back from Review, it opens on the logo with everything filled in.
function BusinessStep(props: {
  blocName: string
  initial?: Business
  onContinue: (business: Business) => void
  onSave: () => void
}) {
  const init = props.initial
  const [legal, setLegal] = createSignal(init?.legal ?? "")
  const [trading, setTrading] = createSignal(init?.trading ?? "")
  const [number, setNumber] = createSignal(init?.number ?? "")
  const [website, setWebsite] = createSignal(init?.website ?? "")
  const [address, setAddress] = createSignal(init?.address ?? "")
  const [category, setCategory] = createSignal<string | null>(init?.category ?? null)
  const [detailsDone, setDetailsDone] = createSignal(Boolean(init))
  const [logo, setLogo] = createSignal<{ name: string; url: string } | null>(init?.logo ?? null)
  const [logoError, setLogoError] = createSignal("")
  const [caption, setCaption] = createSignal(init?.caption ?? "")
  let detailsFold!: HTMLDivElement
  let logoFold!: HTMLDivElement

  const detailsValid = () =>
    legal().trim() !== "" &&
    trading().trim() !== "" &&
    number().length === 9 &&
    address().trim() !== "" &&
    category() !== null
  const ready = () => (detailsDone() ? logo() !== null : detailsValid())

  // Details fold into their header, then the logo section opens and its parts stagger in.
  const toLogo = async () => {
    await closeFold(detailsFold)
    setDetailsDone(true)
    const parts = [...logoFold.querySelectorAll<HTMLElement>(".step-body > *")]
    for (const el of parts) el.style.opacity = "0"
    await openFold(logoFold)
    animate(parts, { opacity: [0, 1], y: [12, 0] }, { ...easeOut(250), delay: stagger(0.06) })
  }

  const finish = () =>
    props.onContinue({
      legal: legal().trim(),
      trading: trading().trim(),
      number: number(),
      website: website().trim(),
      address: address().trim(),
      category: category()!,
      logo: logo()!,
      caption: caption().trim(),
    })

  const editDetails = async () => {
    setDetailsDone(false)
    await closeFold(logoFold)
    await openFold(detailsFold)
  }

  const takeFile = (file: File | undefined) => {
    if (!file) return
    if (!LOGO_TYPES.includes(file.type)) return setLogoError("Use a PNG, SVG or JPG")
    if (file.size > MAX_MB * 1024 * 1024) return setLogoError(`Max ${MAX_MB} MB`)
    setLogoError("")
    const old = logo()
    if (old?.url.startsWith("blob:")) URL.revokeObjectURL(old.url)
    setLogo({ name: file.name, url: URL.createObjectURL(file) })
  }

  // Cmd/Ctrl+Shift+Enter fills whichever section is open.
  const autofill = (event: KeyboardEvent) => {
    if (!(event.metaKey || event.ctrlKey) || !event.shiftKey || event.key !== "Enter") return
    event.preventDefault()
    if (!detailsDone()) {
      setLegal(SAMPLE.legal)
      setTrading(SAMPLE.trading)
      setNumber(SAMPLE.number)
      setWebsite(SAMPLE.website)
      setAddress(SAMPLE.address)
      setCategory(SAMPLE.category)
    } else {
      setLogoError("")
      setLogo({ name: "northside-logo.svg", url: sampleLogo })
      setCaption(SAMPLE.caption)
    }
  }
  document.addEventListener("keydown", autofill)
  onCleanup(() => document.removeEventListener("keydown", autofill))

  return (
    <>
      <section class="step-card business-section" aria-labelledby="details-title">
        <div class="step-head">
          <span class="step-num">1</span>
          <span class="venue-bar-text">
            <h2 id="details-title" class="step-title">
              Business details
            </h2>
            <Show when={detailsDone()}>
              <span class="hint">
                {trading()} · {category()}
              </span>
            </Show>
          </span>
          <Show when={detailsDone()}>
            <Button class="text-button" onClick={editDetails}>
              Edit
            </Button>
          </Show>
        </div>
        <div
          ref={(el) => {
            detailsFold = el
            if (init) el.style.height = "0px"
          }}
          class="step-fold"
          inert={detailsDone()}
        >
          <div class="step-body">
            <Field class="field">
              <FieldLabel>Legal business name</FieldLabel>
              <Input
                class="text-input"
                placeholder="Northside Coffee Inc."
                autocomplete="organization"
                value={legal()}
                onValueChange={setLegal}
              />
            </Field>
            <Field class="field">
              <FieldLabel>Name on your storefront</FieldLabel>
              <Input class="text-input" placeholder="Northside Coffee" value={trading()} onValueChange={setTrading} />
            </Field>
            <div class="field-row">
              <Field class="field">
                <FieldLabel>Business number</FieldLabel>
                <Input
                  class="text-input"
                  placeholder="9 digits"
                  inputmode="numeric"
                  maxlength={9}
                  value={number()}
                  onValueChange={(value) => setNumber(value.replace(/\D/g, "").slice(0, 9))}
                />
              </Field>
              <Field class="field">
                <FieldLabel>Website</FieldLabel>
                <Input
                  class="text-input"
                  placeholder="yourshop.ca"
                  autocomplete="url"
                  value={website()}
                  onValueChange={setWebsite}
                />
              </Field>
            </div>
            <Field class="field">
              <FieldLabel>Business address</FieldLabel>
              <Input
                class="text-input"
                placeholder="Street, city, postal code"
                autocomplete="street-address"
                value={address()}
                onValueChange={setAddress}
              />
            </Field>
            <Field class="field divided">
              <FieldLabel>What kind of business?</FieldLabel>
              <Select
                items={CATEGORIES}
                placeholder="Select a category"
                value={category()}
                onValueChange={(next) => setCategory(next)}
              >
                <SelectTrigger class="select-trigger">
                  <SelectValue />
                  <svg class="icon" viewBox="0 0 24 24" aria-hidden="true">
                    <path d="m6 9 6 6 6-6" />
                  </svg>
                </SelectTrigger>
                <SelectContent class="select-content" sideOffset={-1}>
                  <For each={CATEGORIES}>
                    {(item) => (
                      <SelectItem class="select-item" value={item}>
                        {item}
                      </SelectItem>
                    )}
                  </For>
                </SelectContent>
              </Select>
            </Field>
          </div>
        </div>
      </section>

      <section class="step-card business-section" aria-labelledby="logo-title">
        <div class="step-head">
          <span class="step-num">2</span>
          <span class="venue-bar-text">
            <h2 id="logo-title" class="step-title">
              Your logo
            </h2>
            <Show when={!detailsDone()}>
              <span class="hint">Add your business details first</span>
            </Show>
          </span>
        </div>
        <div
          ref={(el) => {
            logoFold = el
            if (!init) el.style.height = "0px"
          }}
          class="step-fold"
          inert={!detailsDone()}
        >
          <div class="step-body">
            <div class="stack gap-6">
              <label
                class="dropzone"
                onDragOver={(event) => event.preventDefault()}
                onDrop={(event) => {
                  event.preventDefault()
                  takeFile(event.dataTransfer?.files[0])
                }}
              >
                <input
                  class="visually-hidden"
                  type="file"
                  accept={LOGO_TYPES.join(",")}
                  onChange={(event) => {
                    takeFile(event.currentTarget.files?.[0])
                    event.currentTarget.value = ""
                  }}
                />
                <strong>{logo()?.name ?? "Tap to upload or drag a file"}</strong>
                <span class="hint">{logoError() || `PNG, SVG or JPG · max ${MAX_MB} MB`}</span>
              </label>
              <p class="hint">
                Don't have a logo? <button class="link-button">Use the logo maker</button>
              </p>
            </div>
            <div class="stack gap-6">
              <span class="field-label">Preview on your bloc</span>
              <div class={["logo-preview", { "x-box": !logo() }]}>
                <Show
                  when={logo()}
                  fallback={<span class="preview-label">Your logo on Bloc {props.blocName}</span>}
                >
                  {(l) => (
                    <>
                      <img src={l().url} alt={`Your logo on Bloc ${props.blocName}`} />
                      <Show when={caption()}>
                        <span class="preview-caption">{caption()}</span>
                      </Show>
                    </>
                  )}
                </Show>
              </div>
            </div>
            <Field class="field">
              <FieldLabel>Website or address under your mark (optional)</FieldLabel>
              <Input
                class="text-input"
                placeholder="yourshop.ca · 123 Queen St"
                maxlength={CAPTION_MAX}
                value={caption()}
                onValueChange={setCaption}
              />
              <span class="hint counter">
                {caption().length} / {CAPTION_MAX} characters
              </span>
            </Field>
          </div>
        </div>
      </section>

      <Button
        class="continue business-section"
        disabled={!ready()}
        focusableWhenDisabled
        onClick={() => {
          if (!detailsDone()) toLogo()
          else finish()
        }}
      >
        Continue
      </Button>
      <button class="link-button center business-section" onClick={props.onSave}>
        Save and continue later
      </button>
    </>
  )
}

export { BusinessStep, type Business }
