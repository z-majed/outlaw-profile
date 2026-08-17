import { svgEl, el, fmtXp } from "./dom.js";

export function xpOverTimeChart(points) {
  if (points.length < 2) return el("p", { class: "caption" }, "Not enough tracks to follow yet.");

  const W = 720;
  const H = 300;
  const PAD = { top: 20, right: 20, bottom: 34, left: 56 };

  const t0 = points[0].date.getTime();
  const t1 = points[points.length - 1].date.getTime();
  const max = points[points.length - 1].total;

  const x = (t) => PAD.left + ((t - t0) / Math.max(1, t1 - t0)) * (W - PAD.left - PAD.right);
  const y = (v) => H - PAD.bottom - (v / Math.max(1, max)) * (H - PAD.top - PAD.bottom);

  const coords = points.map((p) => ({ ...p, cx: x(p.date.getTime()), cy: y(p.total) }));
  const line = coords.map((c, i) => `${i === 0 ? "M" : "L"}${c.cx.toFixed(1)},${c.cy.toFixed(1)}`).join(" ");
  const last = coords[coords.length - 1];
  const first = coords[0];
  const area = `${line} L${last.cx.toFixed(1)},${H - PAD.bottom} L${first.cx.toFixed(1)},${H - PAD.bottom} Z`;
  const ticks = [0, 0.25, 0.5, 0.75, 1].map((f) => ({ v: max * f, y: y(max * f) }));

  const svg = svgEl("svg", {
    viewBox: `0 0 ${W} ${H}`,
    role: "img",
    "aria-label": "Cumulative XP earned over time",
    style: "width:100%",
  });

  const defs = svgEl("defs");
  const grad = svgEl("linearGradient", { id: "xpFill", x1: "0", y1: "0", x2: "0", y2: "1" });
  grad.appendChild(svgEl("stop", { offset: "0%", "stop-color": "var(--rust)", "stop-opacity": "0.45" }));
  grad.appendChild(svgEl("stop", { offset: "100%", "stop-color": "var(--rust)", "stop-opacity": "0.02" }));
  defs.appendChild(grad);
  svg.appendChild(defs);

  for (const t of ticks) {
    const g = svgEl("g");
    g.appendChild(svgEl("line", { x1: PAD.left, x2: W - PAD.right, y1: t.y, y2: t.y, stroke: "var(--ink)", "stroke-opacity": "0.15", "stroke-dasharray": "4 6" }));
    const text = svgEl("text", { x: PAD.left - 8, y: t.y + 4, "text-anchor": "end", "font-size": "11", fill: "var(--muted-foreground)" });
    text.textContent = fmtXp(t.v);
    g.appendChild(text);
    svg.appendChild(g);
  }

  svg.appendChild(svgEl("path", { d: area, fill: "url(#xpFill)" }));

  svg.appendChild(svgEl("path", { d: line, fill: "none", stroke: "var(--rust)", "stroke-width": "2.5", "stroke-linejoin": "round", "stroke-linecap": "round", "stroke-dasharray": "1200", style: "animation: draw-in 1.6s ease-out both" }));

  svg.appendChild(svgEl("line", { x1: PAD.left, x2: W - PAD.right, y1: H - PAD.bottom, y2: H - PAD.bottom, stroke: "var(--ink)", "stroke-opacity": "0.5" }));

  const startLabel = svgEl("text", { x: PAD.left, y: H - 10, "font-size": "11", fill: "var(--muted-foreground)" });
  startLabel.textContent = new Date(t0).toLocaleDateString();
  svg.appendChild(startLabel);

  const endLabel = svgEl("text", { x: W - PAD.right, y: H - 10, "font-size": "11", "text-anchor": "end", fill: "var(--muted-foreground)" });
  endLabel.textContent = new Date(t1).toLocaleDateString();
  svg.appendChild(endLabel);

  const tooltipGroup = svgEl("g", { "pointer-events": "none" });
  tooltipGroup.style.display = "none";
  const tooltipLine = svgEl("line", { stroke: "var(--ink)", "stroke-opacity": "0.35" });
  const tooltipRect = svgEl("rect", { width: "180", height: "46", rx: "3", fill: "var(--ink)" });
  const tooltipLabel = svgEl("text", { "font-size": "12", fill: "var(--primary-foreground)" });
  const tooltipAmount = svgEl("text", { "font-size": "11", fill: "var(--gold)" });
  tooltipGroup.append(tooltipLine, tooltipRect, tooltipLabel, tooltipAmount);

  coords.forEach((c) => {
    const circle = svgEl("circle", { cx: c.cx, cy: c.cy, r: "9", fill: "transparent" });
    circle.addEventListener("mouseenter", () => {
      circle.setAttribute("r", "5");
      circle.setAttribute("fill", "var(--ink)");
      tooltipGroup.style.display = "";
      tooltipLine.setAttribute("x1", c.cx);
      tooltipLine.setAttribute("x2", c.cx);
      tooltipLine.setAttribute("y1", PAD.top);
      tooltipLine.setAttribute("y2", H - PAD.bottom);
      const rx = Math.min(Math.max(c.cx - 90, 4), W - 184);
      const ry = Math.max(c.cy - 56, 4);
      tooltipRect.setAttribute("x", rx);
      tooltipRect.setAttribute("y", ry);
      tooltipLabel.setAttribute("x", rx + 10);
      tooltipLabel.setAttribute("y", ry + 19);
      tooltipLabel.textContent = c.label.slice(0, 26);
      tooltipAmount.setAttribute("x", rx + 10);
      tooltipAmount.setAttribute("y", ry + 36);
      tooltipAmount.textContent = `+${fmtXp(c.amount)} · total ${fmtXp(c.total)}`;
    });
    circle.addEventListener("mouseleave", () => {
      circle.setAttribute("r", "9");
      circle.setAttribute("fill", "transparent");
      tooltipGroup.style.display = "none";
    });
    svg.appendChild(circle);
  });

  svg.appendChild(tooltipGroup);
  return svg;
}

