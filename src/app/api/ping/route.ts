export const instant = false;

/** Cheap liveness probe for the polling screens; a failed poll means stale data. */
export function GET() {
  return new Response(null, {
    status: 204,
    headers: { "cache-control": "no-store" },
  });
}
