const DOMAIN = "learn.reboot01.com";
export const SIGNIN_URL = `https://${DOMAIN}/api/auth/signin`;
export const TOKEN_KEY = "outlaw_jwt";

export function getToken() {
  return localStorage.getItem(TOKEN_KEY);
}
export function setToken(token) {
  localStorage.setItem(TOKEN_KEY, token);
}
export function clearToken() {
  localStorage.removeItem(TOKEN_KEY);
}

export function parseJwt(token) {
  try {
    const payload = token.split(".")[1] ?? "";
    const base64 = payload.replace(/-/g, "+").replace(/_/g, "/");
    const json = decodeURIComponent(
      atob(base64)
        .split("")
        .map((c) => "%" + ("00" + c.charCodeAt(0).toString(16)).slice(-2))
        .join(""),
    );
    return JSON.parse(json);
  } catch {
    return null;
  }
}

export function getUserId() {
  const token = getToken();
  if (!token) return null;
  const payload = parseJwt(token);
  const hasuraClaims = payload?.["https://hasura.io/jwt/claims"];
  const raw = payload?.sub ?? hasuraClaims?.["x-hasura-user-id"];
  const id = Number(raw);
  return Number.isFinite(id) ? id : null;
}

export async function signIn(identifier, password) {
  const credentials = btoa(`${identifier}:${password}`);

  let res;
  try {
    res = await fetch(SIGNIN_URL, {
      method: "POST",
      headers: { Authorization: `Basic ${credentials}` },
    });
  } catch {
    throw new Error("Can't reach the telegraph office. Check your connection.");
  }

  const text = await res.text();

  if (!res.ok) {
    let message = "Wrong name or password, partner.";
    try {
      const parsed = JSON.parse(text);
      if (typeof parsed?.error === "string") message = parsed.error;
    } catch {
      // keep default
    }
    throw new Error(message);
  }

  const token = text.trim().replace(/^"|"$/g, "");
  if (!token || token.split(".").length !== 3) {
    throw new Error("The sheriff handed back a bad badge (invalid token).");
  }

  setToken(token);
  return token;
}
