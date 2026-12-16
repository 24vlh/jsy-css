// Compare the same widths so container queries have the same inputs.
export async function presentation(page, width, root = page.locator("#sample")) {
  if (width) {
    // Let responsive controls update at the measured width before comparing.
    await root.evaluate(
      (el, size) =>
        new Promise((resolve) => {
          el.style.inlineSize = size;
          if (!el.querySelector(".jsy-carousel") || !matchMedia("(scripting: enabled)").matches)
            return resolve();
          const observer = new ResizeObserver(() => {
            observer.disconnect();
            resolve();
          });
          observer.observe(el);
        }),
      width,
    );
  }
  // Sample settled colours without waiting on the continuous progress indicator.
  await root.evaluate((el) =>
    Promise.allSettled(
      el
        .getAnimations({ subtree: true })
        .filter((animation) => animation instanceof CSSTransition)
        .map((animation) => animation.finished),
    ),
  );
  return root.evaluate((root) => {
    const elements = [root, ...root.querySelectorAll("*")];
    const properties = [
      "display",
      "fontFamily",
      "fontSize",
      "fontWeight",
      "lineHeight",
      "color",
      "backgroundColor",
      "gap",
      "padding",
      "borderRadius",
      "minBlockSize",
      "textDecorationLine",
    ];
    return elements.map((el) => {
      const css = getComputedStyle(el);
      return [el.localName, ...properties.map((key) => css[key])];
    });
  });
}
