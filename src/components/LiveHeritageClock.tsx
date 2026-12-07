import React, { useEffect, useMemo, useState } from 'react';
import { CalendarDays, Clock } from 'lucide-react';
import { motion, useReducedMotion } from 'motion/react';
import { TIMEZONE_OPTIONS } from '../data/defaults';
import { LUXURY_EASE } from './MotionPrimitives';
import type { Language } from '../types';

interface LiveHeritageClockProps {
  lang: Language;
  timezone?: string;
  clockFormat?: '12h' | '24h';
  centered?: boolean;
}

export function getSafeTimezone(tz?: string): string {
  const candidate = (tz || '').trim() || 'Asia/Riyadh';
  try {
    new Intl.DateTimeFormat('en-US', { timeZone: candidate }).format(new Date());
    return candidate;
  } catch {
    return 'Asia/Riyadh';
  }
}

export function formatClockParts(
  date: Date,
  timeZone: string,
  clockFormat: '12h' | '24h',
  lang: Language
): { timeDigits: string; periodLabel: string } {
  const parts = new Intl.DateTimeFormat('en-US', {
    timeZone,
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hourCycle: 'h23',
  }).formatToParts(date);

  const getPart = (type: Intl.DateTimeFormatPartTypes) =>
    parts.find((p) => p.type === type)?.value || '00';

  const hour24 = Number(getPart('hour')) % 24;
  const minute = getPart('minute').padStart(2, '0');
  const second = getPart('second').padStart(2, '0');

  if (clockFormat === '24h') {
    return {
      timeDigits: `${String(hour24).padStart(2, '0')}:${minute}:${second}`,
      periodLabel: '',
    };
  }

  const hour12 = hour24 % 12 || 12;
  const isMorning = hour24 < 12;

  return {
    timeDigits: `${String(hour12).padStart(2, '0')}:${minute}:${second}`,
    periodLabel: lang === 'ar' ? (isMorning ? 'صباحاً' : 'مساءً') : isMorning ? 'AM' : 'PM',
  };
}

