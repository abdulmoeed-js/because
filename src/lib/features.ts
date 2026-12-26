/**
 * Feature switches (Dec 21 feature audit). Each one hides a feature without deleting its code
 * or anyone's stored data, so a feature can come back by flipping it to true.
 * See the audit: https://claude.ai/artifact/1tEdsYs8BsJmQgdVA3dh9L
 */
export const features = {
  /** Up to 3 roles, a role on every win, and a role filter. Off: one role, changeable any time. */
  multipleRoles: false,
  /** Screenshot proof (stays on one device, highest risk of leaking employer data). */
  screenshotProof: false,
  /** "Count" proof kind. Counters and a number in the result sentence do this job. */
  countProof: false,
  /** Proof type chooser in the proof editor. Off: the app sets the type, shown as a label. */
  proofTypePicker: false,
  /** Single-key shortcuts (T, R, V, Y, N, /). */
  keyboardShortcuts: false,
  /** Dock icons that grow as the pointer passes. */
  dockMagnify: false,
  /** Old drag-and-drop columns by proof type. Replaced by the Proof view in Record (v2 Proof board). */
  boardView: false,
  /** Separate Inbox page at /inbox (link it from Record if it comes back). Off: weak wins are fixed in the weekly review and from the row tag. */
  inbox: false,
  /** "No evidence yet" flag on wins with a result but no proof. */
  evidenceNudge: false,
  /** "Continue with Google" on the sign-in page. Off at launch: email code only (Dec 21). Turn on after the Google login is set up in Supabase. */
  googleSignIn: false,
} as const;
