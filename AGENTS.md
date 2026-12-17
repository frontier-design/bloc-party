# ui-sdk

Before using ui-sdk, follow the `ui-sdk` skill if it is installed and read `node_modules/@ui-sdk/solid/docs/llms.txt`.

When building a new component, also search `node_modules/@ui-sdk/solid/docs/core.md` by heading and read `node_modules/@ui-sdk/solid/docs/rendering.md`.

# What this repo is

A design prototype: it works out how Bloc Party flows for supporters, venues and fabricators. The code is disposable; vocabulary and user experience are what we're designing.

# Grilling and questions

- Grilling sessions (`/grill-me`, `/grill-with-docs` and the like) dig into vocabulary (what each thing is called, used the same way across screens and the flow) and user experience (who does what, when, and what they see). Tests and clean code architecture are out of scope unless the user brings them up.
- Copy frames a bloc as local support and pride: advertising words (ad, ad space, impressions, reach) stay out of the UI. Terms follow [GLOSSARY.md](GLOSSARY.md).
- Small changes (copy, styling, layout, removing something): just make them.
- Changes that alter how the system works or touch something crucial to it (a new step or state, who does what, money, a wall's or bloc's lifecycle, what a term means): grill first, asking about every unclear part before building.

## Agent skills

### Issue tracker

Specs and tickets are local markdown files under `.scratch/`. See `docs/agents/issue-tracker.md`.

### Triage labels

The five default roles, written as each ticket's `Status:` line. See `docs/agents/triage-labels.md`.

### Domain docs

Single-context: one `GLOSSARY.md` at the root and ADRs in `docs/adr/`, created as terms and decisions get settled. See `docs/agents/domain.md`.
