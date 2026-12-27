// The browser takes the focus away as soon as its place is hidden, and then it is too late to ask
// where it was. This remembers the place inside some parts, so that a script can lead the focus on.
// biome-ignore lint/correctness/noUnusedVariables: The guide puts this into each script that uses it.
function focusPlace(...parts) {
  let place = null;
  for (const part of parts) {
    part.addEventListener("focusin", ({ target }) => {
      place = target;
    });
    // Somebody who goes elsewhere leaves a visible place.
    part.addEventListener("focusout", ({ target }) => {
      if (target.checkVisibility()) place = null;
    });
  }
  // True while the place is hidden and the focus has found no other.
  return () =>
    Boolean(place?.isConnected) &&
    !place.checkVisibility() &&
    [place, document.body].includes(document.activeElement);
}
