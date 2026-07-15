"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter, useParams } from "next/navigation";
import {
  ArrowLeft,
  ArrowRight,
  MapPin,
  BadgeCheck,
  Clock,
  User,
} from "lucide-react";
import { toast } from "react-toastify";
import { useTranslation } from "react-i18next";
import { StatusPill } from "@/app/components/StatusPill";
import { Surface } from "@/app/components/Surface";
import { useLayout } from "@/app/contexts/LayoutContext";
import { useLang } from "@/app/contexts/LangContext";
import { useTenant } from "@/app/hooks/useTenant";
import {
  useAppointmentDetail,
  useConfirmAppointment,
  mapStatusToVariant,
} from "@/app/services";
import { AppointmentDetailSkeleton } from "./AppointmentDetailSkeleton";

function getInitials(firstName?: string, lastName?: string): string {
  const f = (firstName ?? "").trim().charAt(0);
  const l = (lastName ?? "").trim().charAt(0);
  return (f + l).toUpperCase() || "?";
}

const AVATAR_COLORS = [
  "#4f46e5",
  "#7c3aed",
  "#2563eb",
  "#0891b2",
  "#059669",
  "#d97706",
  "#dc2626",
  "#db2777",
];

function avatarColor(name: string): string {
  let hash = 0;
  for (let i = 0; i < name.length; i++) {
    hash = name.charCodeAt(i) + ((hash << 5) - hash);
  }
  return AVATAR_COLORS[Math.abs(hash) % AVATAR_COLORS.length];
}

