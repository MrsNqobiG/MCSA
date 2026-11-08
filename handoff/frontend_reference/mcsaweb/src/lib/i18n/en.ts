export const copy = {
  brand: 'MCSA',
  help: 'Need help?',
  demo: 'DEMO DATA',
  saved: 'Saved on this phone, not sent yet',
  nav: {
    majita: 'Majita',
    betterMan: 'Better Man',
    help: 'Help',
    settings: 'Settings',
    profile: 'You'
  }
} as const;

export const languages = [
  { label: 'English', status: 'ready' },
  { label: 'isiZulu', status: 'incomplete' },
  { label: 'isiXhosa', status: 'incomplete' },
  { label: 'Setswana', status: 'incomplete' },
  { label: 'Afrikaans', status: 'incomplete' }
] as const;
