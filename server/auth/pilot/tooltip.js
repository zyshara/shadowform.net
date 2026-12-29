let tooltipId = 0;
export function attachTooltip(target, text, { side = "above", open = false, anchor = target, toggle = false } = {}) {
  const doc = target.ownerDocument,
    win = doc.defaultView;
  const tip = doc.createElement("div"),
    pointer = doc.createElement("span");
  tip.id = "helper-" + ++tooltipId;
  tip.className = "hint";
  tip.role = "tooltip";
  tip.hidden = true;
  const content = doc.createElement("div");
  content.textContent = text;
  tip.append(content);
  pointer.className = "tipPointer";
  tip.append(pointer);
  doc.body.append(tip);
  const prev = target.getAttribute("aria-describedby");
  target.setAttribute("aria-describedby", [prev, tip.id].filter(Boolean).join(" "));
  const ac = new AbortController(),
    on = (el, k, fn) => el.addEventListener(k, fn, { signal: ac.signal, capture: true });
  let timer,
    hover = false,
    focus = false,
    pin = open;
  function place() {
    if (tip.hidden) return;
    const r = anchor.getBoundingClientRect(),
      x = r.left + r.width / 2,
      vw = doc.documentElement.clientWidth,
      vh = win.innerHeight;
    const gap = 14,
      above = r.top - gap - 6,
      below = vh - r.bottom - gap - 6;
    const down =
      side === "below"
        ? below >= tip.scrollHeight + 2 || below >= above
        : above < tip.scrollHeight + 2 && below > above;
    content.style.maxHeight = Math.max(18, (down ? below : above) - 22) + "px";
    content.style.overflow = "auto";
    const w = tip.getBoundingClientRect().width;
    tip.style.left = Math.max(8, Math.min(x - w / 2, vw - w - 8)) + "px";
    tip.style.top = (down ? r.bottom + gap : r.top - gap - tip.getBoundingClientRect().height) + "px";
    tip.classList.toggle("below", down);
    pointer.style.left = x - tip.getBoundingClientRect().left - tip.clientLeft + "px";
  }
  function sync() {
    clearTimeout(timer);
    tip.hidden = !(pin || focus || hover);
    place();
  }
  function close() {
    pin = hover = focus = false;
    sync();
  }
  for (const el of [target, tip]) {
    on(el, "pointerenter", (e) => {
      if (e.target === el && e.pointerType === "mouse") {
        hover = true;
        sync();
      }
    });
    on(el, "pointerleave", (e) => {
      if (e.target === el && e.pointerType === "mouse") {
        hover = false;
        timer = setTimeout(sync, 160);
      }
    });
  }
  on(target, "focus", () => {
    focus = target.matches(":focus-visible");
    sync();
  });
  on(target, "blur", close);
  if (toggle)
    on(target, "click", () => {
      pin = !pin;
      hover = focus = false;
      sync();
    });
  on(doc, "pointerdown", (e) => {
    if (!target.contains(e.target) && !tip.contains(e.target)) close();
  });
  on(doc, "keydown", (e) => {
    if (e.key === "Escape") close();
  });
  on(win, "resize", place);
  on(win, "scroll", place);
  const observer = new ResizeObserver(place);
  observer.observe(anchor);
  observer.observe(tip);
  sync();
  return () => {
    clearTimeout(timer);
    ac.abort();
    observer.disconnect();
    tip.remove();
    if (prev) target.setAttribute("aria-describedby", prev);
    else target.removeAttribute("aria-describedby");
  };
}