export function AppointmentDetailsPage() {
  const router = useRouter();
  const params = useParams();
  const appointmentId = params?.appointmentId as string;
  const { t } = useTranslation();
  const { path } = useTenant();
  const { isRTL } = useLang();

  const { setHideSidebar } = useLayout();
  const { data: appointment, isPending } = useAppointmentDetail(appointmentId);
  const confirmMutation = useConfirmAppointment();

  useEffect(() => {
    setHideSidebar(true);
    return () => setHideSidebar(false);
  }, [setHideSidebar]);

  const handleBack = () => {
    router.push(path("/clienthub/appointments"));
  };

  const handleConfirm = () => {
    if (!appointment) return;
    confirmMutation.mutate(appointment.id, {
      onSuccess: () => {
        toast.success(t("appointments.details.confirmSuccess"));
      },
      onError: () => {
        toast.error(t("appointments.details.confirmError"));
      },
    });
  };

  const headingDate = useMemo(() => {
    if (!appointment?.startDate) return "";
    try {
      const parts = appointment.startDate.split("/");
      const d = new Date(
        Number(parts[2]),
        Number(parts[1]) - 1,
        Number(parts[0]),
      );
      return d.toLocaleDateString(isRTL ? "ar-SA" : "en-US", {
        weekday: "long",
        year: "numeric",
        month: "long",
        day: "numeric",
      });
    } catch {
      return appointment.startDate;
    }
  }, [appointment?.startDate, isRTL]);

  const isUpcoming = useMemo(() => {
    if (!appointment?.statusKey) return false;
    return appointment.statusKey === 4;
  }, [appointment?.statusKey]);

  const showConfirmButton =
    appointment && !appointment.isConfirmed && isUpcoming;

  console.log(appointment);

  return (
    <div className="mx-auto w-full max-w-[720px] p-4 md:py-8 md:px-0">
      <div className="mb-6 flex items-center gap-3">
        <button
          onClick={handleBack}
          aria-label="Back"
          className="flex size-8 items-center justify-center rounded-lg text-gray-700 hover:bg-gray-100 bg-transparent border-none cursor-pointer shrink-0"
        >
          {isRTL ? (
            <ArrowRight size={20} strokeWidth={1.8} />
          ) : (
            <ArrowLeft size={20} strokeWidth={1.8} />
          )}
        </button>
        <h1 className="text-[20px] font-bold tracking-tight text-gray-900">
          {isPending ? (
            <span className="inline-block h-5 w-64 animate-pulse rounded bg-gray-200" />
          ) : (
            <>
              {t("appointments.details.heading")} {headingDate}
            </>
          )}
        </h1>
      </div>

      <div className="flex flex-col gap-6">
        {isPending ? (
          <AppointmentDetailSkeleton />
        ) : appointment ? (
          <>
            <div className="flex items-center gap-3 bg-white p-4 rounded-lg">
              <span className="flex w-10 h-10 shrink-0 bg-[#efeeff] rounded-[10px] items-center justify-center text-gray-400">
                <MapPin size={18} color="#4f46e5" strokeWidth={1.6} />
              </span>
              <div>
                <div className="text-sm font-semibold text-gray-900">
                  {appointment.location || "—"}
                </div>
                {/* <div className="text-[13px] text-gray-500">
                  {[
                    appointment.address?.street,
                    appointment.address?.city,
                    appointment.address?.province,
                  ]
                    .filter(Boolean)
                    .join(', ') || '—'}
                </div> */}
              </div>
            </div>

            <Surface
              title={t("appointments.details.overview")}
              leftSideContent={
                appointment.isConfirmed && (
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-green-50 px-2.5 py-0.5 text-xs font-medium text-green-700">
                    <BadgeCheck size={14} strokeWidth={1.8} />
                    {t("appointments.details.confirmed")}
                  </span>
                )
              }
            >
              <div className="mb-5 flex flex-wrap items-center gap-3">
                <StatusPill
                  label={appointment.statusLabel}
                  variant={mapStatusToVariant(appointment.statusKey)}
                />
              </div>

              {appointment.startDate && (
                <>
                  <div className="mb-5 grid grid-cols-2 gap-4">
                    {appointment.startTime && (
                      <div className="flex flex-col gap-1">
                        <div className="text-xs tracking-[.5px] text-gray-500">
                          {t("appointments.details.time")}
                        </div>
                        <div className="text-sm font-semibold text-gray-900 flex items-center gap-1.5">
                          <Clock
                            size={14}
                            className="text-gray-400"
                            strokeWidth={1.8}
                          />
                          {appointment.startTime}
                        </div>
                      </div>
                    )}
                  </div>
                  <div className="h-px bg-gray-200" />
                </>
              )}

              <div className="mt-5">
                <div className="text-xs tracking-[.5px] text-gray-500 mb-3">
                  {t("appointments.details.whosComing")}
                </div>
                {appointment.teamMembers.length > 0 ? (
                  <div className="flex flex-wrap gap-6">
                    {appointment.teamMembers.map((member) => {
                      const fullName =
                        `${member.first_name ?? ""} ${member.last_name ?? ""}`.trim();
                      ("?");
                      return (
                        <div
                          key={member.id}
                          className="flex flex-col items-center gap-2"
                        >
                          {member.image ? (
                            <img
                              src={member.image}
                              alt={fullName}
                              className="size-14 rounded-full object-cover"
                            />
                          ) : (
                            <div
                              className="flex size-14 items-center justify-center rounded-full text-sm font-semibold text-white"
                              style={{ backgroundColor: avatarColor(fullName) }}
                            >
                              {getInitials(member.first_name, member.last_name)}
                            </div>
                          )}
                          <span className="text-xs font-medium text-gray-700 max-w-[80px] truncate">
                            {fullName}
                          </span>
                        </div>
                      );
                    })}
                  </div>
                ) : (
                  <div className="flex items-center gap-2 text-sm text-gray-400">
                    <User size={16} strokeWidth={1.8} />
                    {t("appointments.details.noTeamAssigned")}
                  </div>
                )}
              </div>
            </Surface>

            {showConfirmButton && (
              <button
                onClick={handleConfirm}
                disabled={confirmMutation.isPending}
                className="w-full rounded-xl bg-[#000000] px-4 py-3 text-sm font-semibold text-white border-none cursor-pointer transition-colors hover:bg-[#000000]/90 disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {confirmMutation.isPending
                  ? t("appointments.details.confirming")
                  : t("appointments.details.confirmButton")}
              </button>
            )}
          </>
        ) : null}
      </div>
    </div>
  );
}
