export function fmtXp(n) {
  if (n >= 1_000_000) return `${(n / 1_000_000).toFixed(2)} MB`;
  if (n >= 1_000) return `${Math.round(n / 1_000).toLocaleString()} kB`;
  return `${n} B`;
}

export function el(tag, attrs = {}, children = []) {
  const node = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs)) {
    if (v === undefined || v === null) continue;
    if (k === "class") node.className = v;
    else if (k === "style" && typeof v === "object") Object.assign(node.style, v);
    else if (k.startsWith("on") && typeof v === "function") node.addEventListener(k.slice(2), v);
    else node.setAttribute(k, v);
  }
  for (const child of [].concat(children)) {
    if (child == null) continue;
    node.appendChild(typeof child === "string" ? document.createTextNode(child) : child);
  }
  return node;
}

const SVG_NS = "http://www.w3.org/2000/svg";
export function svgEl(tag, attrs = {}) {
  const node = document.createElementNS(SVG_NS, tag);
  for (const [k, v] of Object.entries(attrs)) {
    if (v === undefined || v === null) continue;
    node.setAttribute(k, v);
  }
  return node;
}

export function poster(children, opts = {}) {
  return el("div", { class: `poster ${opts.className ?? ""}` }, [el("span", { class: "poster-frame" }), el("div", { class: "poster-content" }, children)]);
}

export function posterHeading(title, sub) {
  const kids = [el("h1", {}, title)];
  if (sub) kids.push(el("p", { class: "sub" }, `★ ${sub} ★`));
  kids.push(el("div", { class: "ink-rule" }));
  return el("div", { class: "poster-heading" }, kids);
}

export function section(title, children) {
  return el("section", { class: "section" }, [el("h2", {}, title), el("div", { class: "ink-rule" }), ...[].concat(children)]);
}

export function stat(label, value) {
  return el("div", { class: "stat" }, [el("p", { class: "value" }, value), el("p", { class: "label" }, label)]);
}

export { SVG_NS };
