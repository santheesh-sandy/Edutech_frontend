// Where the website talks to the backend. Adds the server address, a time limit and clear errors, and shares
// answers: components that need the same data on one page make one request between them.
import { API_URL } from "./apiEndpoints";
import { share } from "../utils/sharedCache";

const TIMEOUT_MS = 15000;
export const KEEP_MS = 5 * 60 * 1000; // an answer is reused for 5 minutes, then asked for again on the next page

export class ApiError extends Error {
  constructor(message, status, code) {
    super(message);
    this.name = "ApiError";
    this.status = status; // 0 = the server could not be reached
    this.code = code;
  }
}

function buildUrl(path, params) {
  const query = new URLSearchParams();
  for (const [key, value] of Object.entries(params || {})) {
    if (value !== undefined && value !== null && value !== "") query.set(key, value);
  }
  const text = query.toString();
  return API_URL + path + (text ? `?${text}` : "");
}

async function request(url, signal, { method = "GET", body: sent } = {}) {
  const controller = new AbortController();
  const stop = () => controller.abort();
  const timer = setTimeout(stop, TIMEOUT_MS);
  signal?.addEventListener("abort", stop);
  try {
    const res = await fetch(url, {
      method,
      credentials: "include", // the login cookies, also when the API has its own address
      headers: { Accept: "application/json", ...(sent ? { "Content-Type": "application/json" } : {}) },
      body: sent && JSON.stringify(sent),
      signal: controller.signal,
    });
    const body = await res.json().catch(() => null);
    if (!res.ok) throw new ApiError(body?.message || "Something went wrong. Please try again.", res.status, body?.code);
    if (!body) throw new ApiError("The server sent an unexpected answer. Please try again.", res.status);
    return "data" in body ? body.data : body; // /auth/v1 answers without the "data" wrapper
  } catch (error) {
    if (signal?.aborted || error instanceof ApiError) throw error;
    throw new ApiError("We could not reach the server. Please check your connection and try again.", 0);
  } finally {
    clearTimeout(timer);
    signal?.removeEventListener("abort", stop);
  }
}

// one request, not shared (search, coupon)
export const get = (path, params, signal) => request(buildUrl(path, params), signal);

// a change: send("POST", path, { … })
export const send = (method, path, body) => request(buildUrl(path), undefined, { method, body });

// The same promise for the same address. With missingAsNull, "404 not found" is null.
export function getShared(path, { params, missingAsNull = false } = {}) {
  const url = buildUrl(path, params);
  const load = () =>
    request(url).catch((error) => {
      if (missingAsNull && error.status === 404) return null;
      throw error;
    });
  return share(url, load, KEEP_MS);
}
