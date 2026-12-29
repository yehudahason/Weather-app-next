import type { ForecastDayWithHours, UnitSystem, WeatherEntry } from "../../types/types";
import { Temperature } from "./Measurement";

interface DailyForecastProps {
  entries: WeatherEntry[];
  dayNames: string[];
  days: ForecastDayWithHours[] | undefined;
  system: UnitSystem;
}

export default function DailyForecast({ entries, dayNames, days, system }: DailyForecastProps) {
  return (
    <section className="daily-forecast" aria-labelledby="daily-title">
      <h2 className="section-title" id="daily-title">Daily forecast</h2>
      <ul className="daily-cards" role="list">
        {entries.map(([day, icon, high, low], index) => (
          <li key={day} className="daily-card">
            <p className="day"><span aria-hidden="true">{day}</span><span className="sr-only">{dayNames[index]}</span></p>
            <p className="weather-icon">
              <img src={`/assets/images/icon-${icon}.webp`} alt={days?.[index]?.conditions || ""} style={{ height: "60px" }} />
            </p>
            <p className="day-temp">
              <span><Temperature value={high ?? ""} system={system} label="High" /></span>{" "}
              <span><Temperature value={low ?? ""} system={system} label="Low" /></span>
            </p>
          </li>
        ))}
      </ul>
    </section>
  );
}
