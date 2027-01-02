// ============================================================================
// SAFE LISTING CALL
// ----------------------------------------------------------------------------
// Wraps a listing-service call so a real-world hiccup — the DDF feed not yet
// active, an expired token refresh failing, a transient network error —
// results in an empty/fallback result instead of crashing the whole page.
// The error is still logged server-side so it's visible in Vercel's logs.
// ============================================================================

/** Like safeListingCall, but says why it failed so the page can tell the visitor. */
export async function tryListingCall<T>(fn: () => Promise<T>, fallback: T): Promise<{ data: T; problem: string | null }> {
  try {
    return { data: await fn(), problem: null };
  } catch (err) {
    console.error("[listingService] call failed:", err);
    const text = err instanceof Error ? err.message : "";
    // A short reference that is safe to show: never the feed's own message.
    const status = /failed: (\d{3})/.exec(text)?.[1] ?? "no answer";
    return { data: fallback, problem: `${/token/.test(text) ? "login" : "feed"} ${status}` };
  }
}

export async function safeListingCall<T>(fn: () => Promise<T>, fallback: T): Promise<T> {
  try {
    return await fn();
  } catch (err) {
    console.error("[listingService] call failed, using fallback:", err);
    return fallback;
  }
}
