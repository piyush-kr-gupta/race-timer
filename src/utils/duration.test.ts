import { describe, it, expect } from 'vitest';
import { parseDurationToSeconds, formatTime, formatDurationHuman, formatDurationSpoken, formatTabTitleTime } from './duration';

describe('parseDurationToSeconds', () => {
  it('parses colon format mm:ss correctly', () => {
    expect(parseDurationToSeconds('5:00')).toBe(300);
    expect(parseDurationToSeconds('05:00')).toBe(300);
    expect(parseDurationToSeconds('0:45')).toBe(45);
    expect(parseDurationToSeconds('12:34')).toBe(754);
  });

  it('parses colon format hh:mm:ss correctly', () => {
    expect(parseDurationToSeconds('1:30:00')).toBe(5400);
    expect(parseDurationToSeconds('01:00:00')).toBe(3600);
    expect(parseDurationToSeconds('2:15:30')).toBe(8130);
  });

  it('parses unit suffixes correctly', () => {
    expect(parseDurationToSeconds('5m')).toBe(300);
    expect(parseDurationToSeconds('5min')).toBe(300);
    expect(parseDurationToSeconds('5mins')).toBe(300);
    expect(parseDurationToSeconds('1h')).toBe(3600);
    expect(parseDurationToSeconds('1hr')).toBe(3600);
    expect(parseDurationToSeconds('90s')).toBe(90);
    expect(parseDurationToSeconds('45sec')).toBe(45);
    expect(parseDurationToSeconds('1h 30m')).toBe(5400);
    expect(parseDurationToSeconds('2m 15s')).toBe(135);
  });

  it('parses pure integers appropriately', () => {
    // 5 minutes
    expect(parseDurationToSeconds('5')).toBe(300);
    expect(parseDurationToSeconds(5)).toBe(5); // number input is raw seconds
    expect(parseDurationToSeconds('25')).toBe(1500);
    // 90 minutes
    expect(parseDurationToSeconds('90')).toBe(5400);
    // > 180 treated as raw seconds
    expect(parseDurationToSeconds('300')).toBe(300);
  });

  it('handles invalid or empty inputs gracefully', () => {
    expect(parseDurationToSeconds('')).toBe(0);
    expect(parseDurationToSeconds(null)).toBe(0);
    expect(parseDurationToSeconds(undefined)).toBe(0);
    expect(parseDurationToSeconds('abc')).toBe(0);
    expect(parseDurationToSeconds('-10')).toBe(0);
  });
});

describe('formatTime', () => {
  it('formats standard mm:ss', () => {
    expect(formatTime(300)).toBe('05:00');
    expect(formatTime(45)).toBe('00:45');
    expect(formatTime(0)).toBe('00:00');
  });

  it('formats hours when duration >= 3600 or forced', () => {
    expect(formatTime(3600)).toBe('1:00:00');
    expect(formatTime(5400)).toBe('1:30:00');
    expect(formatTime(300, { forceHours: true })).toBe('0:05:00');
  });

  it('formats overtime with plus sign', () => {
    expect(formatTime(137, { showSign: true })).toBe('+02:17');
    expect(formatTime(0, { showSign: true })).toBe('+00:00');
  });
});

describe('formatDurationHuman', () => {
  it('formats human strings', () => {
    expect(formatDurationHuman(300)).toBe('5m');
    expect(formatDurationHuman(5400)).toBe('1h 30m');
    expect(formatDurationHuman(45)).toBe('45s');
    expect(formatDurationHuman(0)).toBe('0m');
  });
});

describe('formatDurationSpoken', () => {
  it('formats singular and plural natural English phrases for TTS', () => {
    expect(formatDurationSpoken(0)).toBe('');
    expect(formatDurationSpoken(-10)).toBe('');
    expect(formatDurationSpoken(1)).toBe('1 second');
    expect(formatDurationSpoken(30)).toBe('30 seconds');
    expect(formatDurationSpoken(60)).toBe('1 minute');
    expect(formatDurationSpoken(300)).toBe('5 minutes');
    expect(formatDurationSpoken(90)).toBe('1 minute 30 seconds');
    expect(formatDurationSpoken(3600)).toBe('1 hour');
    expect(formatDurationSpoken(5400)).toBe('1 hour 30 minutes');
    expect(formatDurationSpoken(3661)).toBe('1 hour 1 minute 1 second');
  });
});

describe('formatTabTitleTime', () => {
  it('formats standard MM:SS for Chrome tab countdown', () => {
    expect(formatTabTitleTime(300)).toBe('05:00');
    expect(formatTabTitleTime(299)).toBe('04:59');
    expect(formatTabTitleTime(45)).toBe('00:45');
    expect(formatTabTitleTime(5)).toBe('00:05');
    expect(formatTabTitleTime(0)).toBe('00:00');
  });

  it('formats durations over an hour as MM:SS', () => {
    expect(formatTabTitleTime(3600)).toBe('60:00');
    expect(formatTabTitleTime(3900)).toBe('65:00');
  });

  it('formats overtime with a leading plus sign', () => {
    expect(formatTabTitleTime(15, true)).toBe('+00:15');
    expect(formatTabTitleTime(125, true)).toBe('+02:05');
  });

  it('appends race name as suffix when provided', () => {
    expect(formatTabTitleTime(300, false, 'Workout')).toBe('05:00 - Workout');
    expect(formatTabTitleTime(45, false, 'Cooking')).toBe('00:45 - Cooking');
    expect(formatTabTitleTime(125, true, 'Workout')).toBe('+02:05 - Workout');
    expect(formatTabTitleTime(0, false, 'Sprint Review')).toBe('00:00 - Sprint Review');
  });

  it('handles empty or whitespace-only race name by omitting suffix', () => {
    expect(formatTabTitleTime(300, false, '')).toBe('05:00');
    expect(formatTabTitleTime(300, false, '   ')).toBe('05:00');
    expect(formatTabTitleTime(300, false, undefined)).toBe('05:00');
  });

  it('trims whitespace around race name', () => {
    expect(formatTabTitleTime(300, false, '  Workout  ')).toBe('05:00 - Workout');
  });
});
