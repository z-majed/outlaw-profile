export function logXpDiagnostics(data) {
  try {
    const rows = data.allXpDiagnostics ?? [];
    const grandTotalKB = Math.round(rows.reduce((sum, r) => sum + r.amount, 0) / 1000);
    const countedKB = Math.round(data.transaction.reduce((sum, t) => sum + t.amount, 0) / 1000);
    console.log(`[XP] Counted toward Total XP: ${countedKB} kB (of ${grandTotalKB} kB across all xp transactions — the rest is excluded piscine sub-tasks / drill exercises / raid challenges).`);
  } catch (err) {
    console.warn("XP diagnostics failed to run:", err);
  }
}

export function deriveStats(data) {
  const user = data.user[0];

  const recordType = (entry) => {
    const type = entry.object?.type;
    if (type) return type;
    return /piscine/i.test(entry.path ?? "") ? "piscine" : "project";
  };

  const projectProgress = data.progress.filter((p) => recordType(p) === "project");
  const piscineProgress = data.progress.filter((p) => recordType(p) === "piscine");

  let running = 0;
  const points = data.transaction.map((t) => {
    running += t.amount;
    return { date: new Date(t.createdAt), total: running, amount: t.amount, label: t.object?.name ?? t.path.split("/").pop() ?? "xp" };
  });

  const byProject = new Map();
  for (const t of data.transaction) {
    if (recordType(t) !== "project") continue;
    const name = t.object?.name ?? t.path.split("/").pop() ?? "unknown";
    byProject.set(name, (byProject.get(name) ?? 0) + t.amount);
  }
  const bars = [...byProject.entries()].map(([name, amount]) => ({ name, amount })).sort((a, b) => b.amount - a.amount).slice(0, 10);

  const pass = projectProgress.filter((p) => (p.grade ?? 0) >= 1).length;
  const fail = projectProgress.filter((p) => p.grade !== null && p.grade < 1).length;

  const piscinePass = piscineProgress.filter((p) => (p.grade ?? 0) >= 1).length;
  const piscineFail = piscineProgress.filter((p) => p.grade !== null && p.grade < 1).length;

  const skillsAcc = [];
  for (const s of data.skills) {
    const name = s.type.replace("skill_", "");
    const found = skillsAcc.find((a) => a.name === name);
    if (found) found.amount = Math.max(found.amount, s.amount);
    else skillsAcc.push({ name, amount: s.amount });
  }
  const skills = skillsAcc.sort((a, b) => b.amount - a.amount).slice(0, 8);

  return { user, points, bars, pass, fail, piscinePass, piscineFail, totalXp: running, skills };
}

export function deriveAttempts(rows) {
  const byExercise = new Map();
  for (const r of rows) {
    const name = r.object?.name ?? r.path.split("/").pop() ?? "unknown";
    const lang = /piscine-go/i.test(r.path ?? "") ? "go" : /piscine-js/i.test(r.path ?? "") ? "js" : "other";
    const key = `${lang}:${name}`;
    const existing = byExercise.get(key);
    if (existing) existing.count += 1;
    else byExercise.set(key, { name, lang, count: 1 });
  }
  return [...byExercise.values()].sort((a, b) => b.count - a.count).slice(0, 15);
}
