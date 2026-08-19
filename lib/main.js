import { signIn, getUserId, clearToken, getToken } from "./auth.js";
import { gql, PROFILE_QUERY, PISCINE_ATTEMPTS_QUERY } from "./api.js";
import { el, poster, posterHeading, section, stat, svgEl, fmtXp } from "./dom.js";
import { xpOverTimeChart, xpByProjectChart, attemptsByExerciseChart, ratioDonut } from "./charts.js";
import { logXpDiagnostics, deriveStats, deriveAttempts } from "./derive.js";
import { mountMusicToggle, playSadTrombone } from "./music.js";

function renderErrorPoster(root, message) {
  root.innerHTML = "";
  playSadTrombone();

  const heading = posterHeading("MISSING", "Trail Gone Cold");
  heading.querySelector("h1")?.classList.add("ink-danger");

  const messageEl = el("p", { class: "form-error" }, message);

  const tryAgainBtn = el("button", { class: "btn-primary", onclick: () => renderApp() }, "TRY AGAIN");
  const logoutBtn = el("button", { class: "btn-ghost", onclick: () => { clearToken(); renderApp(); } }, "Log out");
  const actions = el("div", { class: "error-actions" }, [tryAgainBtn, logoutBtn]);

  const posterNode = poster([heading, messageEl, actions], { className: "poster--error" });
  const main = el("main", { class: "page page-center" }, [el("div", { class: "page-inner page-inner--narrow" }, [posterNode])]);

  root.appendChild(main);
}

function renderLogin(root) {
  root.innerHTML = "";

  let identifier = "";
  let password = "";

  const errorEl = el("p", { class: "form-error", role: "alert" });
  errorEl.style.display = "none";

  const identifierInput = el("input", { id: "identifier", autocomplete: "username", required: "", placeholder: "enter your handle", oninput: (e) => (identifier = e.target.value) });
  const passwordInput = el("input", { id: "password", type: "password", autocomplete: "current-password", required: "", placeholder: "••••••••", oninput: (e) => (password = e.target.value) });
  const submitBtn = el("button", { type: "submit", class: "btn-primary" }, "LOG IN");

  const form = el("form", { onsubmit: async (e) => { e.preventDefault(); errorEl.style.display = "none"; submitBtn.disabled = true; submitBtn.textContent = "SADDLING UP…"; try { await signIn(identifier.trim(), password); renderApp(); } catch (err) { errorEl.textContent = err instanceof Error ? err.message : "Something went wrong."; errorEl.style.display = ""; } finally { submitBtn.disabled = false; submitBtn.textContent = "LOG IN"; } } }, [el("div", { class: "field" }, [el("label", { for: "identifier" }, "Email or wanted name"), identifierInput]), el("div", { class: "field" }, [el("label", { for: "password" }, "Password"), passwordInput]), errorEl, submitBtn, el("p", { class: "form-footer" }, "Reward paid in XP · Reboot01 GraphQL")]);

  const posterNode = poster([posterHeading("Welcome, outlaw! "), form]);
  const main = el("main", { class: "page page-center" }, [el("div", { class: "page-inner page-inner--narrow" }, [posterNode])]);

  root.appendChild(main);
}

