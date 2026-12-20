# Users, roles and security

## Roles

- **Owner**: one per account. Manages billing and can transfer ownership.
- **Admin**: manages users, numbers, call flows and integrations. Cannot see billing.
- **Supervisor**: can listen to live calls and recordings of their team.
- **User**: makes and receives calls, manages their own voicemail and forwarding.

## Resetting a password

Users can reset their own password from the sign-in page with **Forgot password**. The reset link is valid for 30 minutes. Admins can send a reset link from **Users → select user → Send password reset**. Support agents never ask for passwords.

## Two-factor authentication

Admins can require two-factor authentication for everyone under **Settings → Security → Require 2FA**. Supported methods are an authenticator app and SMS. If a user loses their phone, an admin can reset their 2FA from the user's page.

## Single sign-on

Enterprise accounts can enable SSO with Microsoft Entra ID, Google Workspace or Okta (SAML 2.0). When SSO is on, users sign in only through the identity provider, and password reset in CloudDial is disabled.

## Removing a user

When an employee leaves, open **Users → select user → Remove**. You can reassign their number and voicemail to another user or release the number. Call history and recordings are kept according to the account's retention policy (default 90 days).
