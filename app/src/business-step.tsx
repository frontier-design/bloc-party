import { Button } from "@ui-sdk/solid/button"
import { Field, FieldLabel } from "@ui-sdk/solid/field"
import { Input } from "@ui-sdk/solid/input"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@ui-sdk/solid/select"
import { animate, stagger } from "motion"
import { createSignal, For, onCleanup, Show } from "solid-js"
import { closeFold, openFold } from "./folds"
import { easeOut } from "./motion-prefs"
import { SaveButton } from "./save-button"

const CATEGORIES = [
  "Restaurant & food",
  "Cafe & bakery",
  "Retail",
  "Fitness",
  "Health & beauty",
  "Professional services",
  "Entertainment",
]
// Picking it opens a card for a category not on the list.
const OTHER = "Other…"
// What this venue won't take, shown beside a write-in category. Mock until venues set their own.
const NOT_ACCEPTED = ["Cannabis", "Vape shops", "Gambling"]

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

// Stands in when a link opens a step that needs business details nobody has typed.
const sampleBusiness: Business = { ...SAMPLE, logo: { name: "northside-logo.svg", url: sampleLogo } }


type Details = Omit<Business, "logo" | "caption">
type LogoDetails = Pick<Business, "logo" | "caption">

const isAutofill = (event: KeyboardEvent) =>
  (event.metaKey || event.ctrlKey) && event.shiftKey && event.key === "Enter"

// The business details form's state, filled in when coming back to it.
function createDetails(init?: Partial<Details> | null) {
  const [legal, setLegal] = createSignal(init?.legal ?? "")
  const [trading, setTrading] = createSignal(init?.trading ?? "")
  const [number, setNumber] = createSignal(init?.number ?? "")
  const [website, setWebsite] = createSignal(init?.website ?? "")
  const [address, setAddress] = createSignal(init?.address ?? "")
  // A listed category, or Other… with the business's own written in.
  const listed = (c?: string | null) => !c || CATEGORIES.includes(c)
  const [picked, setPicked] = createSignal<string | null>(listed(init?.category) ? (init?.category ?? null) : OTHER)
  const [other, setOther] = createSignal(listed(init?.category) ? "" : init!.category!)
  const category = () => (picked() === OTHER ? other().trim() || null : picked())
  const setCategory = (c: string) => (listed(c) ? setPicked(c) : (setPicked(OTHER), setOther(c)))
  const valid = () =>
    legal().trim() !== "" && trading().trim() !== "" && number().length === 9 && address().trim() !== "" && category() !== null
  const value = (): Details => ({
    legal: legal().trim(),
    trading: trading().trim(),
    number: number(),
    website: website().trim(),
    address: address().trim(),
    category: category()!,
  })
  const fill = () => {
    setLegal(SAMPLE.legal)
    setTrading(SAMPLE.trading)
    setNumber(SAMPLE.number)
    setWebsite(SAMPLE.website)
    setAddress(SAMPLE.address)
    setCategory(SAMPLE.category)
  }
  return {
    legal, setLegal, trading, setTrading, number, setNumber, website, setWebsite,
    address, setAddress, category, setCategory, picked, setPicked, other, setOther, valid, value, fill,
  }
}

// The logo and the line under it.
function createLogoForm(init?: Partial<LogoDetails> | null) {
  const [logo, setLogo] = createSignal<{ name: string; url: string } | null>(init?.logo ?? null)
  const [error, setError] = createSignal("")
  const [caption, setCaption] = createSignal(init?.caption ?? "")
  const takeFile = (file: File | undefined) => {
    if (!file) return
    if (!LOGO_TYPES.includes(file.type)) return setError("Use a PNG, SVG or JPG")
    if (file.size > MAX_MB * 1024 * 1024) return setError(`Max ${MAX_MB} MB`)
    setError("")
    const old = logo()
    if (old?.url.startsWith("blob:")) URL.revokeObjectURL(old.url)
    setLogo({ name: file.name, url: URL.createObjectURL(file) })
  }
  const value = (): LogoDetails => ({ logo: logo()!, caption: caption().trim() })
  const fill = () => {
    setError("")
    setLogo({ name: "northside-logo.svg", url: sampleLogo })
    setCaption(SAMPLE.caption)
  }
  return { logo, error, caption, setCaption, takeFile, value, fill }
}