export function xpByProjectChart(bars) {
  if (!bars.length) return el("p", { class: "caption" }, "No bounties collected yet.");

  const W = 720;
  const BAR_H = 26;
  const GAP = 10;
  const LABEL_W = 190;
  const max = Math.max(...bars.map((b) => b.amount));
  const H = bars.length * (BAR_H + GAP) + 10;

  const svg = svgEl("svg", { viewBox: `0 0 ${W} ${H}`, role: "img", "aria-label": "XP earned per project", style: "width:100%" });

  bars.forEach((b, i) => {
    const y = i * (BAR_H + GAP);
    const barWidth = Math.max(2, (b.amount / max) * (W - LABEL_W - 90));
    const g = svgEl("g");

    const label = svgEl("text", { x: 0, y: y + BAR_H * 0.7, "font-size": "13", fill: "var(--ink)" });
    label.textContent = b.name.length > 24 ? `${b.name.slice(0, 23)}…` : b.name;
    g.appendChild(label);

    g.appendChild(svgEl("rect", { x: LABEL_W, y, width: W - LABEL_W - 90, height: BAR_H, fill: "var(--ink)", opacity: "0.07", rx: "2" }));

    const bar = svgEl("rect", { x: LABEL_W, y, width: barWidth, height: BAR_H, rx: "2", fill: "var(--rust)", style: `transform-origin:${LABEL_W}px 0px; animation: rise 0.5s ${i * 0.05}s ease-out both` });
    g.appendChild(bar);

    const amountText = svgEl("text", { x: LABEL_W + barWidth + 8, y: y + BAR_H * 0.7, "font-size": "12", fill: "var(--muted-foreground)" });
    amountText.textContent = fmtXp(b.amount);
    g.appendChild(amountText);

    g.addEventListener("mouseenter", () => bar.setAttribute("fill", "var(--gold)"));
    g.addEventListener("mouseleave", () => bar.setAttribute("fill", "var(--rust)"));

    svg.appendChild(g);
  });

  return svg;
}

