/**
 * Ask Chrome's own accessibility tree, through CDP, whether it holds a node
 * with this role and accessible name. Playwright's aria snapshot computes names
 * with its own implementation; this checks what the browser hands to assistive
 * technology. Chromium only.
 *
 * @param {import('@playwright/test').Page} page
 * @param {string} role
 * @param {string} name
 * @returns {Promise<boolean>}
 */
export async function chromeHasNamedNode(page, role, name) {
  const cdp = await page.context().newCDPSession(page);
  try {
    await cdp.send('DOM.enable');
    await cdp.send('Accessibility.enable');
    const { root } = await cdp.send('DOM.getDocument', { depth: 0 });
    const { nodes } = await cdp.send('Accessibility.queryAXTree', {
      nodeId: root.nodeId,
      role,
      accessibleName: name,
    });
    return nodes.length > 0;
  } finally {
    await cdp.detach();
  }
}
