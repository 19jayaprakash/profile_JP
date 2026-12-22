import { useEffect, useState } from 'react';

export interface RealtimeClockValue {
  /** 24-hour IST time with seconds, e.g. "18:42:09" */
  time: string;
  /** 24-hour IST time without seconds, e.g. "18:42" */
  shortTime: string;
  /** Full 4-digit year in IST, e.g. 2026 */
  year: number;
  /** Compact editorial year label, e.g. "2K26" */
  yearLabel: string;
  /** Short localized date in IST, e.g. "22 Dec 2026" */
  dateLabel: string;
}

const TIME_ZONE = 'Asia/Kolkata';

const timeFormatter = new Intl.DateTimeFormat('en-IN', {
  timeZone: TIME_ZONE,
  hour: '2-digit',
  minute: '2-digit',
  second: '2-digit',
  hour12: false,
});

const shortTimeFormatter = new Intl.DateTimeFormat('en-IN', {
  timeZone: TIME_ZONE,
  hour: '2-digit',
  minute: '2-digit',
  hour12: false,
});

const yearFormatter = new Intl.DateTimeFormat('en-IN', {
  timeZone: TIME_ZONE,
  year: 'numeric',
});

const dateFormatter = new Intl.DateTimeFormat('en-IN', {
  timeZone: TIME_ZONE,
  day: '2-digit',
  month: 'short',
  year: 'numeric',
});

function formatSnapshot(now: Date): RealtimeClockValue {
  const rawYear = Number(yearFormatter.format(now));
  const year = Number.isFinite(rawYear) && rawYear > 0 ? rawYear : now.getFullYear();
  const yearLabel =
    year >= 2000 && year < 2100 ? `2K${String(year).slice(-2)}` : String(year);

  return {
    time: timeFormatter.format(now),
    shortTime: shortTimeFormatter.format(now),
    year,
    yearLabel,
    dateLabel: dateFormatter.format(now),
  };
}

/**
 * Provides a live Bengaluru (IST) clock and dynamic year label that
 * updates every second in real time without requiring a page reload.
 */
export function useRealtimeClock(): RealtimeClockValue {
  const [clock, setClock] = useState<RealtimeClockValue>(() => formatSnapshot(new Date()));

  useEffect(() => {
    let timerId: number | undefined;

    const tick = () => {
      setClock(formatSnapshot(new Date()));
      const delay = 1000 - (Date.now() % 1000);
      timerId = window.setTimeout(tick, Math.max(250, delay));
    };

    const delay = 1000 - (Date.now() % 1000);
    timerId = window.setTimeout(tick, Math.max(250, delay));

    return () => {
      if (timerId !== undefined) {
        window.clearTimeout(timerId);
      }
    };
  }, []);

  return clock;
}
