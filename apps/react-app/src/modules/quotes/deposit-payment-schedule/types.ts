export interface DepositPaymentScheduleRow {
  id: string;
  description?: string;
  value: number;
}

export interface DepositPaymentConfig {
  mode: number;
  valueType: number;
  value: number;
  description?: string;
  isDepositRequired: boolean;
  rows: DepositPaymentScheduleRow[];
}

export interface DepositPaymentScheduleApiPayload {
  payment_schedule_mode: number;
  payment_schedule_value_type: number;
  payment_schedule_value: number;
  payment_schedule_description?: string;
  is_deposit_required?: number;
  payment_schedule_rows?: Array<{
    description?: string;
    value: number;
  }>;
}

export interface DepositPaymentDraftState {
  mode: number | null;
  valueType: number;
  value: number;
  description: string;
  isDepositRequired: boolean;
  rows: DepositPaymentScheduleRow[];
}
