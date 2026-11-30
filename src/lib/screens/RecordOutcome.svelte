<script lang="ts">
  import Button from '../components/Button.svelte';
  import { TILE_CLASSES, TILE_INPUT_CLASSES } from './RecordChoiceGroup.svelte';
  import SkillDialog from './SkillDialog.svelte';

  let {
    hit,
    skill,
    skillChoices,
    onhit,
    onskill,
  }: {
    hit: boolean;
    skill: string;
    skillChoices: readonly string[];
    onhit: (hit: boolean) => void;
    onskill: (skill: string) => void;
  } = $props();

  let dialogOpen = $state(false);
</script>

<fieldset tabindex="-1" class="flex min-w-0 flex-col gap-2">
  <legend class="mb-2 text-lg font-semibold">What did the student do?</legend>
  <label class={TILE_CLASSES}>
    <input
      type="checkbox"
      class={TILE_INPUT_CLASSES}
      checked={hit}
      onchange={(e) => onhit(e.currentTarget.checked)}
    />
    Hit
  </label>
  <Button
    aria-haspopup="dialog"
    aria-pressed={skill !== ''}
    variant={skill !== '' ? 'primary' : 'secondary'}
    onclick={() => (dialogOpen = true)}
  >
    {skill === '' ? 'Used a skill' : skill}
  </Button>
</fieldset>
<SkillDialog bind:open={dialogOpen} choices={skillChoices} selected={skill} onchoose={onskill} />
