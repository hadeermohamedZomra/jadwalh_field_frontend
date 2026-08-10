import { createBrowserRouter, Navigate } from 'react-router-dom'
import Layout from '../components/Layout'
import { HiddenSidebarLayout } from '../components/HiddenSidebarLayout'
import { RouteScrollRestoration } from '../components/RouteScrollRestoration'
import SettingsLayout from '../components/SettingsLayout'
import { ProtectedRoute } from '../components/ProtectedRoute'
import { RequirePermission } from '../components/RequirePermission'
import { FormPageSkeleton } from '../components/FormPageSkeleton'
import { ClientsListSkeleton } from '../modules/clients/components/cardList/ClientsListSkeleton'
import { RequestsListSkeleton } from '../modules/requests/components/cardList/RequestsListSkeleton'
import { QuotesListSkeleton } from '../modules/quotes/components/skeletons/QuotesListSkeleton'
import { ListSkeleton } from '../modules/clients/components/cardList/ListSkeleton'
import { JobDetailsSkeleton } from '../modules/jobs/components/detail/JobDetailsSkeleton'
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
  {
    element: <RouteScrollRestoration />,
    children: [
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
          {
            path: 'calendar',
            element: routeConfig.calendar.component,
          },
          /* Client routes: require clients.index; static before dynamic. */
          {
            path: 'clients',
            element: (
              <RequirePermission
                permission="clients.index"
                pendingFallback={<ClientsListSkeleton />}
              >
                {routeConfig.clients.component}
              </RequirePermission>
            ),
          },
          /* Request routes: require clients.service_requests.index; details require .show */
          {
            path: 'requests',
            element: (
              <RequirePermission
                permission="clients.service_requests.index"
                pendingFallback={<RequestsListSkeleton />}
              >
                {routeConfig.requests.component}
              </RequirePermission>
            ),
          },
          /*
           * Static / multi-segment form routes must come before `jobs/:jobId` and
           * `requests/:requestId`, otherwise `/jobs/new` and `/requests/new` match
           * the detail routes and `HiddenSidebarLayout` never runs (sidebar stays visible).
           */
          {
            element: <HiddenSidebarLayout />,
            children: [
              {
                path: 'jobs/new',
                element: (
                  <RequirePermission
                    permission="clients.service_requests.index"
                    pendingFallback={<FormPageSkeleton />}
                  >
                    {routeConfig.jobAdd.component}
                  </RequirePermission>
                ),
              },
              {
                path: 'jobs/:jobId/edit',
                element: (
                  <RequirePermission
                    permission="clients.service_requests.index"
                    pendingFallback={<FormPageSkeleton />}
                  >
                    {routeConfig.jobEdit.component}
                  </RequirePermission>
                ),
              },
              {
                path: 'requests/new',
                element: (
                  <RequirePermission
                    permission="clients.service_requests.index"
                    pendingFallback={<FormPageSkeleton />}
                  >
                    {routeConfig.requestAdd.component}
                  </RequirePermission>
                ),
              },
              {
                path: 'requests/:requestId/edit',
                element: (
                  <RequirePermission
                    permission="clients.service_requests.index"
                    pendingFallback={<FormPageSkeleton />}
                  >
                    {routeConfig.requestEdit.component}
                  </RequirePermission>
                ),
              },
              {
                path: 'invoices/new',
                element: (
                  <RequirePermission
                    permission="clients.service_requests.index"
                    pendingFallback={<FormPageSkeleton />}
                  >
                    {routeConfig.invoiceAdd.component}
                  </RequirePermission>
                ),
              },
              {
                path: 'invoices/:invoiceId/edit',
                element: (
                  <RequirePermission
                    permission="clients.service_requests.index"
                    pendingFallback={<FormPageSkeleton />}
                  >
                    {routeConfig.invoiceEdit.component}
                  </RequirePermission>
                ),
              },
              {
                path: 'receipt-vouchers/new',
                element: (
                  <RequirePermission
                    permission="clients.service_requests.index"
                    pendingFallback={<FormPageSkeleton />}
                  >
                    {routeConfig.receiptVoucherAdd.component}
                  </RequirePermission>
                ),
              },
              {
                path: 'receipt-vouchers/:voucherId/edit',
                element: (
                  <RequirePermission
                    permission="clients.service_requests.index"
                    pendingFallback={<FormPageSkeleton />}
                  >
                    {routeConfig.receiptVoucherEdit.component}
                  </RequirePermission>
                ),
              },
              {
                path: 'quotes/new',
                element: (
                  <RequirePermission
                    permission="clients.service_requests.index"
                    pendingFallback={<FormPageSkeleton />}
                  >
                    {routeConfig.quoteAdd.component}
                  </RequirePermission>
                ),
              },
              {
                path: 'quotes/templates/:templateId',
                element: (
                  <RequirePermission
                    permission="clients.service_requests.index"
                    pendingFallback={<FormPageSkeleton />}
                  >
                    {routeConfig.quoteTemplateEdit.component}
                  </RequirePermission>
                ),
              },
              {
                path: 'quotes/:quoteId/edit',
                element: (
                  <RequirePermission
                    permission="clients.service_requests.index"
                    pendingFallback={<FormPageSkeleton />}
                  >
                    {routeConfig.quoteEdit.component}
                  </RequirePermission>
                ),
              },
            ],
          },
          {
            path: 'quotes/:quoteId',
            element: (
              <RequirePermission permission="clients.service_requests.show">
                {routeConfig.quoteDetail.component}
              </RequirePermission>
            ),
          },
          {
            path: 'quotes',
            element: (
              <RequirePermission
                permission="clients.service_requests.index"
                pendingFallback={<QuotesListSkeleton />}
              >
                {routeConfig.quotes.component}
              </RequirePermission>
            ),
          },
          {
            path: 'jobs/:jobId',
            element: (
              <RequirePermission
                permission="clients.service_requests.show"
                pendingFallback={<JobDetailsSkeleton />}
              >
                {routeConfig.jobDetail.component}
              </RequirePermission>
            ),
          },
          {
            path: 'invoices/:invoiceId',
            element: (
              <RequirePermission permission="clients.service_requests.show">
                {routeConfig.invoiceDetail.component}
              </RequirePermission>
            ),
          },
          {
            path: 'invoices',
            element: (
              <RequirePermission
                permission="clients.service_requests.index"
                pendingFallback={<ListSkeleton />}
              >
                {routeConfig.invoices.component}
              </RequirePermission>
            ),
          },
          {
            path: 'credit-notes',
            element: (
              <RequirePermission
                permission="clients.service_requests.index"
                pendingFallback={<ListSkeleton />}
              >
                {routeConfig.creditNotes.component}
              </RequirePermission>
            ),
          },
          {
            path: 'receipt-vouchers/:voucherId',
            element: (
              <RequirePermission permission="clients.service_requests.show">
                {routeConfig.receiptVoucherDetail.component}
              </RequirePermission>
            ),
          },
          {
            path: 'receipt-vouchers',
            element: (
              <RequirePermission
                permission="clients.service_requests.index"
                pendingFallback={<ListSkeleton />}
              >
                {routeConfig.receiptVouchers.component}
              </RequirePermission>
            ),
          },
          {
            path: 'jobs',
            element: (
              <RequirePermission
                permission="clients.service_requests.index"
                pendingFallback={<ListSkeleton />}
              >
                {routeConfig.jobs.component}
              </RequirePermission>
            ),
          },
          {
            path: 'requests/:requestId',
            element: (
              <RequirePermission permission="clients.service_requests.show">
                {routeConfig.requestDetails.component}
              </RequirePermission>
            ),
          },
          {
            path: 'clients/new',
            element: (
              <RequirePermission permission="clients.index">
                {routeConfig.clientAdd.component}
              </RequirePermission>
            ),
          },
          {
            path: 'clients/:clientId/edit',
            element: (
              <RequirePermission permission="clients.index">
                {routeConfig.clientEdit.component}
              </RequirePermission>
            ),
          },
          {
            path: 'clients/:clientId/properties/:propertyId',
            element: (
              <RequirePermission permission="clients.index">
                {routeConfig.propertyDetails.component}
              </RequirePermission>
            ),
          },
          {
            path: 'clients/:clientId',
            element: (
              <RequirePermission permission="clients.index">
                {routeConfig.clientDetails.component}
              </RequirePermission>
            ),
          },
        ],
      },
      {
        path: '/quotes/:quoteId/pdf',
        element: (
          <ProtectedRoute>
            <RequirePermission permission="clients.service_requests.show">
              {routeConfig.quotePdf.component}
            </RequirePermission>
          </ProtectedRoute>
        ),
      },
      {
        path: routeConfig.requestsBookingsFormBuilder.path,
        element: (
          <ProtectedRoute>{routeConfig.requestsBookingsFormBuilder.component}</ProtectedRoute>
        ),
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
      /* Email verification link from inbox – public route */
      {
        path: '/user_confirmation/done',
        element: routeConfig.emailVerified.component,
      },
      /* Public shared form – no auth required */
      {
        path: routeConfig.publicForm.path,
        element: routeConfig.publicForm.component,
      },
      {
        path: routeConfig.notFound.path,
        element: routeConfig.notFound.component,
      },
    ],
  },
])

// Export route config and utilities for use in components
export { routeConfig } from './config'
export { generateRouteUrl, getRoute } from './utils'
export type { RouteConfig, RouteConfigMap } from './types'
