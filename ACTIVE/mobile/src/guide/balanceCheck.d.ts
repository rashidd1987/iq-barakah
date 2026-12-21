export function mountBalanceCheck(
  host: HTMLElement,
  manual: HTMLElement,
  stageDraft: (scores: Record<string, number>) => boolean,
): () => void
