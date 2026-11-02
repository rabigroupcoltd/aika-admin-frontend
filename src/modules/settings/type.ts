export interface PlatformSetting {
  key: string;
  label?: string;
  value: number;
  min?: number;
  max?: number | null;
  /** 'time' values are minutes past midnight, Lagos time. */
  format?: 'number' | 'time';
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
