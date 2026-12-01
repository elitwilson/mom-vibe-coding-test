import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/svelte';
import ReportPaperControls from './ReportPaperControls.svelte';

const BEFORE = 'If the print window doesn’t open, click Save printable copy.';
const onsave = vi.fn(() => 'x.html');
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
    render(ReportPaperControls, { disabled: false, onsave });
    expect(screen.getByRole('button', { name: 'Print report' })).toBeEnabled();
    expect(
      screen.getByRole('checkbox', { name: 'Include individual entries in print' }),
    ).not.toBeChecked();
    expect(screen.getByRole('status')).toBeEmptyDOMElement();
  });

  it('shows the help text its parent supplies and writes the print help back to the parent', async () => {
    let help = 'From the parent.';
    render(ReportPaperControls, {
      disabled: false,
      onsave,
      get help() {
        return help;
      },
      set help(value: string) {
        help = value;
      },
    });
    expect(screen.getByRole('status').textContent).toBe('From the parent.');
    await fireEvent.click(screen.getByRole('button', { name: 'Print report' }));
    expect(help).toBe(BEFORE);
    await fireEvent.click(screen.getByRole('button', { name: 'Save printable copy' }));
    expect(help).toContain('x.html');
  });

  it('calls window.print once and tells the teacher what to do if the window does not open', async () => {
    render(ReportPaperControls, { disabled: false, onsave });
    await fireEvent.click(screen.getByRole('button', { name: 'Print report' }));
    expect(print).toHaveBeenCalledTimes(1);
    expect(screen.getByRole('status')).toHaveTextContent(BEFORE);
    expect(screen.getByRole('status').textContent).toBe(BEFORE);
  });

  it('says printing is unavailable when window.print throws', async () => {
    print.mockImplementation(() => {
      throw new Error('blocked');
    });
    render(ReportPaperControls, { disabled: false, onsave });
    await fireEvent.click(screen.getByRole('button', { name: 'Print report' }));
    expect(screen.getByRole('status').textContent).toBe(UNAVAILABLE);
  });

  it('disables Print report when there is nothing to print but leaves the checkbox usable', async () => {
    render(ReportPaperControls, { disabled: true, onsave });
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
      onsave,
      get includeEntries() {
        return includeEntries;
      },
      set includeEntries(v: boolean) {
        includeEntries = v;
      },
    });
    const box = screen.getByRole('checkbox', { name: 'Include individual entries in print' });
    await fireEvent.click(box);
    expect(includeEntries).toBe(true);
    await fireEvent.click(box);
    expect(includeEntries).toBe(false);
  });

  describe('save printable copy', () => {
    it('places Save printable copy after Print report and before the comments checkbox', () => {
      render(ReportPaperControls, { disabled: false, onsave });
      const print = screen.getByRole('button', { name: 'Print report' });
      const save = screen.getByRole('button', { name: 'Save printable copy' });
      const comments = screen.getByRole('checkbox', { name: 'Include teacher comments' });
      expect(print.compareDocumentPosition(save) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
      expect(
        save.compareDocumentPosition(comments) & Node.DOCUMENT_POSITION_FOLLOWING,
      ).toBeTruthy();
    });

    it('saves once and tells the teacher where to find the file and how to print it', async () => {
      const save = vi.fn(() => 'F.html');
      render(ReportPaperControls, { disabled: false, onsave: save });
      await fireEvent.click(screen.getByRole('button', { name: 'Save printable copy' }));
      expect(save).toHaveBeenCalledTimes(1);
      expect(screen.getByRole('status').textContent).toBe(
        'Look in Downloads for F.html. Open it in your browser and press Ctrl+P on Windows or Command+P on a Mac.',
      );
    });

    it('disables Save printable copy when there is nothing to print', async () => {
      const save = vi.fn(() => 'F.html');
      render(ReportPaperControls, { disabled: true, onsave: save });
      const button = screen.getByRole('button', { name: 'Save printable copy' });
      expect(button).toBeDisabled();
      await fireEvent.click(button);
      expect(save).not.toHaveBeenCalled();
    });
  });

  describe('teacher comments', () => {
    const COMMENTS = 'Include teacher comments';
    const ENTRIES = 'Include individual entries in print';

    function renderBound(disabled = false) {
      const state = $state({ includeComments: false, comments: '' });
      render(ReportPaperControls, {
        disabled,
        onsave,
        get includeComments() {
          return state.includeComments;
        },
        set includeComments(v: boolean) {
          state.includeComments = v;
        },
        get comments() {
          return state.comments;
        },
        set comments(v: string) {
          state.comments = v;
        },
      });
      return state;
    }

    it('offers an unchecked comments checkbox before the entries checkbox and no comments field', () => {
      render(ReportPaperControls, { disabled: false, onsave });
      const comments = screen.getByRole('checkbox', { name: COMMENTS });
      const entries = screen.getByRole('checkbox', { name: ENTRIES });
      expect(comments).not.toBeChecked();
      expect(
        comments.compareDocumentPosition(entries) & Node.DOCUMENT_POSITION_FOLLOWING,
      ).toBeTruthy();
      expect(screen.queryByRole('textbox', { name: 'Teacher comments' })).toBeNull();
    });

    it('reveals a focused three-row comments field with a placeholder when checked', async () => {
      const state = renderBound();
      await fireEvent.click(screen.getByRole('checkbox', { name: COMMENTS }));
      const field = await screen.findByRole('textbox', { name: 'Teacher comments' });
      expect(field).toHaveAttribute('placeholder', 'Type comments to share with the family');
      expect(field).toHaveAttribute('rows', '3');
      await vi.waitFor(() => expect(document.activeElement).toBe(field));
      expect(state.includeComments).toBe(true);
    });

    it('keeps the typed comment when unchecked and re-checked', async () => {
      const state = renderBound();
      const box = screen.getByRole('checkbox', { name: COMMENTS });
      await fireEvent.click(box);
      const field = await screen.findByRole('textbox', { name: 'Teacher comments' });
      await fireEvent.input(field, { target: { value: 'Hello' } });
      expect(state.comments).toBe('Hello');
      await fireEvent.click(box);
      expect(screen.queryByRole('textbox', { name: 'Teacher comments' })).toBeNull();
      expect(state.includeComments).toBe(false);
      await fireEvent.click(box);
      expect(await screen.findByRole('textbox', { name: 'Teacher comments' })).toHaveValue('Hello');
    });

    it('places the comments field after the controls row and before the help status', async () => {
      render(ReportPaperControls, { disabled: false, onsave });
      const checkbox = screen.getByRole('checkbox', { name: ENTRIES });
      await fireEvent.click(screen.getByRole('checkbox', { name: COMMENTS }));
      const field = await screen.findByRole('textbox', { name: 'Teacher comments' });
      const status = screen.getByRole('status');
      expect(
        checkbox.compareDocumentPosition(field) & Node.DOCUMENT_POSITION_FOLLOWING,
      ).toBeTruthy();
      expect(field.compareDocumentPosition(status) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    });

    it('keeps the comments checkbox enabled when there is nothing to print', () => {
      render(ReportPaperControls, { disabled: true, onsave });
      expect(screen.getByRole('checkbox', { name: COMMENTS })).toBeEnabled();
    });
  });
});
