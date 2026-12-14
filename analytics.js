/* ThinkEat GA4 and Ads: US opt-out default, opt-in elsewhere. */
(function () {
  "use strict";

  var settings = window.THINKEAT_ANALYTICS || {};
  var measurementId = String(settings.measurementId || "").trim();
  if (settings.enabled !== true || !/^G-[A-Z0-9]+$/i.test(measurementId)) {
    return;
  }

  var adsId = String(settings.adsConversionId || "").trim();
  var adsLabels = settings.adsConversionLabels || {};
  var adsEnabled = settings.adsEnabled === true && /^AW-\d+$/.test(adsId) &&
    /^[A-Za-z0-9_-]+$/.test(String(adsLabels.ios || "")) &&
    /^[A-Za-z0-9_-]+$/.test(String(adsLabels.android || "")) &&
    adsLabels.ios !== adsLabels.android;

  var consentKey = "thinkeat.website.consent.v2";
  var legacyKey = "thinkeat.analytics.consent.v1";
  var privacySignal = navigator.globalPrivacyControl === true;
  var effectiveChoice = null;
  var analyticsStarted = false;
  var adsConfigured = false;
  var preferencesPanel = null;

  function readChoice() {
    try {
      var value = window.localStorage.getItem(consentKey);
      if (value === "all" || value === "analytics" || value === "declined") return value;
      var legacy = window.localStorage.getItem(legacyKey);
      return legacy === "declined" ? "declined" : legacy === "allowed" ? "legacy-analytics" : null;
    } catch (error) {
      return null;
    }
  }

  function rememberChoice(value) {
    try {
      window.localStorage.setItem(consentKey, value);
      // Keep older cached versions from reviving broader consent after withdrawal.
      window.localStorage.setItem(legacyKey, value === "declined" ? "declined" : "allowed");
    } catch (error) {
      // Allow the current page to work if the browser blocks storage.
    }
  }

  function consentState(choice) {
    var analytics = choice === "all" || choice === "analytics" || choice === "legacy-analytics";
    var ads = choice === "all" && !privacySignal;
    return {
      analytics_storage: analytics ? "granted" : "denied",
      ad_storage: ads ? "granted" : "denied",
      ad_user_data: ads ? "granted" : "denied",
      ad_personalization: ads ? "granted" : "denied"
    };
  }

  // Queue regional defaults and saved preferences before the Google tag loads.
  window.dataLayer = window.dataLayer || [];
  window.gtag = window.gtag || function () {
    window.dataLayer.push(arguments);
  };
  effectiveChoice = readChoice();
  window.gtag("consent", "default", consentState("declined"));
  if (!privacySignal && effectiveChoice === null) {
    var usDefault = consentState("all");
    usDefault.region = ["US"];
    window.gtag("consent", "default", usDefault);
  }
  if (effectiveChoice !== null) {
    window.gtag("consent", "update", consentState(effectiveChoice));
  }
  window.gtag("set", "ads_data_redaction", true);

  // Keep regional consent defaults; do not send native Ads events after
  // an explicit analytics-only choice, decline, or GPC.
  function mayMeasureAds() {
    return adsEnabled && !privacySignal &&
      (effectiveChoice === null || effectiveChoice === "all");
  }

  function configureAds() {
    if (adsConfigured || !mayMeasureAds()) return;
    adsConfigured = true;
    window.gtag("config", adsId);
  }

  function startAnalytics() {
    if (analyticsStarted) {
      // An analytics-only visitor may subsequently accept advertising.
      configureAds();
      return;
    }
    analyticsStarted = true;
    window.gtag("js", new Date());
    window.gtag("config", measurementId, {
      send_page_view: true,
      allow_google_signals: false
    });
    configureAds();

    var tag = document.createElement("script");
    tag.async = true;
    tag.src = "https://www.googletagmanager.com/gtag/js?id=" + encodeURIComponent(measurementId);
    document.head.appendChild(tag);
  }

  function clearAnalyticsCookies() {
    // Best-effort cleanup after consent withdrawal, including domain cookies.
    var names = document.cookie.split(";").map(function (part) {
      return part.trim().split("=")[0];
    }).filter(function (name) {
      return name === "_ga" || name.indexOf("_ga_") === 0 ||
        name.indexOf("_gcl_") === 0 || name === "_gac" || name.indexOf("_gac_") === 0;
    });
    var domains = ["", "; domain=" + window.location.hostname];
    if (window.location.hostname === "www.thinkeat.org" ||
        window.location.hostname === "thinkeat.org") {
      domains.push("; domain=.thinkeat.org");
    }
    names.forEach(function (name) {
      domains.forEach(function (domain) {
        document.cookie = name + "=; expires=Thu, 01 Jan 1970 00:00:00 GMT; path=/" +
          domain + "; SameSite=Lax";
      });
    });
  }

  function hidePanel() {
    if (preferencesPanel) {
      preferencesPanel.remove();
      preferencesPanel = null;
    }
  }

  function setChoice(choice) {
    if (privacySignal && choice === "all") choice = "analytics";
    var state = consentState(choice);
    rememberChoice(choice);
    effectiveChoice = choice;
    hidePanel();
    window.gtag("consent", "update", state);
    if (choice !== "all") {
      clearAnalyticsCookies();
      if (analyticsStarted) {
        analyticsStarted = false;
        window.location.reload();
        return;
      }
    }
    if (choice !== "declined") startAnalytics();
  }

  function showPanel() {
    hidePanel();
    var panel = document.createElement("section");
    panel.className = "te-consent";
    panel.setAttribute("role", "region");
    panel.setAttribute("aria-label", "Website privacy preferences");
    panel.innerHTML =
      '<div class="te-consent__content">' +
        '<strong>Website analytics and advertising</strong>' +
        '<p>We use Google Analytics and Google Ads to measure website use and advertising performance, and to support personalized advertising. ' +
        'These technologies may be enabled by default for US visitors; elsewhere they require your choice. ' +
        'You can opt out or change your preferences anytime. ' +
        (privacySignal ? 'Your browser privacy signal disables advertising cookies and advertising data use. ' : '') +
        '<a href="privacy.html">Privacy policy</a>.</p>' +
      '</div>' +
      '<div class="te-consent__actions">' +
        '<button type="button" class="te-consent__decline">Decline all</button>' +
        '<button type="button" class="te-consent__decline te-consent__analytics">Analytics only</button>' +
        (privacySignal ? '' : '<button type="button" class="te-consent__allow">Accept all</button>') +
      '</div>';
    panel.querySelector(".te-consent__decline").addEventListener("click", function () {
      setChoice("declined");
    });
    panel.querySelector(".te-consent__analytics").addEventListener("click", function () {
      setChoice("analytics");
    });
    var allow = panel.querySelector(".te-consent__allow");
    if (allow) allow.addEventListener("click", function () {
      setChoice("all");
    });
    document.body.appendChild(panel);
    preferencesPanel = panel;
  }

  function addPreferencesControl() {
    var footer = document.querySelector("footer");
    if (!footer || footer.querySelector(".te-consent-preferences")) return;
    var button = document.createElement("button");
    button.type = "button";
    button.className = "te-consent-preferences";
    button.textContent = "Privacy preferences";
    button.addEventListener("click", showPanel);
    footer.appendChild(button);
  }

  function initialize() {
    var style = document.createElement("link");
    style.rel = "stylesheet";
    style.href = "assets/analytics-consent.css";
    document.head.appendChild(style);
    addPreferencesControl();

    if (effectiveChoice === "declined") {
      clearAnalyticsCookies();
      return;
    }
    // Google applies the regional defaults; explicit decline still blocks the tag.
    // Outside the US, an undecided visitor can send limited cookieless signals.
    if (!privacySignal || effectiveChoice !== null) startAnalytics();
    if (effectiveChoice === null || effectiveChoice === "legacy-analytics") showPanel();
  }

  // Store link clicks measure outbound interest, not confirmed app installations.
  document.addEventListener("click", function (event) {
    if (!analyticsStarted) return;
    var anchor = event.target && event.target.closest
      ? event.target.closest("a[href]")
      : null;
    if (!anchor) {
      var copy = event.target && event.target.closest
        ? event.target.closest("#zelle-copy")
        : null;
      if (copy) window.gtag("event", "donation_zelle_copy_click", { send_to: measurementId, transport_type: "beacon" });
      return;
    }

    var destination;
    try {
      destination = new URL(anchor.href, window.location.href);
    } catch (error) {
      return;
    }
    // Donation engagement only: never transmit donor or payment details.
    if (destination.origin === window.location.origin && /\/donate\.html$/.test(destination.pathname)) {
      window.gtag("event", "donate_link_click", { send_to: measurementId, transport_type: "beacon" });
      return;
    }
    if (anchor.id === "venmo-link") {
      window.gtag("event", "donation_venmo_click", { send_to: measurementId, transport_type: "beacon" });
      return;
    }
    var eventName = null;
    if (destination.hostname === "apps.apple.com" &&
        destination.pathname === "/us/app/thinkeat/id6796200052") {
      eventName = "ios_app_store_click";
    } else if (destination.hostname === "play.google.com" &&
        destination.pathname === "/store/apps/details" &&
        destination.searchParams.get("id") === "com.thinkeat.ai") {
      eventName = "android_play_store_click";
    }
    if (!eventName) return;

    window.gtag("event", eventName, {
      send_to: measurementId,
      link_url: destination.href,
      transport_type: "beacon"
    });

    // Existing store links open in a new tab. Do not intercept navigation.
    // This is a click, not an installation or a camera-based QR scan.
    if (adsConfigured && mayMeasureAds()) {
      var label = eventName === "ios_app_store_click" ? adsLabels.ios : adsLabels.android;
      window.gtag("event", "conversion", { send_to: adsId + "/" + label });
    }
  }, true);

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", initialize);
  } else {
    initialize();
  }
}());
