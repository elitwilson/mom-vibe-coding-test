# Decisions

- The spec asks for an unkeyed `{#each}`, but the `svelte/require-each-key` lint rule fails on that. Keyed by index, which behaves the same as unkeyed (order is the caller's, labels may repeat).
