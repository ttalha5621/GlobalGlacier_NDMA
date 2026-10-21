import axios from "axios";
import { ENV } from "../config/env";

/** Shared Axios instance for the portal backend (VITE_API_BASE_URL). */
export const api = axios.create({ baseURL: ENV.API_BASE_URL || undefined, timeout: 15000 });

/** Convert any network/HTTP failure into a short, user-friendly message. */
export function friendlyError(err, fallback = "Something went wrong. Please try again.") {
  if (axios.isCancel?.(err) || err?.name === "AbortError" || err?.name === "CanceledError") return null;
  const status = err?.response?.status;
  if (status === 401 || status === 403) return "Access was denied. Please check the configured key or token.";
  if (status === 404) return "The requested resource was not found.";
  if (status === 429) return "Too many requests right now. Please wait a moment and try again.";
  if (status >= 500) return "The server is temporarily unavailable. Please try again shortly.";
  if (err?.code === "ECONNABORTED") return "The request timed out. Please check your connection.";
  if (!err?.response) return "Network unavailable. Please check your connection.";
  return fallback;
}
