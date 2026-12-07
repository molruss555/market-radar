const production = 'https://market-radar-6tn.pages.dev';

export async function subscriptionSettings() {
  if (location.origin !== production || !('serviceWorker' in navigator)) return null;
  const token = localStorage.getItem('mr-push-token');
  if (!token) return null;
  const [config, registration] = await Promise.all([
    fetch('/api/push-config', {cache: 'no-store'}).then(response => response.json()),
    navigator.serviceWorker.getRegistration('/'),
  ]);
  if (!config.md2 || !registration?.pushManager) return null;
  const subscription = await registration.pushManager.getSubscription();
  if (!subscription) return null;
  return async ({digest, urgent}) => {
    const response = await fetch('/api/preferences', {
      method: 'POST', headers: {'Content-Type': 'application/json'}, cache: 'no-store',
      body: JSON.stringify({endpoint: subscription.endpoint, token, digest, urgent}),
    });
    if (!response.ok) throw new Error('Preferences unavailable');
  };
}
