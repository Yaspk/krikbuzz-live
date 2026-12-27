// The browser can block or fill up storage, so this never throws.
export function load<T>(key: string): T | null {
  try {
    return JSON.parse(localStorage.getItem(`krikbuzz.${key}`) ?? 'null') as T | null;
  } catch {
    return null;
  }
}

export function save(key: string, value: unknown) {
  try {
    localStorage.setItem(`krikbuzz.${key}`, JSON.stringify(value));
  } catch { /* offline viewing is a bonus, the live app still works */ }
}
