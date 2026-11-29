/* Donation destinations are independently enabled and fail closed. */
(function () {
  "use strict";
  var config = window.THINKEAT_DONATIONS || {};
  if (config.launchApproved !== true) return;
  function text(value) { return typeof value === "string" ? value.trim() : ""; }
  function byId(id) { return document.getElementById(id); }
  function qr(id, value) {
    var path = text(value);
    if (!/^assets\/[a-zA-Z0-9_-]+\.(png|jpe?g|webp)$/i.test(path)) return;
    var img = byId(id);
    img.addEventListener("load", function () { img.hidden = false; });
    img.addEventListener("error", function () { img.hidden = true; });
    img.src = path;
  }
  var z = config.zelle || {};
  var recipient = text(z.recipient);
  var name = text(z.recipientName);
  if (z.enabled === true && name && (/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(recipient) || /^\+?1?[\d ()-]{10,16}$/.test(recipient))) {
    byId("zelle-recipient").textContent = recipient;
    byId("zelle-name").textContent = name;
    qr("zelle-qr", z.qrImage);
    byId("zelle-active").hidden = false;
    byId("zelle-pending").hidden = true;
    if (navigator.clipboard && navigator.clipboard.writeText) {
      var copy = byId("zelle-copy");
      copy.hidden = false;
      copy.addEventListener("click", function () {
        navigator.clipboard.writeText(recipient).then(function () {
          byId("zelle-copy-status").textContent = "Recipient copied.";
        }, function () {
          byId("zelle-copy-status").textContent = "Copy unavailable. Select and copy the recipient shown above.";
        });
      });
    }
  }
  var v = config.venmo || {};
  var handle = text(v.handle);
  var url;
  try { url = new URL(text(v.profileUrl)); } catch (e) { url = null; }
  if (v.enabled === true && /^@[a-zA-Z0-9_-]+$/.test(handle) && url &&
      url.protocol === "https:" && (url.hostname === "venmo.com" || url.hostname === "www.venmo.com") &&
      !url.username && !url.password && !url.port && url.pathname !== "/") {
    byId("venmo-handle").textContent = handle;
    byId("venmo-link").href = url.href;
    qr("venmo-qr", v.qrImage);
    byId("venmo-active").hidden = false;
    byId("venmo-pending").hidden = true;
  }
  if (!byId("zelle-active").hidden || !byId("venmo-active").hidden) {
    var preview = byId("donation-preview");
    if (preview) preview.hidden = true;
  }
}());
