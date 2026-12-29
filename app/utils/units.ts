import type { UnitSystem } from "../types/types";

export const toCelsius = (f: number) => {
  return Math.round(((f - 32) * 5) / 9);
};
export const toKmh = (mph: number): number => {
  return Math.round(mph * 1.60934);
};

export const toMm = (inch: number): number => {
  return +(inch * 25.4).toFixed(1);
};

export function convertTemperature(value: number | string | null | undefined, system: UnitSystem) {
  if (typeof value !== "number" || !Number.isFinite(value)) return "";
  return system === "metric" ? toCelsius(value) : Math.round(value);
}
