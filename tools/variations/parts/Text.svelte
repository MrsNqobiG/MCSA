<script>let { props } = $props();</script>
<p class={props.small ? 'small' : ''}>{#if props.strong}<strong>{props.strong}</strong>{#if props.text}<br />{/if}{/if}{props.text}</p>
<style>p { margin: 0; }</style>
