export interface RouteConfig {
  path: string
  privileges?: boolean | ((user: any) => boolean)
  to?: (props?: any) => string
  fullTitle?: (t: (key: string) => string) => Array<{ name: string }>
  title?: (t: (key: string) => string) => string
  sidebarTitle?: (t: (key: string) => string) => string
  sideBarActiveState?: string
  children?: RouteConfig[]
}

export interface RouteConfigMap {
  [key: string]: RouteConfig
}