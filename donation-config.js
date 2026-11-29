/* Public payment information only. Never include bank credentials, account numbers,
 * API secrets or donor data. Activate only after authorized verification and testing.
 * QR images must be official provider exports stored locally under assets/.
 */
window.THINKEAT_DONATIONS = {
  launchApproved: false,
  zelle: { enabled: false, recipient: "", recipientName: "", qrImage: "" },
  venmo: { enabled: false, handle: "", profileUrl: "", qrImage: "" }
};
