// Export route config and utilities for use in components
export { routeConfig } from './config'
export {
  generateRouteUrl,
  getRoute,
  getRoutePath,
  hasRoutePrivileges,
} from './utils'
export type { RouteConfig, RouteConfigMap } from './types'
