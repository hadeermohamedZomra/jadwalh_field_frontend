import { createBrowserRouter, Navigate } from 'react-router-dom'
import Layout from '../components/Layout'
import SettingsLayout from '../components/SettingsLayout'
import { ProtectedRoute } from '../components/ProtectedRoute'
import { AuthRoute } from '../components/AuthRoute'
import { routeConfig } from './config'
import { AuthLayout } from '../modules/auth/AuthLayout'
import { LoginOptions } from '../modules/auth/LoginOptions'
import { LoginEmail } from '../modules/auth/LoginEmail'
import { ConfirmEmail } from '../modules/auth/ConfirmEmail'
import { RegisterPersonalInfo } from '../modules/auth/register/RegisterPersonalInfo'
import { RegisterBusinessInfo } from '../modules/auth/register/RegisterBusinessInfo'
import { RegisterCompanySize } from '../modules/auth/register/RegisterCompanySize'
import { RegisterGoals } from '../modules/auth/register/RegisterGoals'
import { RegisterFocus } from '../modules/auth/register/RegisterFocus'
import { RegisterReferral } from '../modules/auth/register/RegisterReferral'
import { AcceptInvitation } from '../modules/auth/AcceptInvitation'

export const router = createBrowserRouter([
  /* Main app layout: Header + Sidebar + content (same as Settings pattern) */
  {
    path: '/',
    element: (
      <ProtectedRoute>
        <Layout />
      </ProtectedRoute>
    ),
    children: [
      {
        index: true,
        element: routeConfig.home.component,
      },
      /* Client routes: use relative paths (no leading slash) so matching works. Static before dynamic. */
      {
        path: 'clients',
        element: routeConfig.clients.component,
      },
      {
        path: 'requests',
        element: routeConfig.requests.component,
      },
      {
        path: 'requests/new',
        element: routeConfig.requestAdd.component,
      },
      {
        path: 'clients/new',
        element: routeConfig.clientAdd.component,
      },
      {
        path: 'clients/:clientId/edit',
        element: routeConfig.clientEdit.component,
      },
      {
        path: 'clients/:clientId/properties/:propertyId',
        element: routeConfig.propertyDetails.component,
      },
      {
        path: 'clients/:clientId',
        element: routeConfig.clientDetails.component,
      },
    ],
  },
  {
    path: routeConfig.settings.path,
    element: (
      <ProtectedRoute>
        <SettingsLayout />
      </ProtectedRoute>
    ),
    children: [
      {
        index: true,
        element: <Navigate to="/settings/company-settings" replace />,
      },
      /* Static manage-team routes must come before the :tabId catch-all */
      {
        path: 'manage-team/new',
        element: routeConfig.manageTeamAdd.component,
      },
      {
        path: 'manage-team/:memberId/edit',
        element: routeConfig.manageTeamEdit.component,
      },
      {
        path: ':tabId',
        element: routeConfig.settings.component,
      },
    ],
  },
  /* Auth routes – redirect to app if already authenticated */
  {
    path: '/login',
    element: (
      <AuthRoute>
        <AuthLayout />
      </AuthRoute>
    ),
    children: [
      { index: true, element: <LoginOptions isRegister={false} /> },
      { path: 'email', element: <LoginEmail /> },
      { path: 'verify-email', element: <ConfirmEmail isRegister={false} /> },
    ],
  },
  /* Registration flow – redirect to app if already authenticated */
  {
    path: '/register',
    element: (
      <AuthRoute>
        <AuthLayout />
      </AuthRoute>
    ),
    children: [
      { index: true, element: <LoginOptions isRegister /> },
      { path: 'email', element: <RegisterPersonalInfo /> },
      { path: 'verify-email', element: <ConfirmEmail isRegister /> },
      { path: 'business', element: <RegisterBusinessInfo /> },
      { path: 'company-size', element: <RegisterCompanySize /> },
      { path: 'goals', element: <RegisterGoals /> },
      { path: 'focus', element: <RegisterFocus /> },
      { path: 'referral', element: <RegisterReferral /> },
    ],
  },
  /* Accept invitation – no AuthRoute so link works for anyone */
  {
    path: '/accept-invitation',
    element: <AuthLayout />,
    children: [
      { index: true, element: <AcceptInvitation /> },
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
