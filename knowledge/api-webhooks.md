# API and webhooks

## REST API

The CloudDial REST API is available on the Business and Enterprise plans. Create an API key under **Settings → Developers → API keys**. Send it in the `Authorization: Bearer <key>` header. The base URL is `https://api.clouddial.example/v1`.

Common endpoints:

- `GET /calls`: call history with filters for date, user and direction.
- `GET /calls/{id}/recording`: a temporary download link for a recording.
- `POST /calls`: start an outbound call between a user and a number (click-to-call).
- `GET /users` and `POST /users`: list and create users.

The rate limit is 60 requests per minute per API key. Requests above the limit get HTTP 429 with a `Retry-After` header.

## Webhooks

Webhooks send an HTTP POST to your server when an event happens. Configure them under **Settings → Developers → Webhooks**. Available events: `call.started`, `call.answered`, `call.ended`, `voicemail.received` and `recording.ready`.

Each request includes an `X-CloudDial-Signature` header, an HMAC-SHA256 of the body signed with your webhook secret. Always verify it before trusting the payload.

## Delivery and retries

Your endpoint must answer with a 2xx status within 10 seconds. Failed deliveries are retried 5 times with exponential backoff (1, 2, 4, 8 and 16 minutes). After 5 failures the webhook is paused and the admin gets an email. You can resume it and replay missed events from the webhook's page.
