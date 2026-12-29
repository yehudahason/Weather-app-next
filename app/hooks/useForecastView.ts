import { useMemo } from "react";
import type { ForecastResponse, UnitPreferences } from "../types/types";
import { week } from "../types/types";
import {
  buildCurrentWeather,
  buildDailyForecast,
  buildHourlyForecast,
  findForecastDay,
  getLiteralDays,
} from "../utils/forecast";

export function useForecastView(
  forecast: ForecastResponse,
  firstDay: string,
  selectedDay: string,
  units: UnitPreferences,
) {
  const {
    temperature: temperatureSystem,
    wind: windSystem,
    precipitation: precipitationSystem,
  } = units;

  const dayNames = useMemo(
    () => getLiteralDays(week.indexOf(firstDay)),
    [firstDay],
  );

  const daily = useMemo(
    () => buildDailyForecast(forecast.days, temperatureSystem, firstDay),
    [forecast.days, temperatureSystem, firstDay],
  );

  const current = useMemo(
    () => buildCurrentWeather(forecast.currentConditions, forecast.days, forecast.tzoffset, temperatureSystem, windSystem, precipitationSystem),
    [forecast.currentConditions, forecast.days, forecast.tzoffset, temperatureSystem, windSystem, precipitationSystem],
  );

  const selectedForecast = findForecastDay(forecast, selectedDay);

  const hourly = useMemo(
    () => buildHourlyForecast(forecast.days, selectedForecast, temperatureSystem),
    [forecast.days, selectedForecast, temperatureSystem],
  );

  return { dayNames, daily, current, hourly, selectedForecast };
}

export type ForecastView = ReturnType<typeof useForecastView>;
