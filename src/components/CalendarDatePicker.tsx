"use client";

import React, { useState, useRef, useEffect, useCallback } from "react";
import { createPortal } from "react-dom";
import { Calendar, ChevronLeft, ChevronRight, X } from "lucide-react";

interface CalendarDatePickerProps {
  value: string; // YYYY-MM-DD or ""
  onChange: (value: string) => void;
  placeholder?: string;
  required?: boolean;
  disabled?: boolean;
  min?: string; // YYYY-MM-DD
  max?: string; // YYYY-MM-DD
  className?: string;
  buttonClassName?: string;
  title?: string;
  accent?: "amber" | "orange";
  clearable?: boolean;
  id?: string;
}

const MONTH_NAMES = [
  "January",
  "February",
  "March",
  "April",
  "May",
  "June",
  "July",
  "August",
  "September",
  "October",
  "November",
  "December",
];

const SHORT_MONTHS = [
  "Jan",
  "Feb",
  "Mar",
  "Apr",
  "May",
  "Jun",
  "Jul",
  "Aug",
  "Sep",
  "Oct",
  "Nov",
  "Dec",
];

const WEEKDAYS = ["Su", "Mo", "Tu", "We", "Th", "Fr", "Sa"];

function parseYmd(ymd: string): { year: number; month: number; day: number } | null {
  if (!ymd || !/^\d{4}-\d{2}-\d{2}$/.test(ymd)) return null;
  const [y, m, d] = ymd.split("-").map(Number);
  if (!y || m < 1 || m > 12 || d < 1 || d > 31) return null;
  return { year: y, month: m - 1, day: d };
}

