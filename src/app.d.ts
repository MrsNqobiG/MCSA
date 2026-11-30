// See https://svelte.dev/docs/kit/types#app.d.ts
declare global {
  namespace App {
    interface Locals {
      /** L363: set only by /verify's reveal action when the reveal SUCCEEDED, so the re-rendered page is not logged twice. */
      verifyRevealed?: boolean;
      /** L649: true only when the session lookup itself failed (database fault). Never a grant: `session` is null with it. */
      sessionError?: boolean;
      session: { id: string; accountId: string; handle: string; role: 'member' | 'expert' | 'moderator' | 'admin'; expertStatus: 'none' | 'pending' | 'verified' | 'declined'; mfaEnrolled: boolean } | null;
    }
  }
}

export {};
