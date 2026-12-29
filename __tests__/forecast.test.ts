import type { ForecastResponse } from "../app/types/types";
import {
  buildCurrentWeather,
  buildDailyForecast,
  buildHourlyForecast,
  findForecastDay,
  getLiteralDays,
} from "../app/utils/forecast";

const conditions = {
  temp: 68,
  feelslike: 66,
  windspeed: 10,
  humidity: 50,
  precip: 0.1,
  conditions: "Partially cloudy",
  datetimeEpoch: 0,
};

const forecast: ForecastResponse = {
  tzoffset: 2,
  currentConditions: conditions,
  days: Array.from({ length: 7 }, (_, index) => ({
    ...conditions,
    datetime: new Date(Date.UTC(2026, 11, 29 + index)).toISOString().slice(0, 10),
    tempmax: 77 + index,
    tempmin: 50 + index,
    hours: Array.from({ length: 24 }, (_, hour) => ({
      temp: 56 + hour,
      feelslike: 54 + hour,
      conditions: "Partially cloudy",
    })),
  })),
};

describe("forecast view transformations", () => {
  test("builds seven daily entries in forecast order with converted high/low temperatures", () => {
    const entries = buildDailyForecast(forecast.days, "metric", "Tuesday");

    expect(entries).toHaveLength(7);
    expect(entries[0]).toEqual(["Tue", "partlyCloudy", 25, 10, 2]);
    expect(entries[6][0]).toBe("Mon");
    expect(getLiteralDays(2)).toEqual([
      "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday", "Monday",
    ]);
    expect(buildDailyForecast(forecast.days, "imperial", "Tuesday")[0]).toEqual(
      ["Tue", "partlyCloudy", 77, 50, 2],
    );
  });

  test("selects hourly data by UTC weekday and converts all 24 readings", () => {
    const selected = findForecastDay(forecast, "Wednesday");
    expect(selected?.datetime).toBe("2026-12-30");

    const hours = buildHourlyForecast(forecast.days, selected, "metric");
    expect(hours).toHaveLength(24);
    expect(hours[0]).toEqual(["partlyCloudy", "12 AM", 13]);
    expect(hours[23]).toEqual(["partlyCloudy", "11 PM", 26]);
    expect(buildHourlyForecast(forecast.days, selected, "imperial")[0]).toEqual(
      ["partlyCloudy", "12 AM", 56],
    );
  });

  test("maintains independent measurement settings and uses the location's local hour", () => {
    jest.useFakeTimers();
    jest.setSystemTime(new Date("2026-12-29T10:00:00Z"));
    try {
      expect(buildCurrentWeather(
        forecast.currentConditions, forecast.days, forecast.tzoffset,
        "metric", "imperial", "metric",
      )).toEqual({
        temp: 20,
        feelslike: 19,
        wind: 10,
        humidity: 50,
        precip: 2.5,
        icon: "partlyCloudy",
      });
      expect(buildCurrentWeather(
        forecast.currentConditions, forecast.days, forecast.tzoffset,
        "imperial", "metric", "imperial",
      )).toMatchObject({ temp: 68, feelslike: 66, wind: 16, precip: 0.1 });
    } finally {
      jest.useRealTimers();
    }
  });

  test("preserves blank forecast placeholders while data is unavailable", () => {
    expect(buildDailyForecast(undefined, "metric", "")).toHaveLength(7);
    expect(buildDailyForecast(undefined, "metric", "")[0]).toEqual(["Sun", "blank", "", "", 0]);
    expect(buildHourlyForecast(undefined, undefined, "metric")).toHaveLength(24);
    expect(buildHourlyForecast(undefined, undefined, "metric")[0]).toEqual(["blank", "12 AM", ""]);
    expect(buildCurrentWeather(undefined, undefined, 0, "metric", "metric", "metric")).toEqual({
      temp: "", feelslike: "", wind: "", humidity: "", precip: "", icon: "blank",
    });
  });

  test("returns no hourly readings if the selected weekday is unavailable", () => {
    const partial = { ...forecast, days: forecast.days?.slice(0, 1) };
    const selected = findForecastDay(partial, "Wednesday");
    expect(selected).toBeUndefined();
    expect(buildHourlyForecast(partial.days, selected, "metric")).toEqual([]);
  });
});