function toYmd(year: number, monthIndex: number, day: number): string {
  return `${year}-${String(monthIndex + 1).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
}

function getTodayYmd(): string {
  const now = new Date();
  return toYmd(now.getFullYear(), now.getMonth(), now.getDate());
}

function formatReadableYmd(ymd: string): string {
  const parsed = parseYmd(ymd);
  if (!parsed) return "";
  return `${SHORT_MONTHS[parsed.month]} ${String(parsed.day).padStart(2, "0")}, ${parsed.year}`;
}

export default function CalendarDatePicker({
  value,
  onChange,
  placeholder = "Select date...",
  required = false,
  disabled = false,
  min,
  max,
  className = "",
  buttonClassName = "",
  title,
  accent = "amber",
  clearable,
  id,
}: CalendarDatePickerProps) {
  const todayYmd = getTodayYmd();
  const initialParsed = parseYmd(value) ?? parseYmd(todayYmd)!;

  const [isOpen, setIsOpen] = useState(false);
  const [viewYear, setViewYear] = useState(initialParsed.year);
  const [viewMonth, setViewMonth] = useState(initialParsed.month);
  const [coords, setCoords] = useState<{ top: number; left: number; width: number }>({
    top: 0,
    left: 0,
    width: 288,
  });

  const triggerRef = useRef<HTMLButtonElement>(null);
  const popoverRef = useRef<HTMLDivElement>(null);

  const canClear = clearable !== undefined ? clearable : !required;

  const updatePopoverPosition = useCallback(() => {
    const el = triggerRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const popoverWidth = Math.min(304, window.innerWidth - 16);
    const estimatedHeight = 336;
    const spaceBelow = window.innerHeight - rect.bottom;
    const openAbove = spaceBelow < estimatedHeight && rect.top > spaceBelow;

    const top = openAbove
      ? Math.max(8, rect.top - estimatedHeight - 6)
      : Math.min(window.innerHeight - estimatedHeight - 8, rect.bottom + 6);

    const left = Math.max(
      8,
      Math.min(rect.left, window.innerWidth - popoverWidth - 8)
    );

    setCoords({ top, left, width: popoverWidth });
  }, []);

  const openCalendar = () => {
    if (disabled) return;
    const base = parseYmd(value) ?? parseYmd(getTodayYmd())!;
    setViewYear(base.year);
    setViewMonth(base.month);
    updatePopoverPosition();
    setIsOpen(true);
  };

  const toggleCalendar = () => {
    if (isOpen) {
      setIsOpen(false);
    } else {
      openCalendar();
    }
  };

  useEffect(() => {
    if (!isOpen) return;

    const handleMouseDown = (event: MouseEvent) => {
      const target = event.target as Node;
      if (
        triggerRef.current?.contains(target) ||
        popoverRef.current?.contains(target)
      ) {
        return;
      }
      setIsOpen(false);
    };

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setIsOpen(false);
      }
    };

    const handleReposition = () => {
      updatePopoverPosition();
    };

    document.addEventListener("mousedown", handleMouseDown);
    document.addEventListener("keydown", handleKeyDown);
    window.addEventListener("resize", handleReposition);
    window.addEventListener("scroll", handleReposition, true);

    return () => {
      document.removeEventListener("mousedown", handleMouseDown);
      document.removeEventListener("keydown", handleKeyDown);
      window.removeEventListener("resize", handleReposition);
      window.removeEventListener("scroll", handleReposition, true);
    };
  }, [isOpen, updatePopoverPosition]);

  const handlePrevMonth = () => {
    if (viewMonth === 0) {
      setViewMonth(11);
      setViewYear((y) => y - 1);
    } else {
      setViewMonth((m) => m - 1);
    }
  };

  const handleNextMonth = () => {
    if (viewMonth === 11) {
      setViewMonth(0);
      setViewYear((y) => y + 1);
    } else {
      setViewMonth((m) => m + 1);
    }
  };

  const isDateDisabled = (ymd: string): boolean => {
    if (min && ymd < min) return true;
    if (max && ymd > max) return true;
    return false;
  };

  const handleSelectYmd = (ymd: string) => {
    if (isDateDisabled(ymd)) return;
    onChange(ymd);
    setIsOpen(false);
  };

  // Build 42-day grid (6 weeks x 7 days)
  const firstDayOfWeek = new Date(viewYear, viewMonth, 1).getDay();
  const daysInCurrentMonth = new Date(viewYear, viewMonth + 1, 0).getDate();
  const daysInPrevMonth = new Date(viewYear, viewMonth, 0).getDate();

  const calendarCells: Array<{ ymd: string; day: number; inCurrentMonth: boolean }> = [];

  for (let i = firstDayOfWeek - 1; i >= 0; i--) {
    const day = daysInPrevMonth - i;
    const prevMonth = viewMonth === 0 ? 11 : viewMonth - 1;
    const prevYear = viewMonth === 0 ? viewYear - 1 : viewYear;
    calendarCells.push({
      ymd: toYmd(prevYear, prevMonth, day),
      day,
      inCurrentMonth: false,
    });
  }

  for (let day = 1; day <= daysInCurrentMonth; day++) {
    calendarCells.push({
      ymd: toYmd(viewYear, viewMonth, day),
      day,
      inCurrentMonth: true,
    });
  }

  const remaining = 42 - calendarCells.length;
  for (let day = 1; day <= remaining; day++) {
    const nextMonth = viewMonth === 11 ? 0 : viewMonth + 1;
    const nextYear = viewMonth === 11 ? viewYear + 1 : viewYear;
    calendarCells.push({
      ymd: toYmd(nextYear, nextMonth, day),
      day,
      inCurrentMonth: false,
    });
  }

  const currentYearNum = new Date().getFullYear();
  const minYear = Math.min(1980, viewYear - 5);
  const maxYear = Math.max(currentYearNum + 25, viewYear + 5);
  const yearOptions: number[] = [];
  for (let y = minYear; y <= maxYear; y++) {
    yearOptions.push(y);
  }

  const activeRingClass =
    accent === "orange"
      ? "focus:border-orange-500/70"
      : "focus:border-amber-500/70";
  const selectedBgClass =
    accent === "orange"
      ? "bg-orange-500 text-zinc-950 font-black shadow-md shadow-orange-500/20"
      : "bg-amber-500 text-zinc-950 font-black shadow-md shadow-amber-500/20";
  const iconColorClass =
    accent === "orange" ? "text-orange-400" : "text-amber-500";
  const todayRingClass =
    accent === "orange"
      ? "ring-1 ring-orange-500/60 text-orange-300"
      : "ring-1 ring-amber-500/60 text-amber-300";

  const formattedDisplay = formatReadableYmd(value);

  return (
    <div className={`relative ${className}`}>
      {/* Native required validation proxy */}
      {required && (
        <input
          type="text"
          tabIndex={-1}
          readOnly
          required
          value={value}
          onChange={() => {}}
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 w-full h-full opacity-0"
        />
      )}

      <button
        ref={triggerRef}
        id={id}
        type="button"
        disabled={disabled}
        title={title}
        onClick={toggleCalendar}
        aria-expanded={isOpen}
        aria-haspopup="dialog"
        className={`w-full flex items-center justify-between gap-2 px-3 py-2 bg-zinc-950 border border-zinc-800 rounded-xl text-xs text-left transition cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed ${activeRingClass} ${
          isOpen
            ? accent === "orange"
              ? "border-orange-500/70"
              : "border-amber-500/70"
            : "hover:border-zinc-700"
        } ${buttonClassName}`}
      >
        <span className="flex items-center gap-2 min-w-0">
          <Calendar className={`w-3.5 h-3.5 shrink-0 ${iconColorClass}`} />
          <span
            className={`truncate font-medium ${
              formattedDisplay ? "text-white" : "text-zinc-500"
            }`}
          >
            {formattedDisplay || placeholder}
          </span>
        </span>

        {canClear && value && !disabled && (
          <span
            role="button"
            tabIndex={0}
            aria-label="Clear date"
            title="Clear date"
            onClick={(e) => {
              e.stopPropagation();
              onChange("");
            }}
            onKeyDown={(e) => {
              if (e.key === "Enter" || e.key === " ") {
                e.preventDefault();
                e.stopPropagation();
                onChange("");
              }
            }}
            className="p-0.5 rounded-md text-zinc-500 hover:text-white hover:bg-zinc-800 transition shrink-0"
          >
            <X className="w-3 h-3" />
          </span>
        )}
      </button>

      {isOpen &&
        typeof document !== "undefined" &&
        createPortal(
          <div
            ref={popoverRef}
            role="dialog"
            aria-label="Calendar date picker"
            style={{
              position: "fixed",
              top: coords.top,
              left: coords.left,
              width: coords.width,
              zIndex: 9999,
            }}
            className="bg-zinc-900 border border-zinc-700/90 rounded-2xl shadow-2xl shadow-black/70 p-3.5 text-white select-none animate-in fade-in zoom-in-95 duration-150"
          >
            {/* Header: Month / Year controls */}
            <div className="flex items-center justify-between gap-1.5 mb-3">
              <button
                type="button"
                onClick={handlePrevMonth}
                className="p-1.5 rounded-lg bg-zinc-950 border border-zinc-800 text-zinc-400 hover:text-white hover:border-zinc-700 transition cursor-pointer"
                aria-label="Previous month"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>

              <div className="flex items-center gap-1.5 flex-1 justify-center">
                <select
                  value={viewMonth}
                  onChange={(e) => setViewMonth(Number(e.target.value))}
                  aria-label="Select month"
                  className="bg-zinc-950 border border-zinc-800 rounded-lg px-2 py-1 text-xs font-bold text-white focus:outline-none focus:border-amber-500/60 cursor-pointer"
                >
                  {MONTH_NAMES.map((mName, idx) => (
                    <option key={mName} value={idx}>
                      {mName}
                    </option>
                  ))}
                </select>

                <select
                  value={viewYear}
                  onChange={(e) => setViewYear(Number(e.target.value))}
                  aria-label="Select year"
                  className="bg-zinc-950 border border-zinc-800 rounded-lg px-2 py-1 text-xs font-bold text-white focus:outline-none focus:border-amber-500/60 cursor-pointer"
                >
                  {yearOptions.map((yr) => (
                    <option key={yr} value={yr}>
                      {yr}
                    </option>
                  ))}
                </select>
              </div>

              <button
                type="button"
                onClick={handleNextMonth}
                className="p-1.5 rounded-lg bg-zinc-950 border border-zinc-800 text-zinc-400 hover:text-white hover:border-zinc-700 transition cursor-pointer"
                aria-label="Next month"
              >
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>

            {/* Weekday Header */}
            <div className="grid grid-cols-7 gap-1 mb-1.5 text-center">
              {WEEKDAYS.map((wd) => (
                <div
                  key={wd}
                  className="text-[10px] font-bold uppercase tracking-wider text-zinc-500 py-1"
                >
                  {wd}
                </div>
              ))}
            </div>

            {/* Day Grid */}
            <div className="grid grid-cols-7 gap-1">
              {calendarCells.map((cell) => {
                const isSelected = value === cell.ymd;
                const isToday = todayYmd === cell.ymd;
                const isCellDisabled = isDateDisabled(cell.ymd);

                return (
                  <button
                    key={cell.ymd}
                    type="button"
                    disabled={isCellDisabled}
                    onClick={() => handleSelectYmd(cell.ymd)}
                    className={`h-8 rounded-lg text-xs transition flex items-center justify-center cursor-pointer disabled:opacity-30 disabled:cursor-not-allowed ${
                      isSelected
                        ? selectedBgClass
                        : isToday
                        ? `bg-zinc-950 font-bold ${todayRingClass} hover:bg-zinc-800`
                        : cell.inCurrentMonth
                        ? "text-zinc-200 hover:bg-zinc-800 font-medium"
                        : "text-zinc-600 hover:bg-zinc-800/60 hover:text-zinc-400"
                    }`}
                  >
                    {cell.day}
                  </button>
                );
              })}
            </div>

            {/* Footer Quick Actions */}
            <div className="flex items-center justify-between gap-2 mt-3 pt-2.5 border-t border-zinc-800">
              <button
                type="button"
                disabled={isDateDisabled(todayYmd)}
                onClick={() => handleSelectYmd(todayYmd)}
                className={`text-[11px] font-bold px-2.5 py-1 rounded-lg bg-zinc-950 border border-zinc-800 hover:border-zinc-700 transition cursor-pointer disabled:opacity-40 ${
                  accent === "orange"
                    ? "text-orange-400 hover:text-orange-300"
                    : "text-amber-400 hover:text-amber-300"
                }`}
              >
                Today
              </button>

              <div className="flex items-center gap-1.5">
                {canClear && value && (
                  <button
                    type="button"
                    onClick={() => {
                      onChange("");
                      setIsOpen(false);
                    }}
                    className="text-[11px] font-semibold px-2.5 py-1 rounded-lg text-zinc-400 hover:text-white hover:bg-zinc-800 transition cursor-pointer"
                  >
                    Clear
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => setIsOpen(false)}
                  className="text-[11px] font-semibold px-2.5 py-1 rounded-lg text-zinc-400 hover:text-white hover:bg-zinc-800 transition cursor-pointer"
                >
                  Close
                </button>
              </div>
            </div>
          </div>,
          document.body
        )}
    </div>
  );
}
