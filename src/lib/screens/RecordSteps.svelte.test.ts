import { describe, it, expect, vi } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/svelte';
import RecordSteps, { type RecordStep } from './RecordSteps.svelte';

function show(
  current: RecordStep,
  answers: readonly [string | null, string | null, string | null],
) {
  const ongoto = vi.fn();
  const view = render(RecordSteps, { current, answers, ongoto });
  return { ...view, ongoto };
}

describe('RecordSteps', () => {
  it('lists the three steps and marks only the current one', () => {
    show(1, ['Recess', null, null]);
    const items = screen.getAllByRole('listitem');
    expect(items).toHaveLength(3);
    expect(items.map((i) => i.getAttribute('aria-current'))).toEqual([null, 'step', null]);
  });

  it('shows the answers chosen so far', () => {
    show(2, ['Recess', 'Unknown', null]);
    expect(screen.getByText('Recess')).toBeInTheDocument();
    expect(screen.getByText('Unknown')).toBeInTheDocument();
  });

  it('shows the outcome answer once there is one', () => {
    show(2, ['Recess', 'Unknown', 'Hit']);
    expect(screen.getByText('Hit')).toBeInTheDocument();
  });

  it('turns reached earlier steps into buttons that go to that step', async () => {
    const { ongoto } = show(2, ['Recess', 'Unknown', null]);
    const buttons = screen.getAllByRole('button');
    expect(buttons).toHaveLength(2);
    await fireEvent.click(buttons[0]);
    expect(ongoto).toHaveBeenLastCalledWith(0);
    await fireEvent.click(buttons[1]);
    expect(ongoto).toHaveBeenLastCalledWith(1);
  });

  it('keeps the current step and unreached steps as plain text', () => {
    show(0, [null, null, null]);
    expect(screen.queryAllByRole('button')).toHaveLength(0);
  });

  it('makes the next step reachable once the current step is answered', () => {
    show(0, ['Recess', null, null]);
    expect(screen.getAllByRole('button')).toHaveLength(1);
  });

  it('does not make the outcome step reachable until both questions are answered', () => {
    show(0, ['Recess', null, 'Hit']);
    expect(screen.getAllByRole('button')).toHaveLength(1);
  });
});
