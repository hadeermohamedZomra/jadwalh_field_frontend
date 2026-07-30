"use client";

import { usePathname } from "next/navigation";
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
  Phone,
  MessageCircle,
  Mail,
} from "lucide-react";
import { useTranslation } from "react-i18next";
import { useLang } from "../contexts/LangContext";
import { useTenant } from "../hooks/useTenant";
import { useClientLogout } from "../hooks/useClientLogout";
import { ReferAFriendModal } from "./ReferAFriendModal";
import { selectClientHubSettings } from "../store/profile.slice";
import { useSelector } from "react-redux";

interface SidebarProps {
  isOpen?: boolean;
  onClose?: () => void;
}

export function Sidebar({ isOpen = true, onClose }: SidebarProps) {
  const pathname = usePathname();
  const { isRTL } = useLang();
  const { t } = useTranslation();
  const { tenant, path } = useTenant();
  const logout = useClientLogout(tenant);
  const clientHubSettings = useSelector(selectClientHubSettings);

  const navItems = [
    {
      id: "requests",
      label: t("sidebar.requests"),
      icon: <Inbox className="w-[18px] h-[18px] stroke-[1.5]" />,
      path: path("/clienthub/requests"),
    },
    clientHubSettings?.show_quotes_invoices_menu
      ? {
          id: "quotes",
          label: t("sidebar.quotes"),
          icon: <FileText className="w-[18px] h-[18px] stroke-[1.5]" />,
          path: path("/clienthub/quotes"),
        }
      : null,
    {
      id: "appointments",
      label: t("sidebar.appointments"),
      icon: <CalendarCheck className="w-[18px] h-[18px] stroke-[1.5]" />,
      path: path("/clienthub/appointments"),
    },
    clientHubSettings?.show_quotes_invoices_menu
      ? {
          id: "invoices",
          label: t("sidebar.invoices"),
          icon: <Receipt className="w-[18px] h-[18px] stroke-[1.5]" />,
          path: path("/clienthub/invoices"),
        }
      : null,
  ];
  const [contactOpen, setContactOpen] = useState(false);
  const [referModalOpen, setReferModalOpen] = useState(false);

  const getTransform = () => {
    if (!onClose) return "translateX(0)";
    if (isOpen) return "translateX(0)";
    return isRTL ? "translateX(100%)" : "translateX(-100%)";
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
      } bg-[#E6E6E6] ${isRTL ? "border-l" : "border-r"} border-gray-200 flex-col flex-shrink-0 p-3 pr-2 pl-2 transition-transform duration-[240ms] ease-in-out flex overflow-hidden`}
      style={{
        ...(onClose
          ? {
              top: 0,
              bottom: 0,
              [isRTL ? "right" : "left"]: 0,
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
        className="flex items-center justify-center gap-2 h-[38px] mx-1 mb-3 bg-[#111827] text-white rounded-md text-sm font-medium hover:bg-black border-none cursor-pointer w-full"
      >
        <Plus className="w-4 h-4 stroke-2" />
        {t("sidebar.newRequest")}
      </button>

      <nav className="flex flex-col flex-1 gap-0.5 overflow-y-auto">
        {navItems.map((item) => {
          const href = item?.path ?? "";
          const active = isActive(href);
          return (
            item && (
              <Link
                key={item?.id ?? ""}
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
                  {item?.icon}
                </span>
                <span>{item?.label ?? ""}</span>
              </Link>
            )
          );
        })}
        <div className="bg-[#D1D5DB] h-px my-3 mx-2" />

        <div className="flex flex-col gap-0.5">
          <button
            onClick={() => setContactOpen(!contactOpen)}
            className="flex items-center gap-3 w-full h-10 px-3 rounded-md text-sm font-medium text-[#374151] hover:bg-[#F3F4F6] transition-colors border-none bg-transparent cursor-pointer"
          >
            <span className="flex items-center justify-center w-[18px] h-[18px] shrink-0 text-[#6B7280]">
              <Megaphone className="w-[18px] h-[18px] stroke-[1.5]" />
            </span>
            <span className={`flex-1 ${isRTL ? "text-right" : "text-left"}`}>
              {t("sidebar.contactUs")}
            </span>
            <ChevronDown
              className={`w-4 h-4 transition-transform duration-200 text-[#6B7280] ${contactOpen ? "rotate-180" : ""}`}
            />
          </button>

          {contactOpen && (
            <div
              className={`flex flex-col gap-0.5 ${!isRTL ? "ml-6" : "mr-6"}`}
            >
              <a
                href="tel:+966112004477"
                onClick={handleLinkClick}
                className="flex items-center gap-2 h-[34px] px-3 rounded-md text-[13px]  text-gray-500 bg-transparent border-none cursor-pointer no-underline hover:bg-[#F3F4F6] transition-colors"
              >
                <span className="flex items-center justify-center w-[18px] h-[18px] shrink-0 text-gray-400">
                  <Phone className="w-[16px] h-[16px] stroke-[1.5]" />
                </span>
                <span>{t("sidebar.callUs")}</span>
              </a>
              <a
                href="https://wa.me/966551234567"
                target="_blank"
                rel="noopener noreferrer"
                onClick={handleLinkClick}
                className="flex items-center gap-2 h-[34px] px-3 rounded-md text-[13px]  text-gray-500 bg-transparent border-none cursor-pointer no-underline hover:bg-[#F3F4F6] transition-colors"
              >
                <span className="flex items-center justify-center w-[18px] h-[18px] shrink-0 text-gray-400">
                  <MessageCircle className="w-[16px] h-[16px] stroke-[1.5]" />
                </span>
                <span>{t("sidebar.whatsapp")}</span>
              </a>
              <a
                href="mailto:support@sanedservices.com"
                onClick={handleLinkClick}
                className="flex items-center gap-2 h-[34px] px-3 rounded-md text-[13px]  text-gray-500 bg-transparent border-none cursor-pointer no-underline hover:bg-[#F3F4F6] transition-colors"
              >
                <span className="flex items-center justify-center w-[18px] h-[18px] shrink-0 text-gray-400">
                  <Mail className="w-[16px] h-[16px] stroke-[1.5]" />
                </span>
                <span>{t("sidebar.emailUs")}</span>
              </a>
            </div>
          )}

          <button
            onClick={() => {
              handleLinkClick();
              logout();
            }}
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
        onClick={() => {
          handleLinkClick();
          setReferModalOpen(true);
        }}
        className="flex items-center gap-3 w-full h-10 px-3 text-[13px] hover:underline rounded-md text-sm font-medium text-[#4f46e5] transition-colors border-none bg-transparent cursor-pointer"
      >
        <span>{t("sidebar.referAFriend")}</span>
      </button>
      <ReferAFriendModal
        isOpen={referModalOpen}
        onClose={() => setReferModalOpen(false)}
      />
    </aside>
  );
}
