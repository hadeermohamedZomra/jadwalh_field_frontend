'use client'

import { useTranslations } from "next-intl"
import { useParams, usePathname } from "next/navigation"
import Link from "next/link"
import { useState } from "react"
import {
  Plus,
  Inbox,
  FileText,
  CalendarCheck,
  Receipt,
  Megaphone,
  ChevronDown,
  LogOut,
  Gift,
} from "lucide-react"

interface SidebarProps {
  isOpen?: boolean
  onClose?: () => void
}

const navItems = [
  {
    id: "requests",
    labelKey: "sidebar.requests",
    icon: <Inbox className="w-5 h-5" />,
    path: "requests",
  },
  {
    id: "quotes",
    labelKey: "sidebar.quotes",
    icon: <FileText className="w-5 h-5" />,
    path: "quotes",
  },
  {
    id: "appointments",
    labelKey: "sidebar.appointments",
    icon: <CalendarCheck className="w-5 h-5" />,
    path: "appointments",
  },
  {
    id: "invoices",
    labelKey: "sidebar.invoices",
    icon: <Receipt className="w-5 h-5" />,
    path: "invoices",
  },
]

export function Sidebar({ isOpen = true, onClose }: SidebarProps) {
  const t = useTranslations()
  const params = useParams()
  const pathname = usePathname()
  const locale = (params?.locale as string) || "en"
  const [contactOpen, setContactOpen] = useState(false)

  const getTransform = () => {
    if (!onClose) return "translateX(0)"
    if (isOpen) return "translateX(0)"
    return "translateX(-100%)"
  }

  const isActive = (href: string) => {
    return pathname === href || pathname.startsWith(href + "/")
  }

  const handleLinkClick = () => {
    if (onClose) onClose()
  }

  return (
    <aside
      className={`${onClose ? "fixed w-[280px] max-w-[80vw] z-[100]" : "relative h-full w-full"} bg-[#F9FAFB] transition-transform duration-400 ease-in-out flex flex-col`}
      style={{
        ...(onClose ? { top: "var(--app-header-height)", transform: getTransform() } : {}),
        height: onClose ? "var(--app-content-height)" : "100%",
      }}
    >
      {/* New Request button */}
      <div className="px-4 pt-4 pb-3">
        <Link
          href={`/${locale}/requests/new`}
          onClick={handleLinkClick}
          className="flex items-center justify-center gap-2 w-full h-11 rounded-xl bg-[black] text-white text-sm font-medium hover:bg-black transition-colors no-underline"
        >
          <Plus className="w-5 h-5" />
          {t("sidebar.newRequest")}
        </Link>
      </div>

      {/* Navigation */}
      <nav className="flex-1 overflow-y-auto px-3">
        <div className="space-y-0.5">
          {navItems.map((item) => {
            const href = `/${locale}/${item.path}`
            const active = isActive(href)
            return (
              <Link
                key={item.id}
                href={href}
                onClick={handleLinkClick}
                aria-current={active ? "page" : undefined}
                className={`flex items-center gap-3 h-11 px-3 rounded-xl text-sm font-medium no-underline transition-colors ${
                  active
                    ? "bg-[#E5E7EB] text-[#111827]"
                    : "text-[#6B7280] hover:bg-[#F3F4F6] hover:text-[#111827]"
                }`}
              >
                <span className="flex items-center justify-center w-5 h-5 shrink-0">
                  {item.icon}
                </span>
                <span>{t(item.labelKey)}</span>
              </Link>
            )
          })}
        </div>

        <div className="h-px bg-[#E5E7EB] my-3" />

        {/* Contact us (expandable) */}
        <button
          onClick={() => setContactOpen(!contactOpen)}
          className="flex items-center gap-3 w-full h-11 px-3 rounded-xl text-sm font-medium text-[#6B7280] hover:bg-[#F3F4F6] hover:text-[#111827] transition-colors border-none bg-transparent cursor-pointer"
        >
          <span className="flex items-center justify-center w-5 h-5 shrink-0">
            <Megaphone className="w-5 h-5" />
          </span>
          <span className="flex-1 text-left">{t("sidebar.contactUs")}</span>
          <ChevronDown
            className={`w-4 h-4 transition-transform duration-200 ${contactOpen ? "rotate-180" : ""}`}
          />
        </button>

        {/* Log out */}
        <button
          onClick={handleLinkClick}
          className="flex items-center gap-3 w-full h-11 px-3 rounded-xl text-sm font-medium text-[#6B7280] hover:bg-[#F3F4F6] hover:text-[#111827] transition-colors border-none bg-transparent cursor-pointer"
        >
          <span className="flex items-center justify-center w-5 h-5 shrink-0">
            <LogOut className="w-5 h-5" />
          </span>
          <span>{t("sidebar.logout")}</span>
        </button>
      </nav>

      {/* Refer a Friend */}
      <div className="px-3 pb-4 pt-2">
        <button
          onClick={handleLinkClick}
          className="flex items-center justify-center gap-2 w-full h-11 rounded-xl bg-[#F3F4F6] text-[#111827] text-sm font-medium hover:bg-[#E5E7EB] transition-colors border-none cursor-pointer"
        >
          <Gift className="w-5 h-5" />
          {t("sidebar.referAFriend")}
        </button>
      </div>
    </aside>
  )
}
