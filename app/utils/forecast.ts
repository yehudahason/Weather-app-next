import { getIcon } from "./weatherIcons";
import type { WeatherEntry, HourEntry, ForecastResponse, ForecastDayWithHours, TodayForecast, UnitSystem } from "../types/types";
import { calcTodayOrBefore } from "./getNowHour";
import { convertTemperature, toKmh, toMm } from "./units";
import { week } from "../types/types";

export const shortWeekDays = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

export function getDays(today: number): number[] {
  if (today < 0) {
    today = 0;
  }
  const days = [];
  for (let i = 0; i < 7; i++) {
    days.push((today + i) % 7);
  }
  return days;
}

export function getLiteralDays(today: number): string[] {
  if (today < 0) {
    today = 0;
  }
  const days = [];
  for (let i = 0; i < 7; i++) {
    days.push(week[(today + i) % 7]);
  }
  return days;
}

const hours = [
  "12 AM",
  "1 AM",
  "2 AM",
  "3 AM",
  "4 AM",
  "5 AM",
  "6 AM",
  "7 AM",
  "8 AM",
  "9 AM",
  "10 AM",
  "11 AM",
  "12 PM",
  "1 PM",
  "2 PM",
  "3 PM",
  "4 PM",
  "5 PM",
  "6 PM",
  "7 PM",
  "8 PM",
  "9 PM",
  "10 PM",
  "11 PM",
];

export function hoursForecast(icons: string[], temps: (string | number)[]) {
  const hoursArray: HourEntry[] = [];
  hours.forEach((t, i) => {
    const hour: HourEntry = [getIcon(icons[i]), t, temps[i]];
    hoursArray.push(hour);
  });
  return hoursArray;
}
export function weekForecast(
  icons: string[],
  minTemps: (number | string)[],
  maxTemps: (number | string)[],
  today: number,
): WeatherEntry[] {
  const days = getDays(today);
  const week: WeatherEntry[] = [];
  for (let i = 0; i < 7; i++) {
    const day: WeatherEntry = [
      shortWeekDays[days[i]],
      getIcon(icons[i]),
      maxTemps[i] ?? "",
      minTemps[i] ?? "",
      today,
    ];
    week.push(day);
  }
  return week;
}

export function getDate(date: string): string {
  const fdate = new Date(date);

  const formatted = new Intl.DateTimeFormat("en-US", {
    weekday: "long",
    month: "short",
    day: "numeric",
    year: "numeric",
    timeZone: "UTC",
  }).format(fdate);
  return formatted;
  // Output: Tuesday, Aug 5, 2025
}

export function buildDailyForecast(days: ForecastResponse["days"], temperatureSystem: UnitSystem, firstDay: string) {
  let icons: string[] = Array(7).fill("blank");
  let minTemps: (number | "")[] = Array(7).fill("");
  let maxTemps: (number | "")[] = Array(7).fill("");

  if (!days) {
    return weekForecast(icons, minTemps, maxTemps, 0);
  }

  icons = [];
  minTemps = [];
  maxTemps = [];

  const resDays = days.slice(0, 7);

  resDays.forEach((day) => {
    icons.push(day.conditions);

    maxTemps.push(convertTemperature(day.tempmax, temperatureSystem));
    minTemps.push(convertTemperature(day.tempmin, temperatureSystem));
  });

  return weekForecast(icons, minTemps, maxTemps, week.indexOf(firstDay));
}

export function buildCurrentWeather(
  currentConditions: ForecastResponse["currentConditions"],
  days: ForecastResponse["days"],
  tzoffset: ForecastResponse["tzoffset"],
  temperatureSystem: UnitSystem,
  windSystem: UnitSystem,
  precipitationSystem: UnitSystem,
): TodayForecast {
  const defaultToday: TodayForecast = {
    temp: "",
    feelslike: "",
    wind: "",
    humidity: "",
    precip: "",
    icon: "blank",
  };

  if (!currentConditions || !days?.length) {
    return defaultToday;
  }
  const current = days[0];
  const { windspeed, humidity, precip, conditions, hours } = current;

  const { localHour } = calcTodayOrBefore(+tzoffset);

  const temp = hours[localHour]?.temp;
  const feelslike = hours[localHour]?.feelslike;

  return {
    temp: convertTemperature(temp, temperatureSystem),
    feelslike: convertTemperature(feelslike, temperatureSystem),
    wind:
      windspeed === null || windspeed === ""
        ? "-"
        : windSystem === "metric"
          ? +toKmh(Number(windspeed))
          : +Number(windspeed).toFixed(0),
    humidity:
      humidity === null || humidity === ""
        ? "-"
        : +Number(humidity).toFixed(0),
    precip:
      precip === null || precip === ""
        ? "-"
        : precipitationSystem === "metric"
          ? +toMm(Number(precip))
          : +Number(precip).toFixed(3),
    icon: conditions ? getIcon(conditions) : "blank",
  };
}

export function findForecastDay(forecast: ForecastResponse, selectedDay: string) {
  return forecast.days?.slice(0, 7).find(
    (day) => new Date(day.datetime).toLocaleDateString("en-US", {
      weekday: "long",
      timeZone: "UTC",
    }) === selectedDay,
  );
}

export function buildHourlyForecast(
  days: ForecastResponse["days"],
  selectedForecast: ForecastDayWithHours | undefined,
  temperatureSystem: UnitSystem,
) {
  let hicons: string[] = Array(24).fill("blank");
  let htemps: (number | string)[] = Array(24).fill("");

  if (!days) {
    return hoursForecast(hicons, htemps);
  }

  hicons = [];
  htemps = [];

  if (!selectedForecast) return [];

  selectedForecast.hours.forEach((hour) => {
    hicons.push(hour.conditions);

    htemps.push(convertTemperature(hour.temp, temperatureSystem));
  });

  return hoursForecast(hicons, htemps);
}
