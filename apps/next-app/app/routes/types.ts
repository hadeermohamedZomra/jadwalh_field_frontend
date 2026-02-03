import type { Locale } from '../../i18n'

/**
 * Route configuration interface for Next.js routes
 * Adapted from React Router pattern for Next.js App Router
 */
export interface RouteConfig {
  path: string
  localePath?: (locale: Locale) => string
  privileges?: boolean | ((user: any) => boolean)
  to?: (props?: any, locale?: Locale) => string
  fullTitle?: (t: (key: string) => string) => Array<{ name: string }>
  title?: (t: (key: string) => string) => string
  sidebarTitle?: (t: (key: string) => string) => string
  sideBarActiveState?: string
  children?: RouteConfig[]
}

export interface RouteConfigMap {
  [key: string]: RouteConfig
}
