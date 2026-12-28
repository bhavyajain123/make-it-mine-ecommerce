import { onAuthStateChanged } from "firebase/auth";
import { auth } from "./firebase-config.js";
import { API_BASE_URL, getToken } from "./api.js";

// The shop token lasts one day, but the Firebase session behind it lasts.
// Renew the token here so customers are not stuck with "invalid token".

const RENEW_BEFORE_MS = 6 * 60 * 60 * 1000;

function msLeft(token) {
  try {
    const part = token.split(".")[1].replace(/-/g, "+").replace(/_/g, "/");
    return JSON.parse(atob(part)).exp * 1000 - Date.now();
  } catch {
    return 0;
  }
}

async function rejectedByServer(token) {
  if (sessionStorage.getItem("mim_token_checked") === token) return false;

  const response = await fetch(`${API_BASE_URL}/auth/me`, {
    headers: { Authorization: `Bearer ${token}` },
  });
  if (response.ok) sessionStorage.setItem("mim_token_checked", token);
  return response.status === 401;
}

export async function exchangeToken(firebaseUser, body = {}) {
  const response = await fetch(`${API_BASE_URL}/auth/firebase`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${await firebaseUser.getIdToken(true)}`,
    },
    body: JSON.stringify(body),
  });
  const result = await response.json().catch(() => ({}));

  if (!response.ok || !result.token) {
    const error = new Error(result.message || "Login failed. Please try again.");
    error.status = response.status;
    throw error;
  }

  localStorage.setItem("mim_token", result.token);
  localStorage.setItem("makeitmine_user", JSON.stringify(result.user));
  return result;
}

async function keepSessionFresh(firebaseUser) {
  const token = getToken();
  if (!token) return;

  const left = msLeft(token);
  const dead = left <= 0 || (await rejectedByServer(token));
  if (!dead && left > RENEW_BEFORE_MS) return;

  try {
    if (!firebaseUser) throw Object.assign(new Error("Signed out"), { status: 401 });
    await exchangeToken(firebaseUser);
  } catch (error) {
    // Only drop the token when it is really dead, not when the server is down.
    if (!dead || error.status !== 401) return;
    localStorage.removeItem("mim_token");
  }

  // This page has already sent requests with the dead token.
  if (dead) location.reload();
}

const stop = onAuthStateChanged(auth, (user) => {
  stop();
  keepSessionFresh(user).catch((error) =>
    console.warn("Session check failed:", error.message)
  );
});
