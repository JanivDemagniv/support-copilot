# Call forwarding and ring groups

## Forwarding calls to a mobile number

Users can forward calls to any phone number. In the app, open **Settings → Call forwarding** and choose one of the rules:

- **Always**: every call goes straight to the forwarding number.
- **When busy**: calls are forwarded only while you are on another call.
- **No answer**: calls are forwarded after a set number of seconds (default 20).
- **When offline**: calls are forwarded when none of your devices is signed in.

Forwarding to international numbers is disabled by default. An admin can enable it under **Settings → Security → International calling**.

## Ring groups

A ring group lets several users answer the same number. Create one under **Ring groups → New group** and choose a ring strategy:

- **Simultaneous**: all members ring at once.
- **Round robin**: calls rotate between members to spread the load.
- **Sequential**: members ring one after another in a fixed order.

If nobody answers within the group timeout (default 30 seconds), the call goes to the group's voicemail box or to a fallback destination.

## Forwarding is not working

If forwarded calls do not arrive, check that:

1. The forwarding number is saved in international format (for example +972501234567).
2. The rule is turned on and is not overridden by Do Not Disturb.
3. International calling is enabled if the number is outside your country.
4. Your plan includes outbound minutes. Forwarded calls use outbound minutes.