export function attemptsByExerciseChart(bars) {
  if (!bars.length) return el("p", { class: "caption" }, "No piscine attempts on record.");

  const W = 720;
  const BAR_H = 24;
  const GAP = 8;
  const LABEL_W = 190;
  const max = Math.max(...bars.map((b) => b.count));
  const H = bars.length * (BAR_H + GAP) + 10;

  const colorFor = (lang) => (lang === "go" ? "var(--sage)" : "var(--rust)");

  const svg = svgEl("svg", { viewBox: `0 0 ${W} ${H}`, role: "img", "aria-label": "Attempts per piscine exercise", style: "width:100%" });

  bars.forEach((b, i) => {
    const y = i * (BAR_H + GAP);
    const barWidth = Math.max(2, (b.count / max) * (W - LABEL_W - 60));
    const g = svgEl("g");

    const label = svgEl("text", { x: 0, y: y + BAR_H * 0.7, "font-size": "13", fill: "var(--ink)" });
    label.textContent = b.name.length > 22 ? `${b.name.slice(0, 21)}…` : b.name;
    g.appendChild(label);

    g.appendChild(svgEl("rect", { x: LABEL_W, y, width: W - LABEL_W - 60, height: BAR_H, fill: "var(--ink)", opacity: "0.07", rx: "2" }));

    const color = colorFor(b.lang);
    const bar = svgEl("rect", { x: LABEL_W, y, width: barWidth, height: BAR_H, rx: "2", fill: color, style: `transform-origin:${LABEL_W}px 0px; animation: rise 0.5s ${i * 0.04}s ease-out both` });
    g.appendChild(bar);

    const countText = svgEl("text", { x: LABEL_W + barWidth + 8, y: y + BAR_H * 0.7, "font-size": "12", fill: "var(--muted-foreground)" });
    countText.textContent = `${b.count}×`;
    g.appendChild(countText);

    svg.appendChild(g);
  });

  return svg;
}

export function ratioDonut(slices, caption) {
  const total = slices.reduce((sum, s) => sum + s.value, 0);
  if (!total) return el("p", { class: "caption" }, "Nothing to weigh up yet.");

  const R = 70;
  const C = 2 * Math.PI * R;

  const svg = svgEl("svg", { viewBox: "0 0 200 200", width: "180", height: "180", role: "img", "aria-label": caption });

  svg.appendChild(svgEl("circle", { cx: "100", cy: "100", r: R, fill: "none", stroke: "var(--ink)", "stroke-opacity": "0.12", "stroke-width": "26" }));

  let offset = 0;
  for (const s of slices) {
    const len = (s.value / total) * C;
    const circle = svgEl("circle", { cx: "100", cy: "100", r: R, fill: "none", stroke: s.color, "stroke-width": "26", "stroke-dasharray": `${len} ${C - len}`, "stroke-dashoffset": -offset, transform: "rotate(-90 100 100)", style: "animation: rise 0.7s ease-out both" });
    const title = svgEl("title");
    title.textContent = `${s.label}: ${Math.round((s.value / total) * 100)}%`;
    circle.appendChild(title);
    svg.appendChild(circle);
    offset += len;
  }

  const pctText = svgEl("text", { x: "100", y: "97", "text-anchor": "middle", "font-size": "26", fill: "var(--ink)", "font-family": "var(--font-display)" });
  pctText.textContent = `${Math.round((slices[0].value / total) * 100)}%`;
  svg.appendChild(pctText);

  const labelText = svgEl("text", { x: "100", y: "118", "text-anchor": "middle", "font-size": "11", fill: "var(--muted-foreground)" });
  labelText.textContent = slices[0].label;
  svg.appendChild(labelText);

  const legend = el("ul", { class: "donut-legend" }, slices.map((s) => el("li", {}, [el("span", { class: "swatch", style: { background: s.color } }), el("span", { class: "name" }, s.label), el("span", { class: "amount" }, s.value.toLocaleString())])));

  return el("div", { class: "donut-wrap" }, [svg, legend]);
}
