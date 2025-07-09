# Meteor Push PWA

A Progressive Web App built on Meteor 3 and React that delivers Web Push notifications
through the browser's own Push API — no Firebase, no third-party push service. Users
authenticate with email and password, receive personal or broadcast notifications, and
can install the app to their home screen.

Built as a learning project to understand the full push pipeline end to end: VAPID key
exchange, subscription storage, service worker lifecycle, and Meteor's reactive data
layer driving the UI.

## Stack

| | |
|---|---|
| Framework | Meteor 3.2.2 |
| UI | React 18, TypeScript |
| State | Zustand 4 |
| Database | MongoDB (Meteor's bundled instance) |
| Push | `web-push` 3.6 with VAPID |

## Features

- Email/password accounts via `accounts-password`, with rate limiting on login and signup
- Web Push notifications — personal, broadcast, and priority-tagged urgent pings
- Service worker handling push delivery, notification clicks, and cache versioning
- Installable PWA with a manifest and a custom install prompt
- iOS support throughout: Safari detection, `navigator.standalone` install checks,
  a Share → Add to Home Screen walkthrough, Apple meta tags, and a guard for
  Safari not exposing the Notification API
- Live presence and activity tracking over Meteor's reactive subscriptions
- Notification state synced between server and client through a `useNotificationsSync` hook

## Running it locally

Requires [Meteor 3.2.2](https://docs.meteor.com/install.html) and Node 18+.

```bash
git clone https://github.com/devshad-01/meteor-push-pwa.git
cd meteor-push-pwa
npm ci
```

Push notifications need a VAPID key pair:

```bash
npx web-push generate-vapid-keys
```

Copy the example settings and fill in the keys:

```bash
cp settings-example.json settings.json
```

```json
{
  "vapid": {
    "email": "mailto:you@example.com",
    "publicKey": "...",
    "privateKey": "..."
  },
  "public": {
    "vapidPublicKey": "...",
    "appName": "PWA Notification App"
  }
}
```

The public key appears in both blocks — the client needs it to create a subscription,
the server needs it to sign the payload.

```bash
meteor run --settings settings.json
```

Runs on `http://localhost:3000`. Push works on localhost without TLS; on any other host
it requires HTTPS.

On iOS, Web Push requires iOS 16.4 or later and the app added to the home screen —
a Safari tab alone cannot receive push.

## How push works here

```
Client                     Server                  Push Service        Service Worker
  |                          |                          |                    |
  |-- request permission --> |                          |                    |
  |-- subscribe() ---------- | ---------------------->  |                    |
  |-- subscriptions.add ---> |                          |                    |
  |                     (stored in Mongo)               |                    |
  |                          |                          |                    |
  |                          |-- web-push.send -------> |                    |
  |                          |   (VAPID signed)         |-- push event ----> |
  |                          |                          |      showNotification()
```

The subscription object the browser returns is stored per user in the `subscriptions`
collection. Sending a notification looks the subscription up and hands the encrypted
payload to the push service; the service worker receives it even when no tab is open.

## Project layout

```
client/              Client entry point
imports/
  api/
    collections.ts   Mongo collection definitions
    notifications.ts Methods and publications for push, notifications, tracking
  stores/            Zustand stores: auth, notifications, tracking
  ui/                React components
public/
  manifest.json      PWA manifest
  sw.js              Service worker
  icons/             App icons
server/main.ts       Startup, rate limit rules, publications
```

## Meteor methods

Notifications:

- `notifications.send(targetUserId, notification)`
- `notifications.broadcast(notification)` / `notifications.sendBroadcast(notification)`
- `notifications.markAsRead(id)`, `notifications.markAllAsRead()`
- `notifications.remove(id)`, `notifications.clearAll()`

Subscriptions:

- `subscriptions.add(subscription, userId)`
- `subscriptions.remove(userId)`, `subscriptions.clearAll()`

Tracking:

- `tracking.updateStatus(status, sessionId)`
- `tracking.heartbeat(sessionId)`
- `tracking.logActivity(activity)`
- `tracking.disconnect(sessionId)`

## Collections

`users`, `notifications`, `subscriptions`, `userActivity`, `onlineUsers`.

## Security notes

Method arguments are validated with `check`. `DDPRateLimiter` rules cover `login`,
`createUser`, `notifications.send` and `notifications.broadcast`. Login sessions expire
after 30 days.

`settings.json` holds the VAPID private key and is gitignored — do not commit it. For
deployment, pass settings through the platform's own configuration rather than the file.

## Deployment

```bash
meteor deploy your-app.meteorapp.com --settings settings.json
```

Push requires HTTPS with a certificate valid for the deployed hostname, otherwise the
browser refuses to register the service worker.

## Known limitations

- The service worker registers a `sync` handler pointing at `/api/sync-notifications`,
  an endpoint that does not exist yet. Background sync is scaffolding, not a working
  feature.
- No automated tests beyond the Meteor test harness skeleton.
- `apple-touch-icon` points at an SVG. iOS ignores SVG here and needs a PNG, so the
  home screen icon falls back to a page snapshot. The manifest icons are SVG-only
  for the same reason.

## License

MIT — see [LICENSE](LICENSE).
