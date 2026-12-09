import { base44 } from '@/api/base44Client';

/**
 * Open the creator's Stripe Express dashboard in a new tab.
 *
 * The login link has to be fetched first, and browsers (Safari above all, and
 * embedded previews) block a tab opened after that wait because it no longer
 * counts as the click. So the tab opens right away, inside the click, and is
 * pointed at Stripe once the link arrives. If no tab could open at all, this
 * page goes to Stripe instead. Must be called straight from a click handler.
 */
export async function openStripeDashboard() {
  const tab = window.open('', '_blank');
  if (tab) {
    try {
      tab.opener = null;
      tab.document.title = 'Opening Stripe…';
      tab.document.body.style.cssText = 'margin:0;display:grid;place-items:center;height:100vh;background:#0a1226;color:#fff;font:600 15px system-ui,sans-serif';
      tab.document.body.textContent = 'Opening your Stripe dashboard…';
    } catch {
      // A tab we can't write to still works; it just stays blank until Stripe loads.
    }
  }

  try {
    const response = await base44.functions.invoke('startPayoutSetup', {
      origin: window.location.origin,
      action: 'dashboard',
    });
    const url = response.data?.url;
    if (!url) throw new Error(response.data?.error || 'Stripe didn’t send a link. Try again.');

    if (tab && !tab.closed) {
      tab.location.href = url;
    } else {
      // No tab (popups blocked): leave for Stripe from the top window, since
      // Stripe won't load inside a frame.
      try {
        window.top.location.href = url;
      } catch {
        window.location.href = url;
      }
    }
  } catch (error) {
    if (tab && !tab.closed) tab.close();
    throw new Error(error?.response?.data?.error || error?.message || 'Stripe could not be reached. Try again.');
  }
}