export const LiveHeritageClock: React.FC<LiveHeritageClockProps> = ({
  lang,
  timezone,
  clockFormat = '12h',
  centered = false,
}) => {
  const [now, setNow] = useState<Date>(() => new Date());
  const prefersReduced = useReducedMotion();
  const safeTimezone = getSafeTimezone(timezone);

  useEffect(() => {
    const id = window.setInterval(() => {
      setNow(new Date());
    }, 1000);
    return () => window.clearInterval(id);
  }, []);

  const formatted = useMemo(() => {
    const isAr = lang === 'ar';
    const { timeDigits, periodLabel } = formatClockParts(now, safeTimezone, clockFormat, lang);

    const weekdayFmt = new Intl.DateTimeFormat(isAr ? 'ar-SA' : 'en-US', {
      timeZone: safeTimezone,
      weekday: 'long',
    });

    const gregorianFmt = new Intl.DateTimeFormat(isAr ? 'ar-SA-u-nu-latn' : 'en-US', {
      timeZone: safeTimezone,
      day: 'numeric',
      month: 'long',
      year: 'numeric',
    });

    let hijriDate = '';
    try {
      const hijriFmt = new Intl.DateTimeFormat(
        isAr ? 'ar-SA-u-ca-islamic-umalqura-nu-latn' : 'en-US-u-ca-islamic-umalqura',
        {
          timeZone: safeTimezone,
          day: 'numeric',
          month: 'long',
          year: 'numeric',
        }
      );
      hijriDate = hijriFmt.format(now);
    } catch {
      const fallbackHijri = new Intl.DateTimeFormat(
        isAr ? 'ar-SA-u-ca-islamic-nu-latn' : 'en-US-u-ca-islamic',
        {
          timeZone: safeTimezone,
          day: 'numeric',
          month: 'long',
          year: 'numeric',
        }
      );
      hijriDate = fallbackHijri.format(now);
    }

    const tzOption = TIMEZONE_OPTIONS.find((opt) => opt.value === safeTimezone);
    const tzCity = tzOption
      ? isAr
        ? tzOption.labelAr.split('(')[0].replace('توقيت ', '').trim()
        : tzOption.labelEn.split('(')[0].trim()
      : safeTimezone;

    return {
      timeDigits,
      periodLabel,
      weekday: weekdayFmt.format(now),
      gregorianDate: gregorianFmt.format(now),
      hijriDate,
      tzCity,
    };
  }, [now, lang, safeTimezone, clockFormat]);

  return (
    <motion.div
      initial={prefersReduced ? false : { opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.65, delay: 0.42, ease: LUXURY_EASE }}
      className={`relative w-full max-w-2xl bg-[#070707]/90 backdrop-blur-md border border-[#C9982D]/45 rounded-2xl px-4 py-4 sm:px-6 sm:py-4.5 shadow-[0_18px_42px_-16px_rgba(0,0,0,0.9)] overflow-hidden ${
        centered ? 'mx-auto text-start' : ''
      }`}
      aria-label={
        lang === 'ar'
          ? 'الساعة الحية والتاريخ الهجري والميلادي'
          : 'Live Time, Gregorian and Hijri Date'
      }
    >
      {/* Subtle Top & Bottom Hairline Gold Trim */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute top-0 inset-x-6 h-[1px] bg-gradient-to-r from-transparent via-[#E0B85A]/60 to-transparent"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute bottom-0 inset-x-10 h-[1px] bg-gradient-to-r from-transparent via-[#C9982D]/35 to-transparent"
      />

      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3.5 sm:gap-5">
        {/* Live 12-Hour Digital Clock (strictly صباحاً / مساءً in Arabic) */}
        <div className="flex items-center justify-center sm:justify-start gap-3 shrink-0">
          <div className="w-10 h-10 rounded-xl bg-[#050505] border border-[#C9982D]/55 flex items-center justify-center text-[#EDD5A4] shrink-0">
            <Clock className="w-4 h-4 text-[#C9982D]" />
          </div>
          <div className="text-start space-y-1">
            <div className="flex items-baseline gap-2">
              <span
                className="font-mono text-lg sm:text-xl font-bold text-[#EDD5A4] tracking-tight tabular-nums leading-none"
                dir="ltr"
              >
                {formatted.timeDigits}
              </span>
              {formatted.periodLabel && (
                <span className="font-display text-sm sm:text-base font-bold text-[#E0B85A] leading-none">
                  {formatted.periodLabel}
                </span>
              )}
            </div>
            <p className="text-xs text-white font-medium leading-none">
              {formatted.weekday} <span className="text-[#C9982D] mx-1">·</span>{' '}
              <span className="text-neutral-300 font-normal">{formatted.tzCity}</span>
            </p>
          </div>
        </div>

        {/* Fine Gold Divider */}
        <div className="hidden sm:block h-10 w-[1px] bg-gradient-to-b from-transparent via-[#C9982D]/50 to-transparent shrink-0" aria-hidden="true" />
        <div
          className="sm:hidden h-[1px] w-full bg-gradient-to-r from-transparent via-[#C9982D]/40 to-transparent"
          aria-hidden="true"
        />

        {/* Gregorian & Umm al-Qura Hijri Dates */}
        <div className="flex items-center justify-center sm:justify-start gap-3 min-w-0">
          <div className="w-10 h-10 rounded-xl bg-[#050505] border border-[#C9982D]/45 flex items-center justify-center text-[#EDD5A4] shrink-0">
            <CalendarDays className="w-4 h-4 text-[#C9982D]" />
          </div>
          <div className="space-y-1 min-w-0 text-xs sm:text-[13px] leading-snug text-start">
            <p className="text-white font-semibold">
              <span className="text-[#E0B85A] font-bold">
                {lang === 'ar' ? 'التاريخ الهجري: ' : 'Hijri Date: '}
              </span>
              <span className="tabular-nums text-white">{formatted.hijriDate}</span>
            </p>
            <p className="text-neutral-300">
              <span className="text-neutral-400">
                {lang === 'ar' ? 'التاريخ الميلادي: ' : 'Gregorian Date: '}
              </span>
              <span className="tabular-nums text-neutral-200">{formatted.gregorianDate}</span>
            </p>
          </div>
        </div>
      </div>
    </motion.div>
  );
};
