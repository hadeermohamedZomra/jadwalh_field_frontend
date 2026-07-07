'use client'

import { useState, useRef, useEffect } from "react"
import { useTranslations } from "next-intl"
import { useRouter, useParams, usePathname } from "next/navigation"
import { FiSearch, FiBell, FiInfo, FiMenu } from "react-icons/fi"
import { User, Settings, LogOut, Globe } from "lucide-react"

export interface HeaderProps {
  onMenuClick?: () => void
}

export function Header({ onMenuClick }: HeaderProps) {
  const t = useTranslations()
  const router = useRouter()
  const params = useParams()
  const pathname = usePathname()
  const locale = (params?.locale as string) || "en"
  const [searchQuery, setSearchQuery] = useState("")
  const [accountMenuOpen, setAccountMenuOpen] = useState(false)
  const menuRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    function handleClickOutside(e: MouseEvent) {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        setAccountMenuOpen(false)
      }
    }
    if (accountMenuOpen) {
      document.addEventListener("mousedown", handleClickOutside)
    }
    return () => document.removeEventListener("mousedown", handleClickOutside)
  }, [accountMenuOpen])

  return (
    <header className="relative z-[1000] flex h-16 min-h-16 shrink-0 items-center justify-between gap-2 overflow-visible bg-black px-[24px] py-[15px] text-white shadow-md">
      <div className="flex items-center gap-4">
        <button
          onClick={onMenuClick}
          aria-label="Toggle menu"
          className="lg:hidden bg-transparent border-none text-white cursor-pointer p-2 rounded-lg hover:bg-white/10"
        >
          <FiMenu className="w-6 h-6" />
        </button>
        <div
          className="hidden lg:flex items-center cursor-pointer gap-4"
          onClick={() => router.push(`/${locale}`)}
        >
          <div className="w-8 h-8 bg-white/20 rounded-full flex items-center justify-center text-sm font-bold">
            J
          </div>
          <h1 className="text-lg min-w-0 truncate font-semibold m-0 leading-7 text-white">
            Jadwalh
          </h1>
        </div>
      </div>

      <div className="flex items-center gap-2">
        <div className="hidden lg:flex relative items-center">
          <div className="absolute left-4 text-white/60 pointer-events-none flex items-center text-base">
            <FiSearch />
          </div>
          <input
            type="text"
            placeholder={t("header.search")}
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="bg-black border border-gray-700 rounded-lg pl-10 pr-4 py-2 text-sm text-white placeholder:text-white/40 w-[200px] focus:outline-none focus:border-gray-500"
          />
        </div>

        <button aria-label="Notifications" className="bg-transparent border-none text-white cursor-pointer p-2 rounded-lg hover:bg-white/10">
          <FiBell className="w-5 h-5" />
        </button>
        <div className="w-[1px] h-[16px] bg-[#2D2D2D]" />
        <button aria-label="Info" className="bg-transparent border-none text-white cursor-pointer p-2 rounded-lg hover:bg-white/10">
          <FiInfo className="w-5 h-5" />
        </button>
        <div className="w-[1px] h-[16px] bg-[#2D2D2D]" />

        <div ref={menuRef} className="relative">
          <button
            aria-label="Account menu"
            onClick={() => setAccountMenuOpen((prev) => !prev)}
            className="bg-transparent border-none text-white cursor-pointer"
          >
            <span
              className="flex items-center justify-center w-10 h-10 rounded-full bg-[#2D2D2D] text-white text-sm font-semibold"
              title="Mohammed Al-Otaibi"
            >
              MA
            </span>
          </button>

          {accountMenuOpen && (
            <div
              className={`absolute ${locale === "ar" ? "left-0" : "right-0"} top-full mt-2 w-[280px] bg-white rounded-xl shadow-lg border border-gray-200 overflow-hidden`}
              style={{ zIndex: 9999 }}
            >
              <div className="flex items-center gap-3 px-4 py-4">
                <span
                  className="flex items-center justify-center w-10 h-10 rounded-full bg-gray-300 text-gray-700 text-sm font-semibold"
                  title="Mohammed Al-Otaibi"
                >
                  MA
                </span>
                <div>
                  <div className="text-sm font-medium text-gray-900">
                    Mohammed Al-Otaibi
                  </div>
                  <div className="text-xs text-gray-500">556666666</div>
                </div>
              </div>

              <button
                onClick={() => { setAccountMenuOpen(false); router.push(`/${locale}/profile`) }}
                className="flex items-center gap-3 w-full px-4 py-3 text-sm text-gray-700 hover:bg-gray-50 border-none bg-transparent cursor-pointer text-left"
              >
                <User className="w-5 h-5 text-gray-500" />
                My profile
              </button>

              <button
                onClick={() => { setAccountMenuOpen(false); router.push(`/${locale}/settings`) }}
                className="flex items-center gap-3 w-full px-4 py-3 text-sm text-gray-700 hover:bg-gray-50 border-none bg-transparent cursor-pointer text-left"
              >
                <Settings className="w-5 h-5 text-gray-500" />
                Settings
              </button>

              <div className="h-px bg-gray-200 mx-4" />

              <button
                onClick={() => {
                  setAccountMenuOpen(false)
                  const nextLocale = locale === "en" ? "ar" : "en"
                  const path = pathname.replace(`/${locale}`, `/${nextLocale}`)
                  router.push(path)
                }}
                className="flex items-center gap-3 w-full px-4 py-3 text-sm text-gray-700 hover:bg-gray-50 border-none bg-transparent cursor-pointer text-left"
              >
                <Globe className="w-5 h-5 text-gray-500" />
                {locale === "en" ? "العربية" : "English"}
              </button>

              <button
                onClick={() => { setAccountMenuOpen(false) }}
                className="flex items-center gap-3 w-full px-4 py-3 text-sm text-red-600 hover:bg-red-50 border-none bg-transparent cursor-pointer text-left"
              >
                <LogOut className="w-5 h-5 text-red-500" />
                Log out
              </button>
            </div>
          )}
        </div>
      </div>
    </header>
  )
}
