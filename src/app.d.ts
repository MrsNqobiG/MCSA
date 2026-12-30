// See https://svelte.dev/docs/kit/types#app.d.ts
declare global {
  namespace App {
    /** F2: "Try this too" hands the win's words to Start a Plan without putting them in the address. */
    interface PageState { planTitle?: string; /** F446: he just sent a link-up */ linkupSent?: boolean; /** N115: the lesson it came from */ planFrom?: string; /** F3: a milestone's words, for Post a win */ winText?: string; /** F23: the same, for a crew */ crewText?: string }
    interface Locals {
      /** L363: set only by /verify's reveal action when the reveal SUCCEEDED, so the re-rendered page is not logged twice. */
      verifyRevealed?: boolean;
      /** F43: the session lookup itself failed (a database fault), so `session: null` does not mean he is signed out. */
      sessionUnknown?: boolean;
      /** X-12: how long this staff sign-in has been quiet; `idleEnded` when that ended it. */
      idle?: import('$lib/server/staff-idle').Idle | null;
      idleEnded?: boolean;
      session: { id: string; accountId: string; handle: string; role: 'member' | 'expert' | 'moderator' | 'admin'; expertStatus: 'none' | 'pending' | 'verified' | 'declined'; mfaEnrolled: boolean } | null;
    }
  }
}

export {};
