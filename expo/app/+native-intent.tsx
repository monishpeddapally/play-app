// Handles incoming deep links (play-app://... and https universal links).
// We preserve paths that map to real routes (game details, invitations, etc.)
// and only fall back to '/' for unrecognized URLs. Without this branching,
// every deep link would dump the user on the home tab instead of the match.
export function redirectSystemPath({
  path,
  initial,
}: { path: string; initial: boolean }) {
  try {
    const raw = path || '';
    const [pathname, queryString = ''] = raw.split('?');
    const normalized = pathname.replace(/^\/+/, '');
    const params = new URLSearchParams(queryString);

    // play-app://game/<id> or /game/<id>
    const gameMatch = normalized.match(/^game\/([^/]+)$/);
    if (gameMatch) return `/game/${gameMatch[1]}`;

    // Web share URL shape /g/<id> (when the user taps the share link with
    // the app installed and universal links resolve in-app).
    const shareMatch = normalized.match(/^g\/([^/]+)$/);
    if (shareMatch) return `/game/${shareMatch[1]}`;

    // Rewrite-free share URL shape /?g=<id>. This works on basic static
    // hosting where path rewrites like /g/:id -> /index.html are unavailable.
    const sharedGameId = params.get('g');
    if (sharedGameId) return `/game/${sharedGameId}`;

    // Player profile links.
    const playerMatch = normalized.match(/^player\/([^/]+)$/);
    if (playerMatch) return `/player/${playerMatch[1]}`;

    // Anything else routes back to the home tab.
    return '/';
  } catch {
    return '/';
  }
}
