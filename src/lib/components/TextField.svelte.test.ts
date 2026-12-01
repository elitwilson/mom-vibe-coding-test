import { describe, it, expect } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/svelte';
import TextField from './TextField.svelte';

describe('TextField', () => {
  it('ties a visible label to the input', () => {
    render(TextField, { label: 'Student name' });
    expect(screen.getByLabelText('Student name')).toBeInstanceOf(HTMLInputElement);
  });

  it('renders a textarea when multiline', () => {
    render(TextField, { label: 'Notes', multiline: true });
    expect(screen.getByLabelText('Notes')).toBeInstanceOf(HTMLTextAreaElement);
  });

  it('shows the placeholder on a multi-line field', () => {
    render(TextField, { label: 'Notes', multiline: true, placeholder: 'Type here' });
    expect(screen.getByRole('textbox', { name: 'Notes' })).toHaveAttribute(
      'placeholder',
      'Type here',
    );
  });

  it('shows the placeholder on a single-line field', () => {
    render(TextField, { label: 'Notes', placeholder: 'Type here' });
    expect(screen.getByRole('textbox', { name: 'Notes' })).toHaveAttribute(
      'placeholder',
      'Type here',
    );
  });

  it('references the hint then the error from aria-describedby and marks the input invalid', () => {
    render(TextField, { label: 'Name', hint: 'First name only', error: 'Name is required' });
    const input = screen.getByLabelText('Name');
    expect(input).toHaveAttribute('aria-describedby', `${input.id}-hint ${input.id}-error`);
    expect(input).toHaveAttribute('aria-invalid', 'true');
    expect(document.getElementById(`${input.id}-error`)).toHaveTextContent('Name is required');
    expect(document.getElementById(`${input.id}-hint`)).toHaveTextContent('First name only');
  });

  it('omits aria-invalid and the error reference when there is no error', () => {
    render(TextField, { label: 'Name', hint: 'First name only' });
    const input = screen.getByLabelText('Name');
    expect(input).not.toHaveAttribute('aria-invalid');
    expect(input).toHaveAttribute('aria-describedby', `${input.id}-hint`);
    expect(document.getElementById(`${input.id}-error`)).toBeNull();
  });

  it('has no aria-describedby when there is neither hint nor error', () => {
    render(TextField, { label: 'Name' });
    expect(screen.getByLabelText('Name')).not.toHaveAttribute('aria-describedby');
  });

  it('updates the bound value as the teacher types', async () => {
    render(TextField, { label: 'Name', value: '' });
    const input = screen.getByLabelText<HTMLInputElement>('Name');
    await fireEvent.input(input, { target: { value: 'Sam' } });
    expect(input.value).toBe('Sam');
  });
});