async function renderProfile(root) {
  root.innerHTML = "";
  const userId = getUserId();

  const logoutBtn = el("button", { class: "btn-ghost", onclick: () => { clearToken(); renderApp(); } }, "Log out");
  const topBar = el("div", { class: "top-bar" }, [logoutBtn]);
  const heading = posterHeading("WANTED", "Dead or Alive");
  const statusText = el("p", { class: "status-text" }, "Riding out to fetch your records…");
  const contentHolder = el("div");

  const posterNode = poster([topBar, heading, statusText, contentHolder]);
  const main = el("main", { class: "page" }, [el("div", { class: "page-inner" }, [posterNode])]);
  root.appendChild(main);

  if (!userId) {
    renderErrorPoster(root, "Could not identify you from the token. Please log in again.");
    return;
  }

  try {
    const data = await gql(PROFILE_QUERY, { userId });
    statusText.remove();
    logXpDiagnostics(data);

    const derived = deriveStats(data);
    if (!derived.user) {
      renderErrorPoster(root, "No profile found for this badge.");
      return;
    }

    const firstName = String(derived.user.attrs?.firstName ?? "");
    const lastName = String(derived.user.attrs?.lastName ?? "");

    const identity = el("div", { class: "identity" }, [el("p", { class: "name" }, `${firstName} ${lastName}`.trim() || derived.user.login), el("p", { class: "alias" }, `alias "${derived.user.login}" · wanted id #${derived.user.id}`)]);

    const statGrid = el("div", { class: "stat-grid" }, [stat("Total XP", fmtXp(derived.totalXp)), stat("Audit ratio", derived.user.auditRatio ? derived.user.auditRatio.toFixed(1) : "—"), stat("Projects passed", String(derived.pass))]);

    const xpSection = section("XP on the Trail", [xpOverTimeChart(derived.points), el("p", { class: "caption" }, "Cumulative XP over time — hover a point for the bounty details.")]);

    const barsSection = section("Top Bounties", [xpByProjectChart(derived.bars), el("p", { class: "caption" }, "XP earned per project (top 10).")]);

    const passFailCol = el("div", { class: "col" }, [el("h2", {}, "Projects"), el("div", { class: "ink-rule" }), ratioDonut([{ label: "Passed", value: derived.pass, color: "var(--sage)" }, { label: "Failed", value: derived.fail, color: "var(--rust)" }], "Projects passed versus failed")]);

    const piscinePassFailCol = el("div", { class: "col" }, [el("h2", {}, "Piscine"), el("div", { class: "ink-rule" }), ratioDonut([{ label: "Passed", value: derived.piscinePass, color: "var(--sage)" }, { label: "Failed", value: derived.piscineFail, color: "var(--rust)" }], "Piscine exercises passed versus failed")]);

    const auditsCol = el("div", { class: "col" }, [el("h2", {}, "Audits"), el("div", { class: "ink-rule" }), ratioDonut([{ label: "Done", value: derived.user.totalUp ?? 0, color: "var(--gold)" }, { label: "Received", value: derived.user.totalDown ?? 0, color: "var(--primary)" }], "Audits done versus received")]);

    const attemptsHolder = el("p", { class: "caption" }, "Riding out to the piscine corral…");
    const attemptsSection = section("Piscine Attempts ", [attemptsHolder, el("ul", { class: "lang-legend" }, ), el("p", { class: "caption" }, "Submissions per piscine exercise (top 15) — how many tries it took.")]);

    contentHolder.append(identity, statGrid, xpSection, barsSection, el("div", { class: "ratio-row" }, [passFailCol, piscinePassFailCol, auditsCol]), attemptsSection);

    gql(PISCINE_ATTEMPTS_QUERY, { userId })
      .then((attemptsData) => {
        const attempts = deriveAttempts(attemptsData.result ?? []);
        attemptsHolder.replaceWith(attemptsByExerciseChart(attempts));
      })
      .catch((err) => {
        attemptsHolder.textContent = "Couldn't load attempts data (" + (err instanceof Error ? err.message : "unknown error") + "). The rest of your profile is unaffected.";
        attemptsHolder.classList.add("error");
      });

    if (derived.skills.length > 0) {
      const list = el("ul", { class: "skills-list" }, derived.skills.map((s) => el("li", {}, [el("div", { class: "skill-row" }, [el("span", { class: "skill-name" }, s.name), el("span", { class: "amount" }, `${s.amount}%`)]), el("div", { class: "skill-track" }, [el("div", { class: "skill-fill", style: { width: `${Math.min(100, s.amount)}%` } })])])));
      contentHolder.appendChild(section("Six-Shooter Skills", [list]));
    }
  } catch (err) {
    renderErrorPoster(root, err instanceof Error ? err.message : "Could not load your data.");
  }
}

function renderApp() {
  const root = document.getElementById("app");
  if (getToken()) {
    renderProfile(root);
  } else {
    renderLogin(root);
  }
}

renderApp();
mountMusicToggle();
