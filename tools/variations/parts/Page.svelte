<script>let { props, children } = $props();</script>
<nav aria-label="Help now"><a class="help-link hl" href="/help">I need help now</a></nav>
<div class="phone lk lk-page"><main><p class="lk-label">Demo</p><h1>{props.title}</h1><p class="lede">{props.lede}</p>{@render children?.()}</main></div>
<style>.hl { display: flex; align-items: center; justify-content: center; min-height: 48px; margin: 10px 16px 0; border: 1.5px solid var(--ink); border-radius: 14px; background: var(--white); color: var(--ink); font-weight: 700; font-size: 15px; text-decoration: none; }</style>
