<script lang="ts">
  import type { Member } from '$contracts/app';
  export let member: Member;
  export let compact = false;
</script>

<div class="member-row">
  <span class="avatar {member.tone}" aria-hidden="true">{member.initials}</span>
  <div>
    <strong>{member.handle}</strong>
    {#if !compact}<small>{member.note}</small>{/if}
  </div>
</div>
