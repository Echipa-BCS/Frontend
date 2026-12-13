import type { AffectedRezervareDto } from '../../types';

export interface FeedbackMessage {
  type: 'success' | 'error';
  text: string;
}

export interface ParsedApiError {
  status?: number;
  message: string;
  affectedReservations?: AffectedRezervareDto[];
}

export function extractApiError(err: unknown, fallback: string): ParsedApiError {
  if (typeof err === 'object' && err !== null) {
    const e = err as {
      status?: number;
      message?: string;
      error?: string;
      affectedReservations?: AffectedRezervareDto[];
      response?: {
        status?: number;
        data?: {
          error?: string;
          message?: string;
          affectedReservations?: AffectedRezervareDto[];
        };
      };
    };

    const status = e.response?.status ?? e.status;
    const rawMessage =
      e.response?.data?.error ||
      e.response?.data?.message ||
      e.error ||
      (e.message && !e.message.startsWith('Request failed with status code')
        ? e.message
        : undefined);

    const affectedReservations =
      e.response?.data?.affectedReservations ?? e.affectedReservations;

    return {
      status,
      message: rawMessage || fallback,
      affectedReservations,
    };
  }

  return { message: fallback };
}

export function formatDateTimeRo(isoString: string, locale = 'ro-RO'): string {
  const date = new Date(isoString);
  if (Number.isNaN(date.getTime())) return isoString;
  return date.toLocaleString(locale, {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

export function formatPriceRon(value: number): string {
  return `${value.toFixed(2)} RON`;
}