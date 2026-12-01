import { describe, it, expect, vi } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/svelte';
import RecordTimeLine from './RecordTimeLine.svelte';
import { formatLocalDateTime } from '../domain/student-summary';

const UNSET = 'Time fills in on your first tap';

function show(localDateTime: string | null, editing = false) {
  const onchange = vi.fn();
  const view = render(RecordTimeLine, { localDateTime, editing, onchange });
  return { ...view, onchange };
}

describe('RecordTimeLine', () => {
  it('says the time fills in on the first tap and offers no Change time before a time exists', () => {
    show(null);
    expect(screen.getByText(UNSET)).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Change time' })).toBeNull();
  });

  it('shows the formatted time with a collapsed Change time button once a time exists', () => {
    show('2026-03-05T09:07');
    expect(screen.getByText(formatLocalDateTime('2026-03-05T09:07'))).toBeInTheDocument();
    const button = screen.getByRole('button', { name: 'Change time' });
    expect(button).toHaveAttribute('aria-expanded', 'false');
    expect(screen.queryByLabelText('Episode date and time')).toBeNull();
  });

  it('reveals the date and time field holding the time and focuses it when Change time is pressed', async () => {
    show('2026-03-05T09:07');
    await fireEvent.click(screen.getByRole('button', { name: 'Change time' }));
    const field = screen.getByLabelText('Episode date and time') as HTMLInputElement;
    expect(field.type).toBe('datetime-local');
    expect(field.value).toBe('2026-03-05T09:07');
    expect(field).toHaveFocus();
    const done = screen.getByRole('button', { name: 'Done' });
    expect(done).toHaveAttribute('aria-expanded', 'true');
    expect(screen.queryByRole('button', { name: 'Change time' })).toBeNull();
  });

  it('hides the field again when Done is pressed', async () => {
    show('2026-03-05T09:07');
    await fireEvent.click(screen.getByRole('button', { name: 'Change time' }));
    await fireEvent.click(screen.getByRole('button', { name: 'Done' }));
    expect(screen.queryByLabelText('Episode date and time')).toBeNull();
    expect(screen.getByRole('button', { name: 'Change time' })).toBeInTheDocument();
  });

  it('shows the field without focusing it when the parent opens it', () => {
    show('2026-03-05T09:07', true);
    const field = screen.getByLabelText('Episode date and time');
    expect(field).toBeInTheDocument();
    expect(field).not.toHaveFocus();
  });

  it('reports the typed value when the field changes', async () => {
    const { onchange } = show('2026-03-05T09:07', true);
    await fireEvent.input(screen.getByLabelText('Episode date and time'), {
      target: { value: '2026-03-01T14:30' },
    });
    expect(onchange).toHaveBeenCalledWith('2026-03-01T14:30');
  });

  it('reports an emptied field as an empty string', async () => {
    const { onchange } = show('2026-03-05T09:07', true);
    await fireEvent.input(screen.getByLabelText('Episode date and time'), {
      target: { value: '' },
    });
    expect(onchange).toHaveBeenCalledWith('');
  });

  it('reads as unset but keeps the Change time and Done control when the time is emptied', () => {
    show('', true);
    expect(screen.getByText(UNSET)).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Done' })).toBeInTheDocument();
  });
});
