// See https://svelte.dev/docs/kit/types#app.d.ts
declare global {
  namespace App {
    interface Locals {
      session: { id: string; accountId: string; handle: string; role: 'member' | 'expert' | 'moderator' | 'admin'; expertStatus: 'none' | 'pending' | 'verified' | 'declined'; mfaEnrolled: boolean } | null;
    }
  }
}

export {};