function DetailsFields(props: { details: ReturnType<typeof createDetails> }) {
  const d = props.details
  return (
    <>
      <Field class="field">
        <FieldLabel>Legal business name</FieldLabel>
        <Input
          class="text-input"
          placeholder="Northside Coffee Inc."
          autocomplete="organization"
          value={d.legal()}
          onValueChange={d.setLegal}
        />
      </Field>
      <Field class="field">
        <FieldLabel>Name on your storefront</FieldLabel>
        <Input class="text-input" placeholder="Northside Coffee" value={d.trading()} onValueChange={d.setTrading} />
      </Field>
      <div class="field-row">
        <Field class="field">
          <FieldLabel>Business number</FieldLabel>
          <Input
            class="text-input"
            placeholder="9 digits"
            inputmode="numeric"
            maxlength={9}
            value={d.number()}
            onValueChange={(value) => d.setNumber(value.replace(/\D/g, "").slice(0, 9))}
          />
        </Field>
        <Field class="field">
          <FieldLabel>Website</FieldLabel>
          <Input
            class="text-input"
            placeholder="yourshop.ca"
            autocomplete="url"
            value={d.website()}
            onValueChange={d.setWebsite}
          />
        </Field>
      </div>
      <Field class="field">
        <FieldLabel>Business address</FieldLabel>
        <Input
          class="text-input"
          placeholder="Street, city, postal code"
          autocomplete="street-address"
          value={d.address()}
          onValueChange={d.setAddress}
        />
      </Field>
      <Field class="field divided">
        <FieldLabel>What kind of business?</FieldLabel>
        <Select
          items={[...CATEGORIES, OTHER]}
          placeholder="Select a category"
          value={d.picked()}
          onValueChange={(next) => d.setPicked(next)}
        >
          <SelectTrigger class="select-trigger">
            <SelectValue />
            <svg class="icon" viewBox="0 0 24 24" aria-hidden="true">
              <path d="m6 9 6 6 6-6" />
            </svg>
          </SelectTrigger>
          <SelectContent class="select-content" sideOffset={-1}>
            <For each={[...CATEGORIES, OTHER]}>
              {(item) => (
                <SelectItem class="select-item" value={item}>
                  {item}
                </SelectItem>
              )}
            </For>
          </SelectContent>
        </Select>
        <Show when={d.picked() === OTHER}>
          <div class="other-fold" ref={(el) => queueMicrotask(() => openFold(el))}>
            <div class="other-card">
              <p>These categories are not being accepted at the Venue</p>
              <ul>
                <For each={NOT_ACCEPTED}>{(c) => <li>{c}</li>}</For>
              </ul>
              <Input
                class="text-input"
                aria-label="Your category"
                placeholder="Your category"
                value={d.other()}
                onValueChange={d.setOther}
              />
            </div>
          </div>
        </Show>
      </Field>
    </>
  )
}

function LogoFields(props: { logoForm: ReturnType<typeof createLogoForm>; previewLabel: string }) {
  const m = props.logoForm
  return (
    <>
      <div class="stack gap-6">
        <label
          class="dropzone"
          onDragOver={(event) => event.preventDefault()}
          onDrop={(event) => {
            event.preventDefault()
            m.takeFile(event.dataTransfer?.files[0])
          }}
        >
          <input
            class="visually-hidden"
            type="file"
            accept={LOGO_TYPES.join(",")}
            onChange={(event) => {
              m.takeFile(event.currentTarget.files?.[0])
              event.currentTarget.value = ""
            }}
          />
          <strong>{m.logo()?.name ?? "Tap to upload or drag a file"}</strong>
          <span class="hint">{m.error() || `PNG, SVG or JPG · max ${MAX_MB} MB`}</span>
        </label>
        <p class="hint">
          Don't have a logo? <button class="link-button">Use the logo maker</button>
        </p>
      </div>
      <div class="stack gap-6">
        <span class="field-label">Preview on your bloc</span>
        <div class={["logo-preview", { "x-box": !m.logo() }]}>
          <Show
            when={m.logo()}
            fallback={<span class="preview-label">{props.previewLabel}</span>}
          >
            {(l) => (
              <>
                <img src={l().url} alt={props.previewLabel} />
                <Show when={m.caption()}>
                  <span class="preview-caption">{m.caption()}</span>
                </Show>
              </>
            )}
          </Show>
        </div>
      </div>
      <Field class="field">
        <FieldLabel>Website or address under your logo (optional)</FieldLabel>
        <Input
          class="text-input"
          placeholder="yourshop.ca · 123 Queen St"
          maxlength={CAPTION_MAX}
          value={m.caption()}
          onValueChange={m.setCaption}
        />
        <span class="hint counter">
          {m.caption().length} / {CAPTION_MAX} characters
        </span>
      </Field>
    </>
  )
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
  const details = createDetails(init)
  const logoForm = createLogoForm(init)
  const [detailsDone, setDetailsDone] = createSignal(Boolean(init))
  let detailsFold!: HTMLDivElement
  let logoFold!: HTMLDivElement

  const ready = () => (detailsDone() ? logoForm.logo() !== null : details.valid())

  // Details fold into their header, then the logo section opens and its parts stagger in.
  const toLogo = async () => {
    await closeFold(detailsFold)
    setDetailsDone(true)
    const parts = [...logoFold.querySelectorAll<HTMLElement>(".step-body > *")]
    for (const el of parts) el.style.opacity = "0"
    await openFold(logoFold)
    animate(parts, { opacity: [0, 1], y: [12, 0] }, { ...easeOut(250), delay: stagger(0.06) })
  }

  const finish = () => props.onContinue({ ...details.value(), ...logoForm.value() })

  const editDetails = async () => {
    setDetailsDone(false)
    await closeFold(logoFold)
    await openFold(detailsFold)
  }

  // Cmd/Ctrl+Shift+Enter fills whichever section is open.
  const autofill = (event: KeyboardEvent) => {
    if (!isAutofill(event)) return
    event.preventDefault()
    if (!detailsDone()) details.fill()
    else logoForm.fill()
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
                {details.trading()} · {details.category()}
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
            <DetailsFields details={details} />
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
            <LogoFields logoForm={logoForm} previewLabel={`Your logo on Bloc ${props.blocName}`} />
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
      <SaveButton class="business-section" onClick={props.onSave} />
    </>
  )
}

export {
  BusinessStep,
  createDetails,
  createLogoForm,
  DetailsFields,
  isAutofill,
  LogoFields,
  sampleBusiness,
  type Business,
  type Details,
  type LogoDetails,
}
