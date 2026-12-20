// Browser and standalone demos use the same guest data and never open an account.
const selected = document.documentElement.dataset.demo ?? new URLSearchParams(location.search).get('demo');
export const demoMode = selected === 'love' || selected === 'move' ? selected : null;
