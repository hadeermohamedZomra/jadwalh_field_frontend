import type { ReactNode } from 'react'
import type { IntlShape } from 'react-intl'

export interface RouteConfig {
  component: ReactNode
  path: string
  privileges?: boolean | ((user: any) => boolean)
  to?: (props?: any) => string
  fullTitle?: (intl: IntlShape) => Array<{ name: string }>
  title?: (intl: IntlShape) => string
  sidebarTitle?: (intl: IntlShape) => string
  sideBarActiveState?: string
  children?: RouteConfig[]
}

export interface RouteConfigMap {
  [key: string]: RouteConfig
}
