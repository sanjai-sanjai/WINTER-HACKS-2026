import { AnimatePresence } from 'framer-motion'
import { Outlet, useLocation } from 'react-router-dom'
import { PageTransition } from '../ui/PageTransition'
import { NavBar } from './NavBar'

export function Layout() {
  const location = useLocation()
  return (
    <div className="min-h-screen pb-20 sm:pb-0">
      <NavBar />
      <AnimatePresence mode="wait">
        <PageTransition key={location.pathname}>
          <Outlet />
        </PageTransition>
      </AnimatePresence>
    </div>
  )
}
