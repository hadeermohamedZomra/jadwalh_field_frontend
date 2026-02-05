import { useState } from 'react'
import { Outlet } from 'react-router-dom'
import { useIntl } from 'react-intl'
import { Header } from './Header'
import { Sidebar } from './Sidebar'

function Layout() {
  const intl = useIntl()
  const [isSidebarOpen, setIsSidebarOpen] = useState(false)

  const toggleSidebar = () => {
    setIsSidebarOpen(!isSidebarOpen)
  }

  const closeSidebar = () => {
    setIsSidebarOpen(false)
  }

  return (
    <div className="min-h-screen flex flex-col w-full">
      <Header onMenuClick={toggleSidebar} />
      <div className="flex flex-1 rounded-t-2xl w-full relative">
        {/* Sidebar - Hidden on mobile by default, visible on desktop */}
        <div className="hidden lg:block w-[260px] rounded-tr-2xl flex-shrink-0 relative b- bg-[#E6E6E6]">
          <Sidebar isOpen={true} />
        </div>
        
        {/* Mobile Sidebar - Only visible on mobile when open */}
        <div className="lg:hidden">
          <Sidebar isOpen={isSidebarOpen} onClose={closeSidebar} />
        </div>

        {/* Main Content */}
        <div className="flex-1 flex flex-col min-h-screen w-full lg:w-auto rounded-tl-2xl">
          <main className="flex-1 p-6 bg-[#EEEEEE] rounded-tl-2xl">
            <Outlet />
          </main>
        </div>
      </div>
    </div>
  )
}

export default Layout
