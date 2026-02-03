import type { RouteConfig, RouteConfigMap } from './types'
import type { Locale } from '../../i18n'

/**
 * Get route by key
 */
export function getRoute(
  key: string,
  routes?: RouteConfigMap
): RouteConfig | undefined {
  if (!routes) return undefined
  return routes[key]
}

/**
 * Generate route URL using the `to` function
 * Supports locale-aware routing for Next.js i18n
 */
export function generateRouteUrl(
  key: string,
  props?: any,
  locale?: Locale,
  routes?: RouteConfigMap
): string {
  const route = routes?.[key]
  if (route?.to) {
    return route.to(props, locale)
  }
  if (locale && route?.localePath) {
    return route.localePath(locale)
  }
  return route?.path || '/'
}

/**
 * Get route path for a specific locale
 */
export function getRoutePath(
  key: string,
  locale?: Locale,
  routes?: RouteConfigMap
): string {
  const route = routes?.[key]
  if (locale && route?.localePath) {
    return route.localePath(locale)
  }
  return route?.path || '/'
}

/**
 * Check if user has privileges for a route
 */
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
