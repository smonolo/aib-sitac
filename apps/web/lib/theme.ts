export type ThemePreference = 'system' | 'light' | 'dark'
type ColorScheme = 'light' | 'dark'

const THEME_KEY = 'aib-sitac-theme'
const listeners = new Set<() => void>()

export function readThemePreference(): ThemePreference {
  if (typeof window === 'undefined') return 'system'
  try {
    const raw = window.localStorage.getItem(THEME_KEY)
    if (raw === 'light' || raw === 'dark' || raw === 'system') return raw
  } catch {}
  return 'system'
}

function writeThemePreference(preference: ThemePreference): void {
  try {
    window.localStorage.setItem(THEME_KEY, preference)
  } catch {}
}

function systemColorScheme(): ColorScheme {
  if (typeof window === 'undefined') return 'light'
  return window.matchMedia('(prefers-color-scheme: dark)').matches
    ? 'dark'
    : 'light'
}

function resolveColorScheme(
  preference: ThemePreference = readThemePreference()
): ColorScheme {
  if (preference === 'light' || preference === 'dark') return preference
  return systemColorScheme()
}

function applyColorScheme(scheme: ColorScheme): void {
  document.documentElement.classList.toggle('dark', scheme === 'dark')
}

export function applyThemePreference(preference: ThemePreference): void {
  writeThemePreference(preference)
  applyColorScheme(resolveColorScheme(preference))
  for (const listener of listeners) listener()
}

export function subscribeThemePreference(listener: () => void): () => void {
  listeners.add(listener)
  return () => listeners.delete(listener)
}

export const themeBootScript = `(function(){var m=window.matchMedia('(prefers-color-scheme: dark)');function a(){var p=null;try{p=localStorage.getItem(${JSON.stringify(THEME_KEY)})}catch(e){}document.documentElement.classList.toggle('dark',p==='dark'||(p!=='light'&&m.matches))}a();m.addEventListener('change',a)})();`
