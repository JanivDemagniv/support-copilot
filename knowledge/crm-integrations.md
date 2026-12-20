# CRM integrations

## Supported CRMs

CloudDial integrates with Salesforce, HubSpot, Zoho CRM, Monday.com and Pipedrive. Integrations are available on the Business and Enterprise plans. Other systems can connect through webhooks and the REST API (see "API and webhooks").

## Connecting Salesforce

1. An admin opens **Integrations → Salesforce → Connect** and signs in with a Salesforce user that has API access.
2. Choose which Salesforce objects to match callers against: Leads, Contacts, Accounts or all three.
3. Turn on **Call logging** to create a Task in Salesforce for every call, with duration, direction and a link to the recording.
4. Turn on **Screen pop** to open the matching record in a new tab when a call starts.

## How caller matching works

CloudDial normalizes the caller's number to international format and searches the selected CRM objects. If several records match, the most recently modified record is used. If nothing matches, the screen pop offers to create a new lead.

## Troubleshooting integrations

- **Calls are not logged**: the connected Salesforce user may have lost API access or changed their password. Reconnect the integration.
- **Screen pop opens the wrong record**: duplicate phone numbers exist in the CRM. Merge the duplicates or restrict matching to Contacts only.
- **"Token expired" error**: integrations refresh their token automatically every 90 days. If the refresh fails, an admin must reconnect.
- Sync delays of up to 2 minutes are normal during peak hours.
