import { RaceTemplate, RaceRun, Task } from '../types/race';

/**
 * Returns a local calendar date string key in 'YYYY-MM-DD' format.
 */
export function getLocalDateKey(date: Date = new Date()): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

/**
 * Checks whether two dates fall on the exact same local calendar day.
 */
export function isSameLocalDay(d1: Date, d2: Date): boolean {
  return getLocalDateKey(d1) === getLocalDateKey(d2);
}

/**
 * Checks whether a specific race run was completed on today's local date.
 */
export function isRunCompletedToday(
  run: RaceRun,
  todayKey: string = getLocalDateKey()
): boolean {
  if (run.status !== 'completed') return false;
  const timestamp = run.completedAt || run.startedAt;
  if (!timestamp) return false;
  return getLocalDateKey(new Date(timestamp)) === todayKey;
}

/**
 * Determines whether a race template is considered "Done for Today".
 *
 * Rules:
 * 1. Archived templates are not "Done for Today" (they belong to "Archived").
 * 2. If explicitly marked as active today (manualActiveDate === todayKey), returns false.
 * 3. If explicitly marked as done today (manualDoneDate === todayKey), returns true.
 * 4. Otherwise, returns true if there is at least one completed run for this template on today's local date.
 *
 * When the next calendar day arrives (todayKey changes), all checks against todayKey
 * automatically evaluate to false unless new runs are completed on that new day,
 * naturally moving races back to "Active".
 */
export function isTemplateDoneToday(
  template: RaceTemplate,
  runs: RaceRun[],
  todayKey: string = getLocalDateKey()
): boolean {
  if (template.isArchived) return false;
  if (template.manualActiveDate === todayKey) return false;
  if (template.manualDoneDate === todayKey) return true;

  return runs.some((run) => {
    if (run.templateId !== template.id || run.status !== 'completed') return false;
    const runTimestamp = run.completedAt || run.startedAt;
    if (!runTimestamp) return false;
    return getLocalDateKey(new Date(runTimestamp)) === todayKey;
  });
}

/**
 * Checks whether a given date/time is at or past a cutoff time string in 'HH:MM' (24-hour) format.
 * Defaults to '21:00' (9:00 PM).
 */
export function isPastCutoffTime(cutoffTimeStr: string = '21:00', date: Date = new Date()): boolean {
  if (!cutoffTimeStr) return false;
  const parts = cutoffTimeStr.split(':');
  const cutoffHour = parseInt(parts[0], 10);
  const cutoffMinute = parseInt(parts[1] || '0', 10);

  if (isNaN(cutoffHour)) return false;

  const currentMinutes = date.getHours() * 60 + date.getMinutes();
  const cutoffMinutes = cutoffHour * 60 + (isNaN(cutoffMinute) ? 0 : cutoffMinute);

  return currentMinutes >= cutoffMinutes;
}

/**
 * Formats a 24-hour 'HH:MM' time string into friendly 12-hour format, e.g. '21:00' -> '9:00 PM'.
 */
export function formatCutoffTimeDisplay(cutoffTimeStr: string = '21:00'): string {
  if (!cutoffTimeStr) return '9:00 PM';
  const parts = cutoffTimeStr.split(':');
  const hour = parseInt(parts[0], 10);
  const minute = parseInt(parts[1] || '0', 10);
  if (isNaN(hour)) return '9:00 PM';

  const ampm = hour >= 12 ? 'PM' : 'AM';
  const displayHour = hour % 12 === 0 ? 12 : hour % 12;
  const displayMinute = minute.toString().padStart(2, '0');
  return `${displayHour}:${displayMinute} ${ampm}`;
}

/**
 * Returns local clock time as 24-hour 'HH:MM' for HTML time inputs.
 */
export function getCurrentTimeHHMM(date: Date = new Date()): string {
  const hours = String(date.getHours()).padStart(2, '0');
  const minutes = String(date.getMinutes()).padStart(2, '0');
  return `${hours}:${minutes}`;
}

/**
 * Given a start 'HH:MM' string and an offset in seconds, computes the projected clock time
 * and day rollover count (e.g. +1d if crossing midnight).
 */
export function formatClockTimeFromOffset(
  startHHMM: string,
  offsetSeconds: number
): { formatted: string; dayOffset: number } {
  const parts = (startHHMM || '00:00').split(':');
  const parsedHour = parseInt(parts[0], 10);
  const parsedMinute = parseInt(parts[1] || '0', 10);
  const baseHour = isNaN(parsedHour) ? 0 : Math.max(0, Math.min(23, parsedHour));
  const baseMinute = isNaN(parsedMinute) ? 0 : Math.max(0, Math.min(59, parsedMinute));

  const safeOffset = Math.max(0, Math.floor(offsetSeconds));
  const totalSeconds = baseHour * 3600 + baseMinute * 60 + safeOffset;
  const dayOffset = Math.floor(totalSeconds / 86400);
  const secondsInDay = totalSeconds % 86400;

  const hour24 = Math.floor(secondsInDay / 3600);
  const minute = Math.floor((secondsInDay % 3600) / 60);
  const second = secondsInDay % 60;

  const ampm = hour24 >= 12 ? 'PM' : 'AM';
  const displayHour = hour24 % 12 === 0 ? 12 : hour24 % 12;
  const displayMinute = String(minute).padStart(2, '0');
  const formatted =
    second > 0
      ? `${displayHour}:${displayMinute}:${String(second).padStart(2, '0')} ${ampm}`
      : `${displayHour}:${displayMinute} ${ampm}`;

  return { formatted, dayOffset };
}

export interface TaskTimeEstimate {
  startFormatted: string;
  endFormatted: string;
  endDayOffset: number;
  isSkipped: boolean;
}

export interface SequenceTimeEstimates {
  byTaskId: Record<string, TaskTimeEstimate>;
  raceEndFormatted: string;
  raceEndDayOffset: number;
}

/**
 * Computes sequential start and completion clock times for each task in a sequence.
 * Disabled tasks do not advance the cumulative timeline.
 */
export function computeTaskTimeEstimates(
  startHHMM: string,
  tasks: Pick<Task, 'id' | 'durationSeconds' | 'enabled'>[]
): SequenceTimeEstimates {
  const byTaskId: Record<string, TaskTimeEstimate> = {};
  let cumulativeSeconds = 0;

  for (const task of tasks) {
    if (!task.enabled) {
      const current = formatClockTimeFromOffset(startHHMM, cumulativeSeconds);
      byTaskId[task.id] = {
        startFormatted: current.formatted,
        endFormatted: current.formatted,
        endDayOffset: current.dayOffset,
        isSkipped: true,
      };
      continue;
    }

    const start = formatClockTimeFromOffset(startHHMM, cumulativeSeconds);
    cumulativeSeconds += Math.max(0, Math.floor(task.durationSeconds || 0));
    const end = formatClockTimeFromOffset(startHHMM, cumulativeSeconds);

    byTaskId[task.id] = {
      startFormatted: start.formatted,
      endFormatted: end.formatted,
      endDayOffset: end.dayOffset,
      isSkipped: false,
    };
  }

  const raceEnd = formatClockTimeFromOffset(startHHMM, cumulativeSeconds);
  return {
    byTaskId,
    raceEndFormatted: raceEnd.formatted,
    raceEndDayOffset: raceEnd.dayOffset,
  };
}
