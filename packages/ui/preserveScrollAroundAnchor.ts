type ScrollSnap =
  | { kind: 'el'; el: HTMLElement; x: number; y: number }
  | { kind: 'win'; x: number; y: number }

function captureScrollSnapshot(anchor: HTMLElement | null): ScrollSnap[] {
  const snap: ScrollSnap[] = []
  let node: HTMLElement | null = anchor
  while (node) {
    const { overflowY } = getComputedStyle(node)
    if (
      /(auto|scroll|overlay)/.test(overflowY) &&
      node.scrollHeight > node.clientHeight + 1
    ) {
      snap.push({ kind: 'el', el: node, x: node.scrollLeft, y: node.scrollTop })
    }
    node = node.parentElement
  }
  snap.push({ kind: 'win', x: window.scrollX, y: window.scrollY })
  return snap
}

function restoreScrollSnapshot(snap: ScrollSnap[]): void {
  for (const s of snap) {
    if (s.kind === 'win') window.scrollTo(s.x, s.y)
    else {
      s.el.scrollLeft = s.x
      s.el.scrollTop = s.y
    }
  }
}

/**
 * Runs a synchronous state/url update (e.g. filter onChange) then restores scroll on the
 * window and any scrollable ancestors of `anchor` after paint. Helps listing filters
 * (date, selects) avoid jumping to the top on mobile when the URL or query refetches.
 */
export function preserveScrollAroundAnchor(
  anchor: HTMLElement | null,
  run: () => void,
): void {
  const snap = captureScrollSnapshot(anchor)
  run()
  const restore = () => restoreScrollSnapshot(snap)
  queueMicrotask(restore)
  requestAnimationFrame(restore)
}
