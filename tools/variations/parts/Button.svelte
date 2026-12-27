<script>let { props } = $props();</script>
<button type="button" class="lk-btn wide {props.quiet ? 'ghost' : ''}" disabled={props.waiting}>{props.label}</button>
<style>.lk-btn:disabled { opacity: .5; }</style>
