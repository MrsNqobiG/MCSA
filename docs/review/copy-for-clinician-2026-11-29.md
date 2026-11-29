# Wording for sign-off: log-out, deletion and a help request in flight (29 Nov 2026, L635–L653)

Every line below is on screen in the build and is marked ⟦COPY-UNREVIEWED⟧; the ones that speak about a help request are also ⟦CLINICIAN-UNSIGNED⟧. They were written by the build in plain crisis voice (no kasi), not by a clinician. The text is copied by script from `src/lib/MockupApp.svelte`, so it is exactly what a man reads. Nothing here contains a phone number: each panel links to the help page.

For each: **OK**, or the words you want instead. Signed by: ________  Date: ________

| # | When he sees it | The words | OK / change to |
|---|---|---|---|
| 1 | Log-out tapped while a help request is still being sent (panel "One moment.") | Sending your help request to the on-call team first. Then you can log out. | |
| 2 | The request reached the on-call team; he may now log out (panel "Help request sent.") | Sent to the on-call team. You can log out now. After you log out, this app cannot show you their answer on this phone: the numbers on the help page always work. | |
| 3 | No signal; the request is kept on the phone; he is not logged out (panel "Not logged out.") | Your help request has not gone yet: there is no signal. You are still signed in, so it can go to the on-call team when signal returns. Logging out now would stop it. Please use a number on the help page now. | |
| 4 | The same, when he tapped "Delete everything" (shown in the delete confirmation) | Your help request has not gone yet: there is no signal. Nothing has been deleted, so it can still go to the on-call team when signal returns. Deleting now would stop it. Please use a number on the help page now. | |
| 5 | Deletion finished after his help request was sent first (on the "Done." / "Deletion started." screen) | Your help request was sent to the on-call team first. After this, the app cannot show you their answer: the numbers on the help page always work. | |
| 6 | The sign-out call did not reach the server (panel "Not signed out yet.") | We could not sign you out on our server: it did not answer. This phone can still open your account. What was kept on this phone has been cleared. Try again when you have signal. | |
| 7 | In the delete confirmation, before he confirms | Your private journal and goals are kept only on this phone. They are cleared from it now and cannot be brought back. | |
| 8 | A private wipe could not finish (panels "Signed out." / "Deletion started.") | Your private journal and goals are still on this phone. The phone would not let us clear them just now. | |
| 9 | He tapped "Clear them now" and it still could not finish | Still not cleared. Close any other tabs of this app and try again. We will also try the next time you open the app. | |

## Headings and buttons

| Kind | Words | Where | OK / change to |
|---|---|---|---|
| Heading | One moment. | panel title | |
| Heading | Help request sent. | panel title | |
| Heading | Not logged out. | panel title | |
| Heading | Not signed out yet. | panel title | |
| Heading | Signed out. | panel title | |
| Heading | Deletion started. | panel title | |
| Button | Log out now | after "Help request sent." | |
| Button | Stay signed in | on "Help request sent." and "Not logged out." | |
| Button | Log out anyway: my help request will not be sent | on "Not logged out." | |
| Button | Delete anyway: my help request will not be sent | in the delete confirmation, when a request is kept and unsent | |
| Button | Try again | on "Not signed out yet." | |
| Button | Clear them now | when a private wipe could not finish | |
| Note under Log out (Settings) | Logging out clears your private journal and goals from this phone. They are kept nowhere else and cannot be brought back. | Settings | |

## Questions only a clinician can answer

1. After his request is sent and he logs out, the panel says the app cannot show him the team's answer on that phone. Is that the right thing to say at that moment, and in those words?
2. "Log out anyway" and "Delete anyway" let him abandon a request that has not gone. Should the panel say more than "Please use a number on the help page now"?
3. Log-out waits up to 13 seconds for a request that is being sent. Is a visible wait acceptable, or should the wait be shorter?
