// See https://svelte.dev/docs/kit/types#app.d.ts
declare global {
  namespace App {
    interface Locals {
      /** L363: set only by /verify's reveal action when the reveal SUCCEEDED, so the re-rendered page is not logged twice. */
      verifyRevealed?: boolean;
      /** F43: the session lookup itself failed (a database fault), so `session: null` does not mean he is signed out. */
      sessionUnknown?: boolean;
      session: { id: string; accountId: string; handle: string; role: 'member' | 'expert' | 'moderator' | 'admin'; expertStatus: 'none' | 'pending' | 'verified' | 'declined'; mfaEnrolled: boolean } | null;
    }
  }
}

export {};
