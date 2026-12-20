/* Signed-in freeCodeCamp user/session helpers.
   Uses the page-origin fetch (credentials: include) so the freeCodeCamp
   session cookies are sent; api.freecodecamp.org allows this origin via CORS. */
(function () {
  const NS = (globalThis.FCCSolverContent = globalThis.FCCSolverContent || {});
  const API_BASE = 'https://api.freecodecamp.org';

  /** Fetch the current session user.
   *  Signed out: { ok: true, signedIn: false, username: null, user: null }
   *  Signed in:  { ok: true, signedIn: true, username, user } */
  async function fetchSessionUser() {
    try {
      const response = await fetch(`${API_BASE}/user/session-user`, {
        method: 'GET',
        credentials: 'include',
        headers: { Accept: 'application/json' }
      });
      if (!response.ok) {
        return { ok: false, signedIn: false, username: null, user: null, error: `HTTP ${response.status}` };
      }
      const json = await response.json();
      const username = json && json.result ? String(json.result) : null;
      const user = username && json.user && json.user[username] ? json.user[username] : null;
      return {
        ok: true,
        signedIn: !!(username && user),
        username,
        user
      };
    } catch (error) {
      return {
        ok: false,
        signedIn: false,
        username: null,
        user: null,
        error: error && error.message ? error.message : String(error)
      };
    }
  }

  /** Build a Set of completed challenge ids from a session payload. */
  function completedIdSet(session) {
    const set = new Set();
    const list = session && session.user && Array.isArray(session.user.completedChallenges)
      ? session.user.completedChallenges
      : [];
    for (const item of list) {
      if (!item) continue;
      if (typeof item === 'string') set.add(item);
      else if (typeof item.id === 'string') set.add(item.id);
    }
    return set;
  }

  async function getCompletedIds() {
    const session = await fetchSessionUser();
    return {
      session,
      ids: completedIdSet(session)
    };
  }

  NS.user = {
    API_BASE,
    fetchSessionUser,
    completedIdSet,
    getCompletedIds
  };
})();
