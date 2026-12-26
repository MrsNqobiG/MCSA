<script>let { props } = $props();</script>
<div>{#each props.items as t, i}<button type="button" aria-pressed={i === 0}>{t}</button>{/each}</div>
<style>div { display: flex; flex-wrap: wrap; gap: 8px; } button { min-height: 48px; padding: 0 16px; border: 0; border-radius: 3px; background: var(--t-surface); color: var(--t-text); font-weight: 600; font-size: 14px; box-shadow: var(--lk-lift); } button[aria-pressed='true'] { background: var(--t-text); color: var(--t-surface); }</style>
