/**
 * The tracking code pasted from this deployment's website in the Nithly dashboard (Website →
 * Analytics → Tracking code), exactly as the dashboard gives it. Optional: without it, the site
 * loads no analytics and shows no consent banner. Each deployment pastes its own website's code,
 * so staging and production never share a tracking ID.
 */
const pattern =
  /^<script async src="(https:\/\/[a-z0-9.-]+(?::\d+)?|http:\/\/(?:[a-z0-9-]+\.)*localhost:\d+)\/assets\/analytics\/v1\.js" data-tracking-id="([0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12})"><\/script>$/u;

export type TrackingCode = { snippet: string; origin: string; trackingId: string };

export const readTrackingCode = (value: string | undefined): TrackingCode | null => {
  const snippet = value?.trim();
  if (!snippet) return null;
  const match = pattern.exec(snippet);
  if (!match?.[1] || !match[2]) {
    throw new Error(
      'VITE_NITHLY_TRACKING_CODE must be the tracking code from the website’s Analytics panel in Nithly, unchanged.',
    );
  }
  return { snippet, origin: match[1], trackingId: match[2] };
};
