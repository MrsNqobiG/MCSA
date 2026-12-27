<script>let { props, children } = $props();</script>
<section>{#if props.title}<h2>{props.title}</h2>{/if}{@render children?.()}</section>
<style>section { padding: 16px; border-radius: var(--lk-radius-card); background: var(--t-surface); box-shadow: var(--lk-lift); display: flex; flex-direction: column; gap: 12px; } section :global(:is(h2, p, ul, ol)) { margin: 0; } h2 { font-size: 18px !important; }</style>
