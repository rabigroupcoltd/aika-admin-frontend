export interface PlatformSetting {
  key: string;
  label?: string;
  value: number;
  min?: number;
  max?: number | null;
  /** 'time' values are minutes past midnight, Lagos time. 'toggle' values are 0 (off) or 1 (on). */
  format?: 'number' | 'time' | 'toggle';
  description: string;
  updatedAt: string | null;
}

export interface UpdatePlatformSettingVariables {
  key: string;
  value: number;
}

export interface WorkHours {
  startMinute: number;
  endMinute: number;
  start: string;
  end: string;
  timezone: string;
  open: boolean;
}
