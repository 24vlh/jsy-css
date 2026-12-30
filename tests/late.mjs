/**
 * Runs in the page before anything else. A menu tells the page in a task of its own that it has opened, a dialog
 * that it has closed, and a movement begins with the next drawing. A busy computer hides a check that asks before
 * that, and a quick one shows it only now and then. Here all of them come late, so such a check fails every time.
 */
export function lateAnswers(late) {
  // The task of a menu takes milliseconds and not as long as a file, so it gets a tenth. A check can stop the
  // clock of the page, and the browser goes on all the same.
  const [wait, later] = [setTimeout.bind(window), late / 10];
  const sent = new WeakSet();
  const holdBack = (event) => {
    if (sent.has(event)) return;
    event.stopImmediatePropagation();
    const { target, type, newState } = event;
    wait(() => {
      const open = target.popover ? target.matches(":popover-open") : target.open;
      // The browser drops the word about a state that has passed.
      if (type === "toggle" && (newState === "open") !== Boolean(open)) return;
      const again = new event.constructor(type, event);
      sent.add(again);
      target.dispatchEvent(again);
    }, later);
  };
  for (const type of ["toggle", "close"]) addEventListener(type, holdBack, true);
  const held = new WeakSet();
  const hold = ({ target }) => {
    for (const move of target.getAnimations({ subtree: true })) {
      if (!(move instanceof CSSTransition) || held.has(move)) continue;
      held.add(move);
      if (move.effect.getTiming().duration > 0) move.effect.updateTiming({ delay: late });
    }
  };
  document.addEventListener("transitionrun", hold, true);
}

/**
 * Keeps the page busy for a moment after each change of the focus. WebKit gives a control the focus first and
 * scrolls to it in a later task, so a check that measures at once then meets the old place every time. The other
 * browsers scroll before. Some checks stop the clock of the page, so this keeps the one from before.
 */
export function lateScroll() {
  const now = performance.now.bind(performance);
  const next = setTimeout.bind(globalThis);
  const block = () => {
    const end = now() + 25;
    while (now() < end);
  };
  addEventListener("focusin", () => {
    for (let count = 0; count < 6; count++) next(block);
  });
}
