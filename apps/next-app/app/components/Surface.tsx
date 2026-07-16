import type { ReactNode } from 'react'
import { DetailsSurface } from './DetailsSurface'

interface SurfaceProps {
  title: string
  leftSideContent?: ReactNode
  children: ReactNode
}

/**
 * @deprecated Prefer `DetailsSurface` for new detail pages.
 * Kept for existing call sites; same gray-header card shell.
 */
export function Surface({ title, leftSideContent, children }: SurfaceProps) {
  return (
    <DetailsSurface title={title} headerEnd={leftSideContent} bodyClassName="p-4">
      {children}
    </DetailsSurface>
  )
}
