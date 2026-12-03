// Shared by the API client and React; never include tokens in event payloads.
const listeners = new Set<() => void>()
export function onSessionExpired(listener: () => void): () => void {
  listeners.add(listener)
  return () => { listeners.delete(listener) }
}
export function notifySessionExpired(): void {
  listeners.forEach((listener) => listener())
}
