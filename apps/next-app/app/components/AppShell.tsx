'use client'

import { useRef, useState, type ReactNode } from "react"
import { useLocale } from "next-intl"
import { usePathname } from "next/navigation"
import { useMediaQuery } from "usehooks-ts"
import { LayoutProvider, useLayout } from "../contexts/LayoutContext"
import { Header } from "./Header"
import { Sidebar } from "./Sidebar"

function AppShellInner({ children }: { children: ReactNode }) {
  const locale = useLocale()
  const pathname = usePathname()
  const isRTL = locale === "ar"
  const isMobile = useMediaQuery("(max-width: 1000px)")
  const scrollContainerRef = useRef<HTMLElement>(null)
  const [isSidebarOpen, setIsSidebarOpen] = useState(false)
  const { hideSidebar } = useLayout()

  const isAuthPage =
    pathname.includes("/login") || pathname.includes("/verify-email")

  const toggleSidebar = () => setIsSidebarOpen((prev) => !prev)
  const closeSidebar = () => setIsSidebarOpen(false)

  return (
    <div
      className="flex h-screen max-h-screen min-h-0 w-full flex-col overflow-hidden"
      style={{
        height: "var(--app-viewport-height)",
        maxHeight: "var(--app-viewport-height)",
      }}
      dir={isRTL ? "rtl" : "ltr"}
    >
      {!isAuthPage && <Header onMenuClick={toggleSidebar} />}
      <div className="flex flex-1 w-full relative overflow-hidden bg-[#000000]">
        {isSidebarOpen && (
          <button
            type="button"
            aria-label="Close menu overlay"
            onClick={closeSidebar}
            className="fixed inset-0 top-[56px] bg-black/50 z-40 lg:hidden border-none p-0 m-0 cursor-pointer"
          />
        )}
        {!hideSidebar && !isAuthPage && (
          <div
            className={`hidden lg:block fixed top-[var(--app-header-height)] w-[220px] shrink-0 overflow-hidden bg-[#E6E6E6] z-10 ${
              !isRTL ? "left-0 rounded-tl-2xl" : "right-0 rounded-tr-2xl"
            }`}
            style={{
              height: "var(--app-content-height)",
              maxHeight: "var(--app-content-height)",
            }}
          >
            <Sidebar isOpen={true} />
          </div>
        )}
        <div className="lg:hidden">
          {!isAuthPage && <Sidebar isOpen={isSidebarOpen} onClose={closeSidebar} />}
        </div>
        <div
          className={`flex-1 flex flex-col w-full lg:rounded-t-2xl ${
            !hideSidebar && !isAuthPage
              ? !isRTL
                ? "lg:ml-[220px]"
                : "lg:mr-[220px]"
              : ""
          }`}
        >
          <main
            ref={scrollContainerRef}
            data-route-scroll-container
            className={`flex min-h-0 flex-1 flex-col items-stretch overflow-y-auto overflow-x-hidden overscroll-y-contain bg-[#EEEEEE] thin-scrollbar ${
              !isRTL ? "lg:rounded-tr-2xl" : "lg:rounded-tl-2xl"
            }`}
            style={{ height: "var(--app-content-height)" }}
          >
            {children}
          </main>
        </div>
      </div>
    </div>
  )
}

export function AppShell({ children }: { children: ReactNode }) {
  return (
    <LayoutProvider>
      <AppShellInner>{children}</AppShellInner>
    </LayoutProvider>
  )
}
