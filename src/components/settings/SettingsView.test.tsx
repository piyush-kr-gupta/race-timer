import { describe, it, expect, vi } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { SettingsView } from './SettingsView';
import { DEFAULT_SETTINGS, DEFAULT_PLEDGE_MESSAGE } from '../../services/storage/seedData';
import { speech } from '../../services/timer/speechService';

describe('SettingsView Accountability Section', () => {
  it('renders Accountability & Daily Pledge section with default cutoff and message', () => {
    const handleUpdateSettings = vi.fn();

    render(
      <SettingsView
        settings={DEFAULT_SETTINGS}
        onUpdateSettings={handleUpdateSettings}
        onResetSeedData={vi.fn().mockResolvedValue({ added: 0, updated: 0 })}
        onRefreshData={vi.fn()}
        onShowToast={vi.fn()}
      />
    );

    expect(screen.getByText('Accountability & Daily Pledge')).toBeInTheDocument();
    expect(screen.getByText('Daily Cutoff Time')).toBeInTheDocument();
    expect(screen.getByText('Exact Pledge Message')).toBeInTheDocument();

    const timeInput = screen.getByDisplayValue('21:00');
    expect(timeInput).toBeInTheDocument();

    const textarea = screen.getByDisplayValue(DEFAULT_PLEDGE_MESSAGE);
    expect(textarea).toBeInTheDocument();
  });

  it('allows updating the daily cutoff time and pledge message', () => {
    const handleUpdateSettings = vi.fn();

    render(
      <SettingsView
        settings={DEFAULT_SETTINGS}
        onUpdateSettings={handleUpdateSettings}
        onResetSeedData={vi.fn().mockResolvedValue({ added: 0, updated: 0 })}
        onRefreshData={vi.fn()}
        onShowToast={vi.fn()}
      />
    );

    const timeInput = screen.getByDisplayValue('21:00');
    fireEvent.change(timeInput, { target: { value: '20:30' } });
    expect(handleUpdateSettings).toHaveBeenCalledWith({ accountabilityCutoffTime: '20:30' });

    const textarea = screen.getByDisplayValue(DEFAULT_PLEDGE_MESSAGE);
    fireEvent.change(textarea, { target: { value: 'Custom pledge message' } });
    expect(handleUpdateSettings).toHaveBeenCalledWith({ accountabilityPledgeMessage: 'Custom pledge message' });
  });

  it('resets pledge message to default when "Reset Default" is clicked', () => {
    const handleUpdateSettings = vi.fn();

    render(
      <SettingsView
        settings={{
          ...DEFAULT_SETTINGS,
          accountabilityPledgeMessage: 'Some altered text',
        }}
        onUpdateSettings={handleUpdateSettings}
        onResetSeedData={vi.fn().mockResolvedValue({ added: 0, updated: 0 })}
        onRefreshData={vi.fn()}
        onShowToast={vi.fn()}
      />
    );

    const resetButton = screen.getByRole('button', { name: /reset default/i });
    fireEvent.click(resetButton);
    expect(handleUpdateSettings).toHaveBeenCalledWith({ accountabilityPledgeMessage: DEFAULT_PLEDGE_MESSAGE });
  });

  it('renders Text-to-Speech task name announcement setting and toggles switch', () => {
    const handleUpdateSettings = vi.fn();

    render(
      <SettingsView
        settings={DEFAULT_SETTINGS}
        onUpdateSettings={handleUpdateSettings}
        onResetSeedData={vi.fn().mockResolvedValue({ added: 0, updated: 0 })}
        onRefreshData={vi.fn()}
        onShowToast={vi.fn()}
      />
    );

    expect(screen.getByText('Announce Task Name (Text-to-Speech)')).toBeInTheDocument();
    expect(screen.getByText(/Spells out \/ speaks the task name aloud/i)).toBeInTheDocument();

    const testVoiceBtn = screen.getByRole('button', { name: /test voice/i });
    expect(testVoiceBtn).toBeInTheDocument();

    const speakSpy = vi.spyOn(speech, 'speak').mockReturnValue(true);
    fireEvent.click(testVoiceBtn);
    expect(speakSpy).toHaveBeenCalledWith('Problem Understanding & Questioning, 5 minutes');
  });

  it('toggles Include Task Duration in Voice Announcement and previews Test Voice accordingly', () => {
    const handleUpdateSettings = vi.fn();
    const speakSpy = vi.spyOn(speech, 'speak').mockReturnValue(true);

    const { rerender } = render(
      <SettingsView
        settings={DEFAULT_SETTINGS}
        onUpdateSettings={handleUpdateSettings}
        onResetSeedData={vi.fn().mockResolvedValue({ added: 0, updated: 0 })}
        onRefreshData={vi.fn()}
        onShowToast={vi.fn()}
      />
    );

    const durationToggle = screen.getByLabelText('Include Task Duration in Voice Announcement') as HTMLInputElement;
    expect(durationToggle.checked).toBe(true);

    fireEvent.click(durationToggle);
    expect(handleUpdateSettings).toHaveBeenCalledWith({ ttsIncludeDuration: false });

    rerender(
      <SettingsView
        settings={{ ...DEFAULT_SETTINGS, ttsIncludeDuration: false }}
        onUpdateSettings={handleUpdateSettings}
        onResetSeedData={vi.fn().mockResolvedValue({ added: 0, updated: 0 })}
        onRefreshData={vi.fn()}
        onShowToast={vi.fn()}
      />
    );

    speakSpy.mockClear();
    fireEvent.click(screen.getByRole('button', { name: /test voice/i }));
    expect(speakSpy).toHaveBeenCalledWith('Problem Understanding & Questioning');
  });

  it('renders Habit Tracker Configuration and allows changing start date', () => {
    const handleUpdateSettings = vi.fn();

    render(
      <SettingsView
        settings={{
          ...DEFAULT_SETTINGS,
          habitTrackerStartDate: '2026-10-01',
        }}
        onUpdateSettings={handleUpdateSettings}
        onResetSeedData={vi.fn().mockResolvedValue({ added: 0, updated: 0 })}
        onRefreshData={vi.fn()}
        onShowToast={vi.fn()}
      />
    );

    expect(screen.getByText('Habit Tracker Configuration')).toBeInTheDocument();
    expect(screen.getByText('Analytics Start Date')).toBeInTheDocument();

    const dateInput = screen.getByLabelText('Habit Tracker Start Date');
    expect(dateInput).toHaveValue('2026-10-01');

    fireEvent.change(dateInput, { target: { value: '2026-10-15' } });
    expect(handleUpdateSettings).toHaveBeenCalledWith({ habitTrackerStartDate: '2026-10-15' });

    // Test quick preset buttons
    const monthPresetBtn = screen.getByRole('button', { name: /start of month/i });
    fireEvent.click(monthPresetBtn);
    expect(handleUpdateSettings).toHaveBeenCalled();
  });

  it('renders Earned Buffer configuration and allows updating toggle and name', () => {
    const handleUpdateSettings = vi.fn();

    render(
      <SettingsView
        settings={DEFAULT_SETTINGS}
        onUpdateSettings={handleUpdateSettings}
        onResetSeedData={vi.fn().mockResolvedValue({ added: 0, updated: 0 })}
        onRefreshData={vi.fn()}
        onShowToast={vi.fn()}
      />
    );

    expect(screen.getByText('Earned Buffer Task')).toBeInTheDocument();
    expect(screen.getByText('Buffer Task Name')).toBeInTheDocument();

    const nameInput = screen.getByDisplayValue('Earned Buffer');
    expect(nameInput).toBeInTheDocument();

    fireEvent.change(nameInput, { target: { value: 'Cooldown Lap' } });
    expect(handleUpdateSettings).toHaveBeenCalledWith({ earnedBufferName: 'Cooldown Lap' });
  });

  it('renders 10 minutes warning threshold preset and toggles it', () => {
    const handleUpdateSettings = vi.fn();

    render(
      <SettingsView
        settings={DEFAULT_SETTINGS}
        onUpdateSettings={handleUpdateSettings}
        onResetSeedData={vi.fn().mockResolvedValue({ added: 0, updated: 0 })}
        onRefreshData={vi.fn()}
        onShowToast={vi.fn()}
      />
    );

    const tenMinCheckbox = screen.getByLabelText('10 minutes') as HTMLInputElement;
    expect(tenMinCheckbox.checked).toBe(false);

    fireEvent.click(tenMinCheckbox);
    expect(handleUpdateSettings).toHaveBeenCalledWith({
      warningThresholds: [600, 300, 120, 60, 30],
    });
  });

  it('adds, displays, and removes custom ending warning thresholds', () => {
    const handleUpdateSettings = vi.fn();

    const { rerender } = render(
      <SettingsView
        settings={DEFAULT_SETTINGS}
        onUpdateSettings={handleUpdateSettings}
        onResetSeedData={vi.fn().mockResolvedValue({ added: 0, updated: 0 })}
        onRefreshData={vi.fn()}
        onShowToast={vi.fn()}
      />
    );

    const customInput = screen.getByLabelText('Custom warning threshold');
    const addButton = screen.getByRole('button', { name: /add custom/i });

    // Empty submit shows validation error
    fireEvent.click(addButton);
    expect(screen.getByText(/enter a duration/i)).toBeInTheDocument();
    expect(handleUpdateSettings).not.toHaveBeenCalled();

    // Add 15m (900s)
    fireEvent.change(customInput, { target: { value: '15m' } });
    fireEvent.click(addButton);
    expect(handleUpdateSettings).toHaveBeenCalledWith({
      warningThresholds: [900, 300, 120, 60, 30],
    });

    // Re-render with custom thresholds present (900s and 45s) and verify removal
    rerender(
      <SettingsView
        settings={{
          ...DEFAULT_SETTINGS,
          warningThresholds: [900, 300, 120, 60, 45, 30],
        }}
        onUpdateSettings={handleUpdateSettings}
        onResetSeedData={vi.fn().mockResolvedValue({ added: 0, updated: 0 })}
        onRefreshData={vi.fn()}
        onShowToast={vi.fn()}
      />
    );

    expect(screen.getByText('15m')).toBeInTheDocument();
    expect(screen.getByText('45s')).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: 'Remove 15m threshold' }));
    expect(handleUpdateSettings).toHaveBeenLastCalledWith({
      warningThresholds: [300, 120, 60, 45, 30],
    });
  });

  it('renders Task Sequence Time Estimates settings and allows toggling and setting default start time', () => {
    const handleUpdateSettings = vi.fn();

    render(
      <SettingsView
        settings={DEFAULT_SETTINGS}
        onUpdateSettings={handleUpdateSettings}
        onResetSeedData={vi.fn().mockResolvedValue({ added: 0, updated: 0 })}
        onRefreshData={vi.fn()}
        onShowToast={vi.fn()}
      />
    );

    const toggle = screen.getByLabelText('Enable Task Sequence Time Estimates') as HTMLInputElement;
    expect(toggle.checked).toBe(true);

    fireEvent.click(toggle);
    expect(handleUpdateSettings).toHaveBeenCalledWith({ taskSequenceEstimateEnabled: false });

    const defaultTimeInput = screen.getByLabelText('Default Editor Start Time');
    fireEvent.change(defaultTimeInput, { target: { value: '07:30' } });
    expect(handleUpdateSettings).toHaveBeenCalledWith({ defaultPlannedStartTime: '07:30' });
  });
});
