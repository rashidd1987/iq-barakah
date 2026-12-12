# Mini App clarity

Production source is ACTIVE/miniapp.html, not the legacy modular preview.
The current step describes available content. The home progress ring uses confirmedCompletedSteps(), matching the lesson progress bar; it does not infer completion from the available step.

The current lesson opens directly from a native button. The daily tracker link precedes statistics. Installation is one dismissible card (device-local preference); Telegram shortcut is shown only for supported SDK versions and is never requested on startup. Weekly and one-time habits use collapsed details. Historical boolean values and keys are retained; raw keys are stored in DOM data attributes rather than shown as student copy. Unknown archival titles remain explicitly unknown.

No API, account record, tracker mutation, curriculum, quiz gate, or lesson completion storage is changed. Verify with miniapp parity/curriculum checks and mobile browser checks for sparse progress (step8/three confirmed), lesson navigation, history true/false, details, dismissal persistence, and compact-width overflow.
