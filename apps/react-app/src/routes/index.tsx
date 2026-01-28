import { createBrowserRouter } from 'react-router-dom'
import Layout from '../components/Layout'
import { routeConfig } from './config'

export const router = createBrowserRouter([
  {
    path: '/',
    element: <Layout />,
    children: [
      {
        index: true,
        element: routeConfig.home.component,
      },
      {
        path: routeConfig.about.path,
        element: routeConfig.about.component,
      },
      {
        path: routeConfig.contact.path,
        element: routeConfig.contact.component,
      },
    ],
  },
  {
    path: routeConfig.notFound.path,
    element: routeConfig.notFound.component,
  },
])

// Export route config and utilities for use in components
export { routeConfig } from './config'
export { generateRouteUrl, getRoute } from './utils'
export type { RouteConfig, RouteConfigMap } from './types'
