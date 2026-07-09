import type { RouteConfig, RouteConfigMap } from './types'

export function getRoute(
  key: string,
  routes?: RouteConfigMap
): RouteConfig | undefined {
  if (!routes) return undefined
  return routes[key]
}

export function generateRouteUrl(
  key: string,
  props?: any,
  routes?: RouteConfigMap
): string {
  const route = routes?.[key]
  if (route?.to) {
    return route.to(props)
  }
  return route?.path || '/'
}

export function getRoutePath(
  key: string,
  routes?: RouteConfigMap
): string {
  return routes?.[key]?.path || '/'
}

export function hasRoutePrivileges(
  key: string,
  user?: any,
  routes?: RouteConfigMap
): boolean {
  const route = routes?.[key]
  if (!route) return false

  if (route.privileges === undefined || route.privileges === true) {
    return true
  }

  if (typeof route.privileges === 'function') {
    return route.privileges(user)
  }

  return false
}