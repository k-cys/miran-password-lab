# Manual test checklist

Run these by eye before each release, in addition to `tests/test.html` (automated, browser) and `node tests/run-node.mjs` (engine only).

Serve the folder (`python -m http.server 8080`) and open `http://localhost:8080`.

## Full flow (Arabic and English)

- [ ] Stage 1: "Start the lab" stays disabled until the consent box is ticked.
- [ ] Stage 2: "Suggest an example" fills a weak password; "New employee" changes the persona; the email ends in `@miran-lab.test`.
- [ ] Stage 2: the browser does not offer to save the password.
- [ ] Stage 3: the meter, guess estimate and findings update while typing; the matching part of the password is highlighted.
- [ ] Stage 4: `Riyadh2024!` is cracked in round 3 with the rule "riyadh + capital first letter + add 2024!". A passphrase such as `lamp-orbit-cedar-velvet-river` is not cracked and the attack stops at its limit.
- [ ] Stage 4: "Stop" stops the attack within a fraction of a second.
- [ ] Stage 5: the demo password is found; the device rate appears; the table and chart fill in.
- [ ] Stage 6: five scenarios, lockout row, assumptions panel with sources and date, top 3 tips, three habits.
- [ ] Stage 6: "Improve the password and re-test" goes back to stage 3; after a new run, stage 6 shows "Attempt 1 / Attempt 2".
- [ ] Stage 7: first and final password masked (first and last character only); no hash visible.
- [ ] Stage 7: quiz feedback after submitting; score out of 100; badge at 70 or more.
- [ ] Stage 7: "Print or save as PDF" gives a clean, light report without buttons or navigation.
- [ ] Stage 7: "Start over" returns to stage 1 with an empty password.
- [ ] Language switch on any stage keeps the stage and the data, and mirrors the layout.

## Privacy

- [ ] DevTools → Network: after the page has loaded, no request appears during the whole flow.
- [ ] DevTools → Application → Storage: only `miran-pwlab-lang` in Local Storage; no cookies, session storage or IndexedDB.
- [ ] DevTools → Console: no errors and no password in any message.

## Layout

Check every stage at these widths, in Arabic and English:

- [ ] 360 px (small phone): no horizontal scrolling; stepper replaced by "Stage n of 7" bar; Back/Next bar at the bottom.
- [ ] 768 px (tablet)
- [ ] 1280 px (desktop)

## Accessibility

- [ ] Keyboard only: every control reachable with Tab, visible focus ring, quiz answerable with arrow keys.
- [ ] Screen reader spot check (NVDA on Windows, VoiceOver on macOS/iOS): stage headings, meter value, attack results are announced.
- [ ] Operating-system "reduce motion" on: no animations.
- [ ] Strength is never shown by colour alone (label text always present).

## Browsers

- [ ] Chrome / Edge (desktop and Android)
- [ ] Firefox
- [ ] Safari (macOS and iOS)
