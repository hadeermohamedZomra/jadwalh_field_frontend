import { Outlet } from 'react-router-dom'
import { useIntl } from 'react-intl'
import { Header } from './Header'
import { Sidebar } from './Sidebar'

function Layout() {
  const intl = useIntl()
  const isRTL = intl.locale === 'ar'

  console.log(isRTL, 'isRTL')

  return (
    <div className="min-h-screen flex flex-col w-full">
      <Header />
      <div className="flex flex-1 rounded-t-2xl w-full">
        <>
          <div className="w-[260px] flex-shrink-0 relative">
            <Sidebar />
          </div>
          <div className="flex-1 flex flex-col min-h-screen">
            <main className="flex-1 p-6 bg-[#EEEEEE]">
              <Outlet />
            </main>
          </div>
        </>

      </div>
    </div>
  )
}

export default Layout
