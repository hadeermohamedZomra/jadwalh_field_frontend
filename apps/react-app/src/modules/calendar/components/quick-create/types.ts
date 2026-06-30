export type QuickCreateMode = "request" | "job";

export interface QuickCreateSchedule {
  isUnscheduled: boolean;
  isAnytime: boolean;
  startDate: string;
  endDate: string;
  startTime: string;
  endTime: string;
  durationHours: number;
}

export interface QuickCreateLineItem {
  /** Internal key generated at selection time */
  id: string;
  catalogId: string;
  title: string;
  description?: string;
  unitPrice?: number;
  currency?: string;
  type: "service" | "product";
}

export interface QuickCreateFormState {
  mode: QuickCreateMode;
  clientId: string;
  propertyId: string;
  clientName: string;
  propertyText: string;
  title: string;
  /** Job number digits only (Job tab). Maps to top-level `number` on create. */
  jobNumber: string;
  instructions: string;
  showInstructions: boolean;
  lineItems: QuickCreateLineItem[];
  assignedUserIds: string[];
  schedule: QuickCreateSchedule;
}

/** Data from the calendar cell click or toolbar Add button to prefill the popover */
export interface QuickCreateSlot {
  /** Date of the clicked cell */
  date: Date;
  /** "HH:mm" — from Day/Week cell click; absent for Month */
  startTime?: string;
  /** "HH:mm" — from Day/Week cell click; absent for Month */
  endTime?: string;
  /** Calendar view at the time of the click — drives highlight drag behaviour */
  calendarView: "Month" | "Week" | "Day" | string;
}

export interface QuickCreateTriggerState {
  isOpen: boolean;
  slot: QuickCreateSlot | null;
  /** Pre-select Request or Job tab when opening from toolbar */
  initialMode?: QuickCreateMode;
  /** Viewport position to anchor the initial popover placement */
  anchorLeft: number;
  anchorTop: number;
  /** Pre-select assignees from the calendar user filter when opening */
  prefillAssignedUserIds?: string[];
}

/** Default for toolbar open: both Schedule Later and Anytime are checked, no date. */
export const DEFAULT_SCHEDULE: QuickCreateSchedule = {
  isUnscheduled: true,
  isAnytime: true,
  startDate: "",
  endDate: "",
  startTime: "",
  endTime: "",
  durationHours: 1,
};

export const DEFAULT_FORM_STATE: QuickCreateFormState = {
  mode: "request",
  clientId: "",
  propertyId: "",
  clientName: "",
  propertyText: "",
  title: "",
  jobNumber: "",
  instructions: "",
  showInstructions: false,
  lineItems: [],
  assignedUserIds: [],
  schedule: DEFAULT_SCHEDULE,
};
