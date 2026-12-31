// Retry a fetch on transient network failures — dropped keep-alive sockets and
// the intermittent TLS corruption seen on flaky / VPN'd / proxied networks
// (ERR_SSL_DECRYPTION_FAILED_OR_BAD_RECORD_MAC surfaces as "fetch failed").
// Only thrown errors are retried; a returned Response (even 4xx/5xx) is a real
// answer and passes straight through. Retries fall inside Supabase's refresh-
// token reuse window, so retrying an auth refresh is safe.
export function fetchWithRetry(retries = 2, baseDelayMs = 300): typeof fetch {
  return async (input, init) => {
    let lastErr: unknown;
    for (let attempt = 0; attempt <= retries; attempt++) {
      try {
        return await fetch(input, init);
      } catch (err) {
        lastErr = err;
        if (attempt < retries) await new Promise((r) => setTimeout(r, baseDelayMs * (attempt + 1)));
      }
    }
    throw lastErr;
  };
}
