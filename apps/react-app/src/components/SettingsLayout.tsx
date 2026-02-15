import { Outlet } from 'react-router-dom'
import { Header } from './Header'

function SettingsLayout() {
  return (
    <div className="min-h-screen flex flex-col w-full">
      <Header />
      <div className="flex-1">
        <Outlet />
      </div>
    </div>
  )
}

export default SettingsLayout
