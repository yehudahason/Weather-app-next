import type { TodayForecast, UnitPreferences } from "../../types/types";
import { Measurement, Temperature } from "./Measurement";

interface WeatherDetailsProps {
  today: TodayForecast;
  units: UnitPreferences;
}

export default function WeatherDetails({ today, units }: WeatherDetailsProps) {
  const details = [
    {
      title: "Feels Like",
      value: <Temperature value={today.feelslike} system={units.temperature} />,
    },
    {
      title: "Humidity",
      value: <Measurement value={today.humidity} visualUnit=" %" spokenUnit="percent" />,
    },
    {
      title: "Wind",
      value: (
        <Measurement
          value={today.wind}
          visualUnit={units.wind === "metric" ? " km/h" : " mph"}
          spokenUnit={units.wind === "metric" ? "kilometers per hour" : "miles per hour"}
        />
      ),
    },
    {
      title: "Precipitation",
      value: (
        <Measurement
          value={today.precip}
          visualUnit={units.precipitation === "metric" ? " mm" : " in"}
          spokenUnit={units.precipitation === "metric" ? "millimeters" : "inches"}
        />
      ),
    },
  ];

  return (
    <dl className="weather-details">
      {details.map(({ title, value }) => (
        <div key={title} className="detail-card">
          <dt className="detail-title">{title}</dt>
          <dd className="detail-value">{value}</dd>
        </div>
      ))}
    </dl>
  );
}
