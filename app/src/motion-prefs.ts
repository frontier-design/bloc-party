const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)")

const easeOut = (ms: number) => ({
  duration: reducedMotion.matches ? 0 : ms / 1000,
  ease: "easeOut" as const,
})

const pause = (ms: number) =>
  new Promise<void>((resolve) => setTimeout(resolve, reducedMotion.matches ? 0 : ms))

export { easeOut, pause, reducedMotion }
