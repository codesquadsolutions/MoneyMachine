/** Chrome Web Store extension id for Flipur (fogehichjcaodeemoeiojkkihnbbonci). */
export const FLIPUR_EXTENSION_ID =
  String(import.meta.env.VITE_FLIPUR_EXTENSION_ID || "fogehichjcaodeemoeiojkkihnbbonci").trim();

export function canTalkToExtension() {
  return Boolean(typeof chrome !== "undefined" && chrome?.runtime?.sendMessage && FLIPUR_EXTENSION_ID);
}

/**
 * Ask the installed Flipur extension to claim Pro for this Firebase session.
 * @returns {Promise<{ ok: boolean, code?: string, error?: string, email?: string, missingExtension?: boolean }>}
 */
export async function handoffProToExtension({ idToken, refreshToken, email }) {
  if (!canTalkToExtension()) {
    return {
      ok: false,
      missingExtension: true,
      code: "no-extension",
      error: "Install the Flipur Chrome extension, then try again from this page.",
    };
  }
  try {
    const res = await chrome.runtime.sendMessage(FLIPUR_EXTENSION_ID, {
      type: "flipur-pro-activate",
      idToken,
      refreshToken,
      email,
    });
    if (res == null) {
      return {
        ok: false,
        missingExtension: true,
        code: "no-extension",
        error: "Could not reach the Flipur extension. Install or enable it, then try again.",
      };
    }
    return res;
  } catch (err) {
    const msg = String(err?.message || err || "");
    if (/receiving end does not exist|Could not establish connection/i.test(msg)) {
      return {
        ok: false,
        missingExtension: true,
        code: "no-extension",
        error: "Flipur extension not found. Install it from flipur.trade, then return here.",
      };
    }
    return { ok: false, code: "bridge", error: msg || "Could not activate the extension." };
  }
}

export async function queryExtensionProStatus() {
  if (!canTalkToExtension()) return { ok: false, missingExtension: true };
  try {
    const res = await chrome.runtime.sendMessage(FLIPUR_EXTENSION_ID, { type: "flipur-pro-status" });
    return res || { ok: false, missingExtension: true };
  } catch {
    return { ok: false, missingExtension: true };
  }
}
