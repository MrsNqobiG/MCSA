// See https://svelte.dev/docs/kit/types#app.d.ts
declare global {
  namespace App {
    // the crisis path's unexpected-error body (src/lib/server/crisis-error.ts) also carries the help link
    interface Error { message: string; ok?: false; reason?: 'server_error'; helpUrl?: '/help' }
    interface Locals {
      session: { id: string; accountId: string; handle: string; role: 'member' | 'expert' | 'moderator' | 'admin'; expertStatus: 'none' | 'pending' | 'verified' | 'declined'; mfaEnrolled: boolean } | null;
    }
  }
}

export {};
