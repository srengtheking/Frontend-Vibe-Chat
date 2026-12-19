# VibeChat web

Use Node 22.12+ and the matching Backend-Vibe-Chat API. Run npm ci, copy missing variables from .env.example into .env.local, then start npm run dev. Keep existing keys. Restart Vite after changing environment values.

| Variable | Value |
| --- | --- |
| VITE_API_URL | Absolute Laravel API base ending in /api without a trailing slash. Used for HTTP and broadcasting authentication. |
| VITE_PUSHER_APP_KEY and VITE_PUSHER_APP_CLUSTER | Public key and cluster from the same Pusher app as Laravel. Enable client events for typing and calls. |
| VITE_VAPID_PUBLIC_KEY | Base64url public key matching the server's private key. Only the public half belongs in Vite. |

Serve dist at the origin root over HTTPS with an SPA fallback to index.html. Serve /sw.js, /manifest.webmanifest and the icon files directly. Localhost is suitable for development. Allow API requests and Authorization headers from the web origin. Enable the Laravel queue worker before testing live delivery.

## Verify

Run npm run lint, npm run build and node --test web-tests/sw.test.mjs. Use npm run preview for the built app. The following checks use two signed-in accounts.

1. Check the feed at 375, 768 and 1200 CSS pixels. Check focus, dark mode, reduced motion, the desktop rail and mobile tabs. Search by text and username, then clear the input for recent searches.
2. Open the composer. Attach up to four images or one video, toggle anonymous posting, and submit with Ctrl/Cmd+Enter. Check author privacy from another account. Open a gallery and try both arrow keys and Escape. Share to chat creates an editable draft.
3. Hover or long-press Like, or focus it and press ArrowUp then Tab. Choose a reaction and tap again to remove it. Add a reply, like it, edit it and delete it. Check paging after ten comments.
4. Create another post while the other account is scrolled down. Check the New posts pill and presence. Try editing, pinning, replying and deleting in a chat, reload and verify persistence. Disconnect and reconnect to check the offline banner and room queue.
5. Use /settings to enable push. Permission is requested only from the button. Hide the tab, send a direct message, then click the notification. Check the linked conversation, bell, title count, /notifications, and read controls. Try mute all and individual categories. On iOS, install VibeChat with Add to Home Screen and open the installed app before enabling push.
6. In Profile, update the bio under About, then inspect Posts and Photos. Anonymous posts stay off profile listings.

A browser subscription reports visibility every 25 seconds while visible and on visibility changes. An abruptly disconnected device may take up to 50 seconds to become eligible for push. Multiple tabs sharing a subscription use the most recent visibility report. If permission is denied, change the browser's site permissions and try again. If keys change, disable push and re-enable it.
