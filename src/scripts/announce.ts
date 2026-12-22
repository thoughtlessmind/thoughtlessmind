// Copy feedback for screen readers: the message goes into a `role="status"` span beside the button (a live region
// inside a button is not reliably read out) and is cleared after `ms`, so browse mode finds no stale "Copied".
// VoiceOver skips a message equal to the last one, so a repeat gets a no-break space it does not read.
const timers = new WeakMap<Element, number>();
let last = '';
export function announce(status: Element, message: string, ms = 2000) {
  if (message === last) message += ' ';
  last = message;
  clearTimeout(timers.get(status));
  status.textContent = message;
  timers.set(status, window.setTimeout(() => (status.textContent = ''), ms));
}
