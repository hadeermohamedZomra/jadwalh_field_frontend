import type { MemberSchedule, PermissionLevel } from "./types";

export const DAY_KEYS = [
  "sunday",
  "monday",
  "tuesday",
  "wednesday",
  "thursday",
  "friday",
  "saturday",
] as const;

export type DayKey = (typeof DAY_KEYS)[number];

export const DAY_LABEL_IDS: Record<DayKey, string> = {
  sunday: "settings.sunday",
  monday: "settings.monday",
  tuesday: "settings.tuesday",
  wednesday: "settings.wednesday",
  thursday: "settings.thursday",
  friday: "settings.friday",
  saturday: "settings.saturday",
};

export const DEFAULT_MEMBER_SCHEDULE: MemberSchedule = {
  sunday: { is_open: 1, start: "09:00", end: "17:00" },
  monday: { is_open: 1, start: "09:00", end: "17:00" },
  tuesday: { is_open: 1, start: "09:00", end: "17:00" },
  wednesday: { is_open: 1, start: "09:00", end: "17:00" },
  thursday: { is_open: 1, start: "09:00", end: "17:00" },
  friday: { is_open: 0, start: null, end: null },
  saturday: { is_open: 0, start: null, end: null },
};

export const PERMISSION_OPTIONS: {
  value: PermissionLevel;
  labelId: string;
  descId: string;
}[] = [
  {
    value: "Limited Worker",
    labelId: "addMember.limitedWorker",
    descId: "addMember.limitedWorkerDesc",
  },
  {
    value: "Worker",
    labelId: "addMember.worker",
    descId: "addMember.workerDesc",
  },
  {
    value: "Dispatcher",
    labelId: "addMember.dispatcher",
    descId: "addMember.dispatcherDesc",
  },
  {
    value: "Manager",
    labelId: "addMember.manager",
    descId: "addMember.managerDesc",
  },
];
