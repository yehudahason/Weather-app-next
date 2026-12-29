import type { RefObject } from "react";

interface WeatherErrorProps {
  headingRef: RefObject<HTMLHeadingElement | null>;
  onRetry: () => void;
}

export default function WeatherError({ headingRef, onRetry }: WeatherErrorProps) {
  return (
    <>
      <h1 ref={headingRef} tabIndex={-1} aria-describedby="weather-error">Something went wrong.</h1>
      <p id="weather-error">We could not connect to the server. Please try again in a few moments.</p>
      <button onClick={onRetry} type="button">
        <img src="/assets/images/icon-retry.svg" alt="" />
        Retry
      </button>
    </>
  );
}
