import type { City } from "../types/types";

export async function searchCities(query: string, signal?: AbortSignal): Promise<City[] | null> {
  try {
    const res = await fetch(`/api/cities?q=${encodeURIComponent(query)}`, { signal });

    // ✅ handle HTTP errors
    if (!res.ok) {
      throw new Error(`City search failed: ${res.status}`);
    }

    const data = await res.json();
    return data;
  } catch (err) {
    // ✅ ignore cancelled requests (race condition safe)
    if (err instanceof Error && err.name === "AbortError") {
      return null;
    }

    console.error("searchCities error:", err);
    throw err;
  }
}

// The browser only calls the application's API; provider credentials stay in the route.
export function requestForecast(lat: number, lon: number) {
  return fetch(`/api/weather?lat=${lat}&lon=${lon}`);
}
