# ThinkEat.org — website analytics and Google Ads measurement

## Architecture

- GA4 web ID: `G-87F9GWFM7L`; Google Ads destination: `AW-18586338069`.
- Shared first-party integration: `analytics-config.js` and `analytics.js`.
- One Google tag library is loaded using the existing GA4 ID; Ads is configured separately with `gtag("config", ...)`. Do not paste a second bootstrap snippet or publish GTM for the same events.
- Confirm the native Ads conversion labels in `analytics-config.js` against the existing Google Ads actions before release.
- GA4 custom events are routed explicitly to GA4; native Ads events use platform-specific conversion labels.

## Consent

The existing consent flow is preserved: denied global defaults, granted US regional defaults for undecided visitors without GPC, saved preferences and Google consent mode. Undecided non-US visitors may send limited cookieless signals under denied consent. Explicit decline blocks the tag. Analytics-only, legacy analytics consent and Global Privacy Control do not configure the new Ads destination or send native events. Accepting all can configure Ads when analytics is already running. Withdrawal updates consent, attempts cookie cleanup and reloads the page. The footer Privacy preferences control remains unchanged.

## Events

- GA4 `page_view`: automatic as before.
- GA4 `ios_app_store_click` and `android_play_store_click`: unchanged names and link URL parameter; explicitly routed to GA4.
- Native Ads `conversion`: one matching label event per qualifying store link click when enabled and permitted by the consent flow.
- Donation engagement remains GA4-only; never send payment or donor data.
- Clicking a web-linked QR image is measured like any other store link; a separate phone's camera scan is not tracked. Clicks are not installs.
- Do not recreate custom click events from GA4 Enhanced Measurement or a GTM container.

## Before release

1. Run `node --test tests/*.test.cjs`.
2. Confirm the Ads ID and labels in the existing native actions in Goals > Conversions > Summary; keep them Secondary until verified.
3. Verify every HTML page includes both shared scripts in order, with defer, and no second tag loader.
4. Check HTTP redirects from apex and www, including preservation of a dummy `gclid` query parameter. Do not create fake ad clicks or fabricated conversions.
5. Check privacy policy and consent behavior; use a test browser that has accepted advertising for positive tag tests.

## After deployment

1. Use Google Ads' conversion troubleshooting / Tag Assistant workflow. Confirm the Ads destination is detected and ordinary page loads do not fire native conversions.
2. Click each download button in mobile view; verify only its matching native conversion and label, normal navigation, and its corresponding GA4 event in Realtime or DebugView. Check unrelated/donation clicks do not send native conversions.
3. Test decline, analytics-only and GPC cases.
4. Verify both native actions in Google Ads; tag verification is not an attributed conversion.
5. Once verified, switch native actions to Primary and GA4 imports to Secondary under the existing outbound-click goal. Check campaign goal inclusion to avoid duplicate bidding signals.
6. Check campaign warning, ask Ad Grants support to recheck the reported compliance restriction, and compare impressions/clicks with baseline. Verification does not guarantee the restriction or rank problem will clear.

## Rollback

Set `adsEnabled: false` to disable native Ads while retaining GA4. Set `enabled: false` to stop the shared integration. If native actions have become Primary, coordinate a conversion goal rollback in Ads separately.
