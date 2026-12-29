import { toCelsius, toKmh, toMm } from "../app/utils/utilsFunc";

describe("weather unit conversions", () => {
  test.each([
    [32, 0],
    [212, 100],
    [-40, -40],
    [68, 20],
    [33, 1],
  ])("converts %s°F to %s°C", (fahrenheit, celsius) => {
    expect(toCelsius(fahrenheit)).toBe(celsius);
  });

  test.each([
    [0, 0],
    [1, 2],
    [10, 16],
    [60, 97],
    [3.5, 6],
  ])("converts %s mph to %s km/h", (mph, kmh) => {
    expect(toKmh(mph)).toBe(kmh);
  });

  test.each([
    [0, 0],
    [0.01, 0.3],
    [0.1, 2.5],
    [1, 25.4],
    [2.5, 63.5],
  ])("converts %s inches to %s mm", (inches, mm) => {
    expect(toMm(inches)).toBe(mm);
  });
});
