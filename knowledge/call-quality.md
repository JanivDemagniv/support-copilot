# Troubleshooting call quality

## Choppy or robotic audio

Choppy audio is almost always caused by the network, not by CloudDial. Try these steps in order:

1. Run the built-in test under **Help → Network test**. It measures latency, jitter and packet loss.
2. Move from Wi-Fi to a wired Ethernet connection, or move closer to the router.
3. Pause large downloads, video streaming and cloud backups during calls.
4. Ask your IT team to enable QoS for CloudDial traffic (UDP ports 10000–20000).

Healthy values are latency under 150 ms, jitter under 30 ms and packet loss under 1%.

## One-way audio

If only one side can hear, the cause is usually a firewall or NAT that blocks incoming media. Allow outbound UDP traffic to ports 10000–20000 and disable SIP ALG on the router. In the browser, also make sure the site has microphone permission.

## Echo

Echo usually comes from using laptop speakers with the built-in microphone. Use a headset. If the echo persists with a headset, lower the speaker volume and update the headset firmware.

## Dropped calls

Calls that drop after exactly 30 or 60 seconds point to a router that closes UDP sessions too early. Increase the router's UDP timeout to at least 120 seconds or disable SIP ALG. If calls drop randomly for many users at the same time, check the status page at status.clouddial.example before opening a ticket; it may be a known outage.

## When to contact support

Open a ticket if the network test shows healthy values and problems continue, if the status page shows no incident but several users are affected, or if a specific number cannot be reached. Include the time of the call, the numbers involved and the network test result.
