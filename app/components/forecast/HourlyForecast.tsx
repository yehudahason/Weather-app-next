import type { ForecastDayWithHours, HourEntry, UnitSystem } from "../../types/types";
import { Temperature } from "./Measurement";

interface HourlyForecastProps {
  entries: HourEntry[];
  dayOptions: string[];
  selectedDay: string;
  setSelectedDay: (day: string) => void;
  selectedForecast: ForecastDayWithHours | undefined;
  system: UnitSystem;
  loadingForecast: boolean;
}

export default function HourlyForecast({
  entries,
  dayOptions,
  selectedDay,
  setSelectedDay,
  selectedForecast,
  system,
  loadingForecast,
}: HourlyForecastProps) {
  return (
    <section className="hourly-forecast" aria-labelledby="hourly-title">
      <div className="hourly-scroll" role="region" aria-label="Scrollable hourly forecast" tabIndex={loadingForecast ? undefined : 0}>
        <div className="hourly-header section-title">
          <h2 id="hourly-title">Hourly forecast</h2>
          <div className="dropdown-container">
            <label htmlFor="forecast-day" className="sr-only">Hourly forecast day</label>
            <select
              id="forecast-day"
              className="dropdown-button day-select"
              value={selectedDay}
              onChange={(event) => setSelectedDay(event.target.value)}
              disabled={loadingForecast}
            >
              {dayOptions.map((day) => (
                <option key={day} value={day}>{day}</option>
              ))}
            </select>
          </div>
        </div>
        <ul className="hourly-list" role="list" aria-label={`Hourly forecast for ${selectedDay}`}>
          {entries.map(([icon, time, temp], index) => (
            <li key={time} className="hour-item">
              <div className="left">
                <img
                  src={`/assets/images/icon-${icon}.webp`}
                  alt={selectedForecast?.hours[index]?.conditions || ""}
                />
                <span>{time}</span>
              </div>
              <p className="hour-temp"><Temperature value={temp ?? ""} system={system} /></p>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
