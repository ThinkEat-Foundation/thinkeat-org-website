# Monetary donations: launch checklist

The static donate.html page uses public donation-config.js and donation.js. No backend, payment credentials or donor records belong in this public repository.

## Before activating
- Verify federal tax-exempt eligibility, applicable California charity registration and other solicitation requirements; obtain authorized Foundation approval.
- Confirm the bank permits charitable receipts through Zelle for the Foundation account.
- Verify the exact registered Zelle recipient and the recipient name a donor sees, and export the official QR from the bank if available.
- Verify the Venmo Charity Profile and its actual share URL, handle and official QR; do not use a personal or ordinary business account.
- Add actual provider QR images locally under assets/ if available; test both on another device. Never commit a sample or guessed payment destination.
- Populate the public configuration for the approved channels. Set the channel enabled flag(s), then launchApproved to true only after review. Channels may be enabled independently.
- Test at desktop and mobile widths, with analytics accepted and declined, and verify links, QR recipient, email request and accessibility.
- Make a small authorized payment to each channel being enabled, verify the Foundation receives it, verify the actual Venmo receipt and manually issue a Zelle receipt. Review transfer/refund procedures. No payment should be initiated by engineering without approval.
- Review the privacy disclosure and donation wording; merge and publish only after the above checks pass. If there is no approved channel, do not promote the page publicly.

## Zelle receipt workflow
Verify the received transaction in the bank records. Record donor name and email if available, date, gross amount, channel, transaction reference, acknowledgment ID and sent date in a restricted financial ledger. Send an email acknowledgment stating ThinkEat Foundation, EIN 42-4430436, donor name, gift date, gross amount and that no goods or services were provided in exchange (only if true). Proactively acknowledge gifts of $250 or more if contact details are available. Respond promptly to receipt requests, including small gifts. Correct acknowledgments for refunds and avoid duplicates.

Venmo Charity sends its own receipt on the Foundation's behalf. Reconcile gross donations, fees, net transfers, refunds and chargebacks against financial records. Do not link donor records to ThinkEat app accounts. Do not send donor identity, transaction reference or amount to GA4.

IRS: https://www.irs.gov/charities-non-profits/charitable-organizations/charitable-contributions-written-acknowledgments
California: https://oag.ca.gov/charities/initial-reg
Venmo: https://help.venmo.com/cs/articles/receiving-donations-faq-vhel180

## Analytics
Existing opt-in consent remains authoritative. donate_link_click, donation_zelle_copy_click and donation_venmo_click measure intent, not completed donations. GA4 page views can identify visits to donate.html. No new backend integration or payment success tracking.
