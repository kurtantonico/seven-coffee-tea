import "server-only";
import { headers } from "next/headers";

/**
 * The address the customer is actually on (from the request), so return links — PayMongo,
 * Google/Facebook sign-in, email confirmation — always come back to this deployment.
 * NEXT_PUBLIC_SITE_URL is only a fallback for calls without a request.
 */
export async function siteUrl(): Promise<string> {
  try {
    const h = await headers();
    const host = h.get("x-forwarded-host") ?? h.get("host");
    if (host && /^[a-z0-9.-]+(:\d+)?$/i.test(host)) {
      const proto = h.get("x-forwarded-proto") ?? (host.startsWith("localhost") || host.startsWith("127.") ? "http" : "https");
      return `${proto}://${host}`;
    }
  } catch { /* outside a request */ }
  return process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000";
}
