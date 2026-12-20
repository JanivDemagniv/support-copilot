# Setting up an IVR menu

## What an IVR does

An IVR (interactive voice response) menu greets callers and routes them by key press, for example "Press 1 for sales, press 2 for support". IVR menus are available on the Business and Enterprise plans.

## Creating a menu

1. Go to **Call flows → IVR menus → New menu**.
2. Upload a greeting as an MP3 or WAV file (up to 5 MB), or type the text and choose a text-to-speech voice. Hebrew, English, Arabic and Russian voices are available.
3. Map each key (0–9, *, #) to a destination: a user, a ring group, another IVR menu, voicemail or an external number.
4. Set what happens when the caller presses nothing. By default the greeting repeats twice and then the call goes to the operator.
5. Assign the menu to a phone number under **Numbers → Routing**.

## Business hours and holidays

Each IVR can have a separate after-hours menu. Holidays are added under **Settings → Holidays**; on a holiday the after-hours menu plays all day.

## Common IVR problems

- **The greeting is silent**: re-upload the file as MP3, 44.1 kHz, mono. Files with unusual encodings may play as silence.
- **Key presses are ignored**: some carriers send DTMF tones in-band. Switch **DTMF mode** to "Auto" in the menu's advanced settings.
- **Callers hear the wrong menu**: check which menu is assigned to the number and whether the holiday calendar is active.
