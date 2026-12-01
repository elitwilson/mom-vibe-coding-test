import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/svelte';
import ReportPaperControls from './ReportPaperControls.svelte';

const BEFORE = 'If the print window doesn’t open, click Save printable copy.';
const UNAVAILABLE = 'Printing is unavailable here. Click Save printable copy.';

describe('ReportPaperControls', () => {
  const print = vi.fn();
  const original = window.print;

  beforeEach(() => {
    print.mockReset();
    window.print = print;
  });
  afterEach(() => {
    window.print = original;
  });

  it('offers a Print report button, an unchecked entries checkbox and an empty help status', () => {
    render(ReportPaperControls, { disabled: false });
    expect(screen.getByRole('button', { name: 'Print report' })).toBeEnabled();
    expect(
      screen.getByRole('checkbox', { name: 'Include individual entries in print' }),
    ).not.toBeChecked();
    expect(screen.getByRole('status')).toBeEmptyDOMElement();
  });

  it('calls window.print once and tells the teacher what to do if the window does not open', async () => {
    render(ReportPaperControls, { disabled: false });
    await fireEvent.click(screen.getByRole('button', { name: 'Print report' }));
    expect(print).toHaveBeenCalledTimes(1);
    expect(screen.getByRole('status')).toHaveTextContent(BEFORE);
    expect(screen.getByRole('status').textContent).toBe(BEFORE);
  });

  it('says printing is unavailable when window.print throws', async () => {
    print.mockImplementation(() => {
      throw new Error('blocked');
    });
    render(ReportPaperControls, { disabled: false });
    await fireEvent.click(screen.getByRole('button', { name: 'Print report' }));
    expect(screen.getByRole('status').textContent).toBe(UNAVAILABLE);
  });

  it('disables Print report when there is nothing to print but leaves the checkbox usable', async () => {
    render(ReportPaperControls, { disabled: true });
    const button = screen.getByRole('button', { name: 'Print report' });
    expect(button).toBeDisabled();
    await fireEvent.click(button);
    expect(print).not.toHaveBeenCalled();
    expect(
      screen.getByRole('checkbox', { name: 'Include individual entries in print' }),
    ).toBeEnabled();
  });

  it('updates the bound includeEntries when the checkbox is toggled', async () => {
    let includeEntries = false;
    render(ReportPaperControls, {
      disabled: false,
      get includeEntries() {
        return includeEntries;
      },
      set includeEntries(v: boolean) {
        includeEntries = v;
      },
    });
    await fireEvent.click(screen.getByRole('checkbox'));
    expect(includeEntries).toBe(true);
    await fireEvent.click(screen.getByRole('checkbox'));
    expect(includeEntries).toBe(false);
  });
});
