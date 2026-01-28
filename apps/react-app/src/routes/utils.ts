import type { RouteObject } from 'react-router-dom'
import type { RouteConfig } from './types'

/**
 * Converts route configuration to React Router route objects
 */
export function convertRoutesToRouterConfig(
  routes: Record<string, RouteConfig>
): RouteObject[] {
  return Object.values(routes).map((route) => ({
    path: route.path,
    element: route.component,
    children: route.children
      ? convertRoutesToRouterConfig(
          route.children.reduce(
            (acc, child, index) => ({
              ...acc,
              [`child_${index}`]: child,
            }),
            {} as Record<string, RouteConfig>
          )
        )
      : undefined,
  }))
}

/**
 * Get route by key
 */
export function getRoute(key: string, routes: Record<string, RouteConfig>) {
  return routes[key]
}

/**
 * Generate route URL using the `to` function
 */
export function generateRouteUrl(
  key: string,
  props?: any,
  routes?: Record<string, RouteConfig>
) {
  const route = routes?.[key]
  if (route?.to) {
    return route.to(props)
  }
  return route?.path || '/'
}
