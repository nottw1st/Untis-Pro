export type Theme = 'system' | 'light' | 'dark'

export type Appearance = { theme: Theme; glass: boolean }

const storageKey = 'untis-pro.appearance.v1'
const defaults: Appearance = { theme: 'system', glass: true }
export const systemDarkQuery = '(prefers-color-scheme: dark)'

export function readAppearance(): Appearance {
  try {
    const saved = JSON.parse(localStorage.getItem(storageKey) ?? 'null')
    return {
      theme: saved?.theme === 'light' || saved?.theme === 'dark' ? saved.theme : defaults.theme,
      glass: typeof saved?.glass === 'boolean' ? saved.glass : defaults.glass
    }
  } catch {
    return defaults
  }
}

export function applyAppearance(appearance: Appearance, systemDark: boolean) {
  const theme = appearance.theme === 'system' ? (systemDark ? 'dark' : 'light') : appearance.theme
  document.documentElement.dataset.theme = theme
  document.documentElement.dataset.glass = appearance.glass ? 'on' : 'off'
  document.querySelector('meta[name="theme-color"]')?.setAttribute('content', theme === 'dark' ? '#101019' : '#f5f2fb')
}

export function saveAppearance(appearance: Appearance) {
  try {
    localStorage.setItem(storageKey, JSON.stringify(appearance))
  } catch {
    // The chosen appearance still applies during this visit.
  }
}
