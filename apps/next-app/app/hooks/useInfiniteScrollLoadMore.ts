'use client'

import { useEffect, useRef, type RefObject } from 'react'

const ROUTE_SCROLL_SELECTOR = '[data-route-scroll-container]'

function resolveScrollRoot(sentinel: Element): Element | null {
  let node: Element | null = sentinel.parentElement
  while (node) {
    if (node.matches(ROUTE_SCROLL_SELECTOR)) return node
    const { overflowY } = getComputedStyle(node)
    if (
      overflowY === 'auto' ||
      overflowY === 'scroll' ||
      overflowY === 'overlay'
    ) {
      return node
    }
    node = node.parentElement
  }
  return document.querySelector(ROUTE_SCROLL_SELECTOR)
}

/**
 * Infinite scroll for lists inside AppShell / client hub `main` scroll containers.
 * Uses the bounded scroll root as IntersectionObserver root (not the viewport).
 */
export function useInfiniteScrollLoadMore(options: {
  loadMoreRef: RefObject<HTMLElement | null>
  hasNextPage: boolean | undefined
  isFetchingNextPage: boolean
  fetchNextPage: () => unknown
  /** Re-attach when list length changes so the sentinel is observed after new rows mount. */
  itemCount?: number
  /** When true, do not auto-trigger further loads (e.g. after a failed fetchNextPage). */
  loadMoreDisabled?: boolean
}) {
  const {
    loadMoreRef,
    hasNextPage,
    isFetchingNextPage,
    fetchNextPage,
    itemCount,
    loadMoreDisabled = false,
  } = options

  const fetchInFlightRef = useRef(false)

  useEffect(() => {
    fetchInFlightRef.current = isFetchingNextPage
  }, [isFetchingNextPage])

  useEffect(() => {
    const el = loadMoreRef.current
    if (!el || !hasNextPage || isFetchingNextPage || loadMoreDisabled) return

    const root = resolveScrollRoot(el)
    const observer = new IntersectionObserver(
      (entries) => {
        if (!entries[0]?.isIntersecting) return
        if (fetchInFlightRef.current) return
        fetchInFlightRef.current = true
        Promise.resolve(fetchNextPage()).finally(() => {
          fetchInFlightRef.current = false
        })
      },
      {
        root: root instanceof Element ? root : null,
        rootMargin: '200px 0px',
        threshold: 0,
      },
    )

    observer.observe(el)
    return () => observer.disconnect()
  }, [
    loadMoreRef,
    fetchNextPage,
    hasNextPage,
    isFetchingNextPage,
    itemCount,
    loadMoreDisabled,
  ])
}
