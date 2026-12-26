// Opens an address in a new tab when it is known only after a question to the server.
// findUrl: returns a promise of the address. Its error closes the tab and goes on to the caller.
// Returns false when the browser blocked the tab.
export async function openTab(findUrl) {
  // The tab opens at the click itself. A browser blocks a tab that opens later.
  const tab = window.open('', '_blank');
  try {
    const url = await findUrl();
    if (!tab) return false;
    // The other page gets no access to this one.
    tab.opener = null;
    tab.location.replace(url);
    return true;
  } catch (error) {
    tab?.close();
    throw error;
  }
}
