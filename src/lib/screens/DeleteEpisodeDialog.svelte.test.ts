import { describe, it, expect, vi } from 'vitest';
import { tick } from 'svelte';
import { render, screen, fireEvent } from '@testing-library/svelte';
import DeleteEpisodeDialog from './DeleteEpisodeDialog.svelte';
import { StudentLog } from '../domain/student-log';
import { createLogStorage } from '../domain/storage';
import { MemoryStore } from '../domain/testing/memory-store';
import { episodeSummary } from '../domain/episode-text';
import type { Episode, Student } from '../domain/model';

const REFUSED = 'This browser could not save the change. No episode was deleted.';

const saved: Episode = {
  id: 'e1',
  setting: 'recess',
  justBefore: 'P',
  hit: true,
  skill: 'Use words',
  localDateTime: '2026-03-01T14:30',
};
const sam: Student = {
  id: 's1',
  label: 'Sam',
  skills: ['Use words'],
  episodeDescription: 'd',
  episodes: [saved],
};

async function openDialog() {
  const store = new MemoryStore();
  const log = new StudentLog(createLogStorage(store));
  log.addStudent(sam);
  const student = log.students[0];
  const episode = student.episodes[0];
  const ondeleted = vi.fn();
  const onmissing = vi.fn();
  const view = render(DeleteEpisodeDialog, {
    open: false,
    log,
    student,
    episode,
    ondeleted,
    onmissing,
  });
  await view.rerender({ open: true });
  await tick();
  return { ...view, log, store, episode, ondeleted, onmissing };
}

const click = (name: string) => fireEvent.click(screen.getByRole('button', { name }));
const status = () => screen.getByRole('status');

describe('DeleteEpisodeDialog', () => {
  it('asks to delete this episode, summarises it, and focuses Cancel', async () => {
    const { episode } = await openDialog();
    expect(screen.getByRole('dialog', { name: 'Delete this episode?' })).toBeInTheDocument();
    expect(screen.getByText(episodeSummary(episode))).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Cancel' })).toHaveFocus();
    expect(screen.getByRole('button', { name: 'Delete episode' })).toBeInTheDocument();
    expect(status()).toHaveTextContent('');
  });

  it('closes with nothing changed when Cancel is clicked', async () => {
    const { log, ondeleted, onmissing } = await openDialog();
    await click('Cancel');
    await tick();
    expect(screen.queryByRole('dialog')).toBeNull();
    expect(log.students[0].episodes).toHaveLength(1);
    expect(ondeleted).not.toHaveBeenCalled();
    expect(onmissing).not.toHaveBeenCalled();
  });

  it('removes the episode, closes and reports the deletion once', async () => {
    const { log, ondeleted, onmissing } = await openDialog();
    await click('Delete episode');
    await tick();
    expect(log.students[0].episodes).toEqual([]);
    expect(screen.queryByRole('dialog')).toBeNull();
    expect(ondeleted).toHaveBeenCalledTimes(1);
    expect(onmissing).not.toHaveBeenCalled();
  });

  it('stays open with the refused message and keeps the episode when the save fails, then reopens clean', async () => {
    const { store, log, ondeleted, rerender } = await openDialog();
    store.failWrites = true;
    await click('Delete episode');
    await tick();
    expect(screen.getByRole('dialog')).toBeInTheDocument();
    expect(status()).toHaveTextContent(REFUSED);
    expect(log.students[0].episodes).toHaveLength(1);
    expect(ondeleted).not.toHaveBeenCalled();
    await click('Cancel');
    await tick();
    await rerender({ open: true });
    await tick();
    expect(status()).toHaveTextContent('');
  });

  it('closes and reports the episode missing when another window already deleted it', async () => {
    const { log, ondeleted, onmissing } = await openDialog();
    log.deleteEpisode('s1', 'e1');
    await click('Delete episode');
    await tick();
    expect(screen.queryByRole('dialog')).toBeNull();
    expect(onmissing).toHaveBeenCalledTimes(1);
    expect(ondeleted).not.toHaveBeenCalled();
  });

  it('closes without reporting anything when the student is gone', async () => {
    const { log, ondeleted, onmissing } = await openDialog();
    log.removeStudent('s1');
    await click('Delete episode');
    await tick();
    expect(screen.queryByRole('dialog')).toBeNull();
    expect(ondeleted).not.toHaveBeenCalled();
    expect(onmissing).not.toHaveBeenCalled();
  });
});
