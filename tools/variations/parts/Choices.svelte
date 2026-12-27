<script>let { props } = $props();</script>
<fieldset><legend>{props.legend}</legend>{#each props.options as o, i}<label><input type={props.many ? 'checkbox' : 'radio'} name={props.legend} checked={i < props.picked} /><span>{o}</span></label>{/each}</fieldset>
<style>fieldset { border: 0; margin: 0; padding: 0; } legend { padding: 0 0 4px; font-weight: 700; } label { min-height: 48px; display: flex; align-items: center; gap: 12px; } input { width: 22px; height: 22px; accent-color: var(--w-ember); }</style>
