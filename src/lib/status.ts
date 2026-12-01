// One vocabulary for appointment and booking-request states, so every screen labels and colours them the same way.
export type StatusTone = 'success' | 'warning' | 'error' | 'info' | 'neutral';

const appointmentStatuses: Record<string, { label: string; tone: StatusTone }> = {
  PENDING: { label: 'Pending', tone: 'warning' },
  CONFIRMED: { label: 'Confirmed', tone: 'info' },
  CHECKED_IN: { label: 'Checked in', tone: 'warning' },
  COMPLETED: { label: 'Completed', tone: 'success' },
  NO_SHOW: { label: 'No-show', tone: 'error' },
  CANCELLED: { label: 'Cancelled', tone: 'error' },
};

const requestStatuses: Record<string, { label: string; tone: StatusTone }> = {
  PENDING: { label: 'Awaiting approval', tone: 'warning' },
  APPROVED: { label: 'Approved', tone: 'success' },
  DECLINED: { label: 'Declined', tone: 'error' },
  EXPIRED: { label: 'Expired', tone: 'neutral' },
  CANCELLED: { label: 'Withdrawn', tone: 'neutral' },
};

const humanize = (value: string) =>
  value.charAt(0).toUpperCase() + value.slice(1).toLowerCase().replace(/_/g, ' ');

const normalize = (status?: string | null) => (status ?? '').toUpperCase();

export const appointmentStatus = (status?: string | null) =>
  appointmentStatuses[normalize(status)] ?? { label: status ? humanize(status) : 'Unknown', tone: 'neutral' as StatusTone };

export const requestStatus = (status?: string | null) =>
  requestStatuses[normalize(status)] ?? { label: status ? humanize(status) : 'Unknown', tone: 'neutral' as StatusTone };

const badgeClasses: Record<StatusTone, string> = {
  success: 'badge-success',
  warning: 'badge-warning',
  error: 'badge-error',
  info: 'badge-info',
  neutral: 'badge-neutral',
};

export const badgeClass = (tone: StatusTone) => badgeClasses[tone];
