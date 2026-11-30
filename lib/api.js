// Small client for the three Discover endpoints (plus the demo reset).

export class ApiError extends Error {
  constructor(message, status) {
    super(message);
    this.status = status;
  }
}

async function request(url, options = {}) {
  const response = await fetch(url, { cache: "no-store", ...options });
  if (!response.ok) {
    throw new ApiError(`Request to ${url} failed`, response.status);
  }
  return response.json();
}

export const api = {
  feed: () => request("/feed"),
  matches: () => request("/matches"),
  swipe: (profileId, direction) =>
    request("/swipe", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ profileId, direction }),
    }),
  reset: () => request("/reset", { method: "POST" }),
};
