import { describe, it, expect } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/svelte';
import Checkbox from './Checkbox.svelte';

describe('Checkbox', () => {
  it('is an unchecked checkbox named by its label', () => {
    render(Checkbox, { label: 'Include individual entries in print' });
    const box = screen.getByRole('checkbox', { name: 'Include individual entries in print' });
    expect(box).not.toBeChecked();
  });

  it('checks when the label text is clicked and updates the bound value', async () => {
    let checked = false;
    render(Checkbox, {
      label: 'Include individual entries in print',
      get checked() {
        return checked;
      },
      set checked(v: boolean) {
        checked = v;
      },
    });
    await fireEvent.click(screen.getByText('Include individual entries in print'));
    expect(screen.getByRole('checkbox')).toBeChecked();
    expect(checked).toBe(true);
  });

  it('passes extra attributes such as disabled to the input', () => {
    render(Checkbox, { label: 'Option', disabled: true });
    expect(screen.getByRole('checkbox', { name: 'Option' })).toBeDisabled();
  });
});
