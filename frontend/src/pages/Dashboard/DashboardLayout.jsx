import { Outlet, useNavigate } from 'react-router-dom'
import Sidebar from '../../components/Sidebar/Sidebar'
import TopNav from '../../components/TopNav/TopNav'

export default function DashboardLayout() {
  return (
    <div className="flex h-screen overflow-hidden bg-surface">
      <Sidebar />
      <div className="flex-1 flex flex-col overflow-hidden ml-64">
        <TopNav />
        <main className="flex-1 overflow-hidden bg-surface">
          <Outlet />
        </main>
      </div>
    </div>
  )
}
