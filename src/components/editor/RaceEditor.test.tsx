import { describe, it, expect, vi } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { RaceEditor } from './RaceEditor';
import { RaceTemplate } from '../../types/race';

describe('RaceEditor Task Sequence Time Estimates', () => {
  const sampleTemplate: RaceTemplate = {
    id: 'race-test',
    name: 'Morning Flow',
    category: 'Routine',
    tags: ['Morning'],
    plannedStartTime: '07:00',
    createdAt: '2026-10-01T00:00:00.000Z',
    updatedAt: '2026-10-01T00:00:00.000Z',
    tasks: [
      { id: 't1', name: 'Hydrate', durationSeconds: 180, order: 0, enabled: true }, // 3m
      { id: 't2', name: 'Stretch', durationSeconds: 420, order: 1, enabled: true }, // 7m
      { id: 't3', name: 'Plan Day', durationSeconds: 600, order: 2, enabled: true }, // 10m
    ],
  };

  it('displays per-task completion times and overall estimated end time based on starting time', () => {
    render(
      <RaceEditor
        initialTemplate={sampleTemplate}
        onSave={vi.fn()}
        onCancel={vi.fn()}
      />
    );

    const startInput = screen.getByLabelText('Starting time') as HTMLInputElement;
    expect(startInput.value).toBe('07:00');

    expect(screen.getByTestId('task-estimate-t1')).toHaveTextContent('7:00 AM → 7:03 AM');
    expect(screen.getByTestId('task-estimate-t2')).toHaveTextContent('7:03 AM → 7:10 AM');
    expect(screen.getByTestId('task-estimate-t3')).toHaveTextContent('7:10 AM → 7:20 AM');
    expect(screen.getByTestId('race-estimated-end')).toHaveTextContent('Est. End: 7:20 AM');
  });

  it('recalculates all completion times immediately when starting time or task enabled state changes', () => {
    render(
      <RaceEditor
        initialTemplate={sampleTemplate}
        onSave={vi.fn()}
        onCancel={vi.fn()}
      />
    );

    const startInput = screen.getByLabelText('Starting time');
    fireEvent.change(startInput, { target: { value: '09:30' } });

    expect(screen.getByTestId('task-estimate-t1')).toHaveTextContent('9:30 AM → 9:33 AM');
    expect(screen.getByTestId('task-estimate-t2')).toHaveTextContent('9:33 AM → 9:40 AM');
    expect(screen.getByTestId('task-estimate-t3')).toHaveTextContent('9:40 AM → 9:50 AM');
    expect(screen.getByTestId('race-estimated-end')).toHaveTextContent('Est. End: 9:50 AM');

    // Disable second task (7m): third task shifts earlier to 9:33 AM -> 9:43 AM
    const checkboxes = screen.getAllByRole('checkbox');
    fireEvent.click(checkboxes[1]);

    expect(screen.getByTestId('task-estimate-t2')).toHaveTextContent('Skipped (disabled)');
    expect(screen.getByTestId('task-estimate-t3')).toHaveTextContent('9:33 AM → 9:43 AM');
    expect(screen.getByTestId('race-estimated-end')).toHaveTextContent('Est. End: 9:43 AM');
  });

  it('saves plannedStartTime on template submit', () => {
    const onSave = vi.fn();
    render(
      <RaceEditor
        initialTemplate={sampleTemplate}
        onSave={onSave}
        onCancel={vi.fn()}
      />
    );

    fireEvent.change(screen.getByLabelText('Starting time'), { target: { value: '06:45' } });
    fireEvent.click(screen.getByRole('button', { name: /save race/i }));

    expect(onSave).toHaveBeenCalledTimes(1);
    expect(onSave.mock.calls[0][0].plannedStartTime).toBe('06:45');
  });

  it('hides time estimate controls and task badges when showTimeEstimates is false', () => {
    render(
      <RaceEditor
        initialTemplate={sampleTemplate}
        showTimeEstimates={false}
        onSave={vi.fn()}
        onCancel={vi.fn()}
      />
    );

    expect(screen.queryByLabelText('Starting time')).not.toBeInTheDocument();
    expect(screen.queryByTestId('race-estimated-end')).not.toBeInTheDocument();
    expect(screen.queryByTestId('task-estimate-t1')).not.toBeInTheDocument();
  });
});
