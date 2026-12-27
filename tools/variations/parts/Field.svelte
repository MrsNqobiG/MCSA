<script>let { props } = $props();</script>
<label>{props.label}{#if props.long}<textarea rows="3"></textarea>{:else}<input type="text" />{/if}</label>
