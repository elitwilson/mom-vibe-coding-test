import { describe, it, expect, vi } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/svelte';
import RecordChoiceGroup from './RecordChoiceGroup.svelte';

const options = [
  { value: 'a', label: 'Alpha' },
  { value: 'b', label: 'Beta' },
  { value: 'c', label: 'Gamma' },
];
const apartOptions = [{ value: 'z', label: 'Zulu' }];

function show(props: { selected?: string | null; apart?: boolean } = {}) {
  const onchoose = vi.fn();
  const onadvance = vi.fn();
  const view = render(RecordChoiceGroup, {
    legend: 'Pick one',
    name: 'pick',
    options,
    apartOptions: props.apart ? apartOptions : undefined,
    selected: props.selected ?? null,
    onchoose,
    onadvance,
  });
  return { ...view, onchoose, onadvance };
}

describe('RecordChoiceGroup', () => {
  it('labels the group with its legend and lists the options as radios in order', () => {
    show();
    const group = screen.getByRole('group', { name: 'Pick one' });
    expect(group).toHaveAttribute('tabindex', '-1');
    expect(
      screen
        .getAllByRole('radio')
        .map((r) => (r as HTMLInputElement).labels?.[0].textContent?.trim()),
    ).toEqual(['Alpha', 'Beta', 'Gamma']);
  });

  it('checks only the selected option', () => {
    show({ selected: 'b' });
    expect(screen.getByRole('radio', { name: 'Beta' })).toBeChecked();
    expect(screen.getByRole('radio', { name: 'Alpha' })).not.toBeChecked();
  });

  it('puts set-apart options in the same radio group, in a separate container after the others', () => {
    show({ apart: true });
    const radios = screen.getAllByRole('radio') as HTMLInputElement[];
    expect(radios).toHaveLength(4);
    expect(new Set(radios.map((r) => r.name))).toEqual(new Set(['pick']));
    const zulu = screen.getByRole('radio', { name: 'Zulu' });
    const alpha = screen.getByRole('radio', { name: 'Alpha' });
    const gamma = screen.getByRole('radio', { name: 'Gamma' });
    const gammaTile = gamma.closest('label')!;
    expect(zulu.closest('label')!.parentElement).not.toBe(gammaTile.parentElement);
    expect(gammaTile.parentElement!.contains(zulu)).toBe(false);
    expect(alpha.closest('label')!.parentElement).toBe(gammaTile.parentElement);
    expect(gamma.compareDocumentPosition(zulu) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
  });

  it('reports the chosen value when a radio is selected', async () => {
    const { onchoose } = show();
    await fireEvent.click(screen.getByRole('radio', { name: 'Gamma' }));
    expect(onchoose).toHaveBeenCalledWith('c');
  });

  it('reports a set-apart option when it is selected', async () => {
    const { onchoose } = show({ apart: true });
    await fireEvent.click(screen.getByRole('radio', { name: 'Zulu' }));
    expect(onchoose).toHaveBeenCalledWith('z');
  });

  it('advances when a radio is tapped, including the one already selected', async () => {
    const { onadvance } = show({ selected: 'b' });
    await fireEvent.click(screen.getByRole('radio', { name: 'Beta' }));
    expect(onadvance).toHaveBeenCalledTimes(1);
  });

  it('does not advance on the click an arrow key produces', async () => {
    const { onchoose, onadvance } = show({ selected: 'a' });
    const beta = screen.getByRole('radio', { name: 'Beta' });
    await fireEvent.keyDown(screen.getByRole('radio', { name: 'Alpha' }), { key: 'ArrowRight' });
    await fireEvent.click(beta);
    expect(onchoose).toHaveBeenCalledWith('b');
    expect(onadvance).not.toHaveBeenCalled();
  });

  it('advances again on a later Space or tap once the arrow-key move is over', async () => {
    const { onadvance } = show({ selected: 'a' });
    await fireEvent.keyDown(screen.getByRole('radio', { name: 'Alpha' }), { key: 'ArrowDown' });
    await fireEvent.click(screen.getByRole('radio', { name: 'Beta' }));
    await fireEvent.keyDown(screen.getByRole('radio', { name: 'Beta' }), { key: ' ' });
    await fireEvent.click(screen.getByRole('radio', { name: 'Gamma' }));
    expect(onadvance).toHaveBeenCalledTimes(1);
  });

  it('advances on Enter for a selected choice without submitting a surrounding form', async () => {
    const { onadvance } = show({ selected: 'b' });
    const enter = new KeyboardEvent('keydown', { key: 'Enter', bubbles: true, cancelable: true });
    screen.getByRole('radio', { name: 'Beta' }).dispatchEvent(enter);
    expect(enter.defaultPrevented).toBe(true);
    expect(onadvance).toHaveBeenCalledTimes(1);
  });

  it('does not advance on Enter when nothing is selected, but still blocks form submission', () => {
    const { onadvance } = show();
    const enter = new KeyboardEvent('keydown', { key: 'Enter', bubbles: true, cancelable: true });
    screen.getByRole('radio', { name: 'Alpha' }).dispatchEvent(enter);
    expect(enter.defaultPrevented).toBe(true);
    expect(onadvance).not.toHaveBeenCalled();
  });
});
