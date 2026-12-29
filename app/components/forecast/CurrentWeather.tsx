import type { TodayForecast, UnitPreferences } from "../../types/types";
import { Temperature } from "./Measurement";
import WeatherDetails from "./WeatherDetails";

interface CurrentWeatherProps {
  today: TodayForecast;
  units: UnitPreferences;
  location: string;
  date: string;
  conditions: string;
  loadingForecast: boolean;
}

export default function CurrentWeather({
  today,
  units,
  location,
  date,
  conditions,
  loadingForecast,
}: CurrentWeatherProps) {
  return (
    <section className="current-weather" aria-label="Current weather">
      <div className={`weather-main ${loadingForecast ? "loading" : ""}`}>
        {loadingForecast ? (
          <div className="center">
            <img src="/assets/images/icon-loading.svg" alt="" style={{ height: "80px" }} />
            <span>Loading...</span>
          </div>
        ) : (
          <>
            <div className="left-col">
              <h2 className="city-name">{location}</h2>
              <p className="date">{date}</p>
            </div>
            <p className="temperature">
              <img src={`/assets/images/icon-${today.icon}.webp`} alt={conditions} />
              <Temperature value={today.temp} system={units.temperature} label="Current temperature" />
            </p>
          </>
        )}
      </div>
      <WeatherDetails today={today} units={units} />
    </section>
  );
}
