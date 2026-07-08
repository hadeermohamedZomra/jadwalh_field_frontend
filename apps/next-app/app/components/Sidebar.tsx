"use client";

import { useTranslations } from "next-intl";
import { useParams, usePathname } from "next/navigation";
import Link from "next/link";
import { useState } from "react";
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
  Phone,
  MessageCircle,
  Mail,
} from "lucide-react";

interface SidebarProps {
  isOpen?: boolean;
  onClose?: () => void;
}

const navItems = [
  {
    id: "requests",
    labelKey: "sidebar.requests",
    icon: <Inbox className="w-[18px] h-[18px] stroke-[1.5]" />,
    path: "requests",
  },
  {
    id: "quotes",
    labelKey: "sidebar.quotes",
    icon: <FileText className="w-[18px] h-[18px] stroke-[1.5]" />,
    path: "quotes",
  },
  {
    id: "appointments",
    labelKey: "sidebar.appointments",
    icon: <CalendarCheck className="w-[18px] h-[18px] stroke-[1.5]" />,
    path: "appointments",
  },
  {
    id: "invoices",
    labelKey: "sidebar.invoices",
    icon: <Receipt className="w-[18px] h-[18px] stroke-[1.5]" />,
    path: "invoices",
  },
];

export function Sidebar({ isOpen = true, onClose }: SidebarProps) {
  const t = useTranslations();
  const params = useParams();
  const pathname = usePathname();
  const locale = (params?.locale as string) || "en";
  const [contactOpen, setContactOpen] = useState(false);

  const getTransform = () => {
    if (!onClose) return "translateX(0)";
    if (isOpen) return "translateX(0)";
    return "translateX(-100%)";
  };

  const isActive = (href: string) => {
    return pathname === href || pathname.startsWith(href + "/");
  };

  const handleLinkClick = () => {
    if (onClose) onClose();
  };

  return (
    <aside
      className={`${
        onClose ? "fixed w-[min(82vw,300px)] z-50" : "relative w-full h-full"
      } bg-[#E6E6E6] border-r border-gray-200 flex-col flex-shrink-0 p-3 pr-2 pl-2 transition-transform duration-[240ms] ease-in-out flex overflow-y-auto`}
      style={{
        ...(onClose
          ? {
              top: 0,
              bottom: 0,
              left: 0,
              transform: getTransform(),
              boxShadow: "0 16px 48px #10182847",
              paddingTop: "calc(0.75rem + env(safe-area-inset-top, 0px))",
              paddingBottom: "calc(0.75rem + env(safe-area-inset-bottom, 0px))",
            }
          : { height: "100%" }),
      }}
    >
      <button
        onClick={handleLinkClick}
        className="flex items-center justify-center gap-2 h-[38px] mx-1 mb-3 bg-[#111827] text-white rounded-md text-sm font-medium hover:bg-black border-none cursor-pointer"
      >
        <Plus className="w-4 h-4 stroke-2" />
        {t("sidebar.newRequest")}
      </button>

      <nav className="flex flex-col flex-1 gap-0.5">
        {navItems.map((item) => {
          const href = `/${locale}/${item.path}`;
          const active = isActive(href);
          return (
            <Link
              key={item.id}
              href={href}
              onClick={handleLinkClick}
              aria-current={active ? "page" : undefined}
              className={`flex items-center gap-3 h-10 px-3 rounded-md text-sm font-medium no-underline transition-colors ${
                active
                  ? "bg-[#FAFAFA] text-[#4F46E5]"
                  : "text-[#374151] hover:bg-[#F3F4F6]"
              }`}
            >
              <span
                className={`flex items-center justify-center w-[18px] h-[18px] shrink-0 ${
                  active ? "text-[#4F46E5]" : "text-[#6B7280]"
                }`}
              >
                {item.icon}
              </span>
              <span>{t(item.labelKey)}</span>
            </Link>
          );
        })}
        <div className="bg-[#D1D5DB] h-px my-3 mx-2" />

        <div className="flex flex-col gap-0.5">
          <button
            onClick={() => setContactOpen(!contactOpen)}
            className="flex items-center gap-3 w-full h-10 px-3 rounded-md text-sm font-medium text-[#374151] hover:bg-[#F3F4F6] transition-colors border-none bg-transparent cursor-pointer"
          >
            <span className="flex items-center justify-center w-[18px] h-[18px] shrink-0 text-[#6B7280]">
              <Phone className="w-[18px] h-[18px] stroke-[1.5]" />
            </span>
            <span className="flex-1 text-left">{t("sidebar.contactUs")}</span>
            <ChevronDown
              className={`w-4 h-4 transition-transform duration-200 text-[#6B7280] ${contactOpen ? "rotate-180" : ""}`}
            />
          </button>

          {contactOpen && (
            <div className="flex flex-col gap-0.5 ml-2">
              <a
                href="tel:+966112004477"
                onClick={handleLinkClick}
                className="flex items-center gap-2 h-[34px] px-3 rounded-md text-[13px] font-medium text-gray-600 bg-transparent border-none cursor-pointer no-underline hover:bg-[#F3F4F6] transition-colors"
              >
                <span className="flex items-center justify-center w-[18px] h-[18px] shrink-0 text-[#6B7280]">
                  <Phone className="w-[18px] h-[18px] stroke-[1.5]" />
                </span>
                <span>{t("sidebar.callUs")}</span>
              </a>
              <a
                href="https://wa.me/966551234567"
                target="_blank"
                rel="noopener noreferrer"
                onClick={handleLinkClick}
                className="flex items-center gap-2 h-[34px] px-3 rounded-md text-[13px] font-medium text-gray-600 bg-transparent border-none cursor-pointer no-underline hover:bg-[#F3F4F6] transition-colors"
              >
                <span className="flex items-center justify-center w-[18px] h-[18px] shrink-0 text-[#6B7280]">
                  <MessageCircle className="w-[18px] h-[18px] stroke-[1.5]" />
                </span>
                <span>{t("sidebar.whatsapp")}</span>
              </a>
              <a
                href="mailto:support@sanedservices.com"
                onClick={handleLinkClick}
                className="flex items-center gap-2 h-[34px] px-3 rounded-md text-[13px] font-medium text-gray-600 bg-transparent border-none cursor-pointer no-underline hover:bg-[#F3F4F6] transition-colors"
              >
                <span className="flex items-center justify-center w-[18px] h-[18px] shrink-0 text-[#6B7280]">
                  <Mail className="w-[18px] h-[18px] stroke-[1.5]" />
                </span>
                <span>{t("sidebar.emailUs")}</span>
              </a>
            </div>
          )}

          <button
            onClick={handleLinkClick}
            className="flex items-center gap-3 w-full h-10 px-3 rounded-md text-sm font-medium text-[#374151] hover:bg-[#F3F4F6] transition-colors border-none bg-transparent cursor-pointer"
          >
            <span className="flex items-center justify-center w-[18px] h-[18px] shrink-0 text-[#6B7280]">
              <LogOut className="w-[18px] h-[18px] stroke-[1.5]" />
            </span>
            <span>{t("sidebar.logout")}</span>
          </button>
        </div>
      </nav>

      <button
        onClick={handleLinkClick}
        className="flex items-center gap-3 w-full h-10 px-3 text-[13px] hover:underline rounded-md text-sm font-medium text-[#4f46e5]  transition-colors border-none bg-transparent cursor-pointer"
      >
        <span>{t("sidebar.referAFriend")}</span>
      </button>
    </aside>
  );
}
