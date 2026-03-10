import { Outlet } from 'react-router-dom'
import Navbar from './Navbar'

export default function AppShell() {
  return (
    <div className="min-h-screen gradient-bg">
      <Navbar />
      <main className="pt-16 px-6 max-w-6xl mx-auto py-8">
        <Outlet />
      </main>
    </div>
  )
}
