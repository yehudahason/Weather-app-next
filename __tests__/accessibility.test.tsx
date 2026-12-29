import { act, render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import axe from "axe-core";
import Home from "../app/components/Home";
import Footer from "../app/components/Footer";
import { City, ForecastResponse } from "../app/types/types";

jest.mock("../app/utils/getNowHour", () => ({
  calcTodayOrBefore: () => ({ localHour: 12, localMinute: 0, dayOffset: 0 }),
}));

const berlin: City = { name: "Berlin", country: "DE", state: "Berlin", lat: 52.52, lon: 13.405, search: "berlin" };
const bern: City = { name: "Bern", country: "CH", state: "", lat: 46.95, lon: 7.45, search: "bern" };
const currentConditions = {
  temp: 68, feelslike: 66, windspeed: 10, humidity: 50, precip: 0.1,
  conditions: "Partially cloudy", datetimeEpoch: 0,
};
const weather: ForecastResponse = {
  tzoffset: 0,
  currentConditions,
  days: Array.from({ length: 9 }, (_, index) => ({
    ...currentConditions,
    datetime: new Date(Date.UTC(2026, 11, 28 + index)).toISOString().slice(0, 10),
    tempmax: 77,
    tempmin: 50,
    hours: Array.from({ length: 24 }, () => ({
      temp: 68 + (index - 1) * 9,
      feelslike: 66,
      conditions: "Partially cloudy",
    })),
  })),
};

const originalFetch = globalThis.fetch;
const mockFetch = jest.fn();
function json(data: unknown, ok = true) {
  return { ok, status: ok ? 200 : 500, json: async () => data };
}

function renderApp() {
  return render(<><Home /><Footer /></>);
}

function cityInput() {
  return screen.getByRole("combobox", { name: "Search for a place" });
}

function status(text: string) {
  return screen.getAllByRole("status").some((region) => region.textContent?.includes(text));
}

async function loadBerlin(user: ReturnType<typeof userEvent.setup>) {
  await user.type(cityInput(), "Berlin");
  await screen.findByRole("option", { name: /Berlin, Germany/i });
  await user.keyboard("{ArrowDown}{Enter}");
  await screen.findByRole("heading", { name: "Berlin, Germany" });
}

beforeEach(() => {
  document.documentElement.lang = "en";
  document.title = "Weather Now";
  mockFetch.mockReset();
  globalThis.fetch = mockFetch;
  mockFetch.mockImplementation(async (url: string) => {
    if (url.startsWith("/api/weather")) return json(weather);
    const query = new URL(url, "http://localhost").searchParams.get("q")?.toLowerCase() ?? "";
    return json([berlin, bern].filter((city) => city.name.toLowerCase().startsWith(query)));
  });
});

afterEach(() => {
  globalThis.fetch = originalFetch;
  jest.restoreAllMocks();
});

test("has a single main landmark, a keyboard-accessible skip link, and a named search", async () => {
  const user = userEvent.setup();
  renderApp();
  expect(screen.getAllByRole("main")).toHaveLength(1);
  expect(screen.getAllByRole("heading", { level: 1 })).toHaveLength(1);
  expect(screen.getByRole("search", { name: "Find local weather" })).toContainElement(cityInput());
  await user.tab();
  const skip = screen.getByRole("link", { name: "Skip to main content" });
  expect(skip).toHaveFocus();
  expect(skip).toHaveAttribute("href", "#main-content");
  expect(screen.getByRole("main")).toHaveAttribute("tabindex", "-1");
  await user.tab();
  expect(screen.getByRole("button", { name: "Units" })).toHaveFocus();
  await user.tab();
  expect(cityInput()).toHaveFocus();
  await user.tab();
  expect(screen.getByRole("button", { name: "Search" })).toHaveFocus();
});

test("navigates suggestions with arrows, selects with Enter and keeps focus in the input", async () => {
  const user = userEvent.setup();
  renderApp();
  await user.type(cityInput(), "Ber");
  const first = await screen.findByRole("option", { name: /Berlin, Germany/i });
  const second = screen.getByRole("option", { name: "Bern, Switzerland" });
  expect(cityInput()).toHaveAttribute("aria-expanded", "true");
  expect(status("2 places found")).toBe(true);
  expect(cityInput()).not.toHaveAttribute("aria-activedescendant");

  await user.keyboard("{ArrowDown}");
  expect(first).toHaveAttribute("aria-selected", "true");
  expect(cityInput()).toHaveAttribute("aria-activedescendant", first.id);
  await user.keyboard("{ArrowDown}");
  expect(second).toHaveAttribute("aria-selected", "true");
  await user.keyboard("{ArrowDown}");
  expect(first).toHaveAttribute("aria-selected", "true");
  await user.keyboard("{ArrowUp}{Enter}");

  await screen.findByRole("heading", { name: "Bern, Switzerland" });
  expect(cityInput()).toHaveValue("Bern");
  expect(cityInput()).toHaveFocus();
  expect(cityInput()).toHaveAttribute("aria-expanded", "false");
  expect(cityInput()).not.toHaveAttribute("aria-activedescendant");
  expect(cityInput()).not.toHaveAttribute("aria-controls");
  expect(screen.queryByRole("listbox")).not.toBeInTheDocument();
  expect(status("Weather forecast for Bern, Switzerland is ready.")).toBe(true);
  expect(mockFetch).toHaveBeenCalledWith("/api/weather?lat=46.95&lon=7.45");
});

test("Escape and Tab dismiss autocomplete without leaving stale ARIA references", async () => {
  const user = userEvent.setup();
  renderApp();
  await user.type(cityInput(), "Ber");
  await screen.findByRole("listbox");
  await user.keyboard("{ArrowDown}{Escape}");
  expect(cityInput()).toHaveFocus();
  expect(cityInput()).toHaveValue("Ber");
  expect(cityInput()).toHaveAttribute("aria-expanded", "false");
  expect(cityInput()).not.toHaveAttribute("aria-activedescendant");
  expect(screen.queryByRole("listbox")).not.toBeInTheDocument();

  await user.keyboard("{ArrowDown}");
  expect(await screen.findByRole("listbox")).toBeInTheDocument();
  expect(cityInput()).toHaveAttribute("aria-activedescendant", "city-0");
  await user.type(cityInput(), "l");
  await screen.findByRole("listbox");
  await user.tab();
  expect(screen.getByRole("button", { name: "Search" })).toHaveFocus();
  expect(screen.queryByRole("listbox")).not.toBeInTheDocument();
});

test("Escape cancels pending suggestions and a late response cannot reopen the popup", async () => {
  const user = userEvent.setup();
  let resolve!: (value: ReturnType<typeof json>) => void;
  mockFetch.mockImplementationOnce(() => new Promise((done) => { resolve = done; }));
  renderApp();
  await user.type(cityInput(), "B");
  expect(status("Search in progress")).toBe(true);
  await user.keyboard("{Escape}");
  await act(async () => resolve(json([berlin])));
  expect(screen.queryByRole("listbox")).not.toBeInTheDocument();
  expect(status("Search in progress")).toBe(false);
  expect(cityInput()).toHaveFocus();
});

test("Enter submits an exact city without selecting a suggestion", async () => {
  const user = userEvent.setup();
  renderApp();
  await user.type(cityInput(), "Berlin");
  await screen.findByRole("listbox");
  await user.keyboard("{Enter}");
  expect(await screen.findByRole("heading", { name: "Berlin, Germany" })).toBeInTheDocument();
  expect(mockFetch).toHaveBeenCalledWith("/api/weather?lat=52.52&lon=13.405");
});

test("Search button submits an exact city after focus leaves the suggestions", async () => {
  const user = userEvent.setup();
  renderApp();
  await user.type(cityInput(), "Berlin");
  await screen.findByRole("listbox");
  await user.tab();
  expect(screen.getByRole("button", { name: "Search" })).toHaveFocus();
  await user.keyboard(" ");
  await screen.findByRole("heading", { name: "Berlin, Germany" });
  expect(mockFetch).toHaveBeenCalledWith("/api/weather?lat=52.52&lon=13.405");
});

test("pointer selection still works and returns focus to the city input", async () => {
  const user = userEvent.setup();
  renderApp();
  await user.type(cityInput(), "Ber");
  await user.click(await screen.findByRole("option", { name: "Bern, Switzerland" }));
  await screen.findByRole("heading", { name: "Bern, Switzerland" });
  expect(cityInput()).toHaveFocus();
});

test("announces no results and city search failures separately", async () => {
  const user = userEvent.setup();
  renderApp();
  await user.type(cityInput(), "ZZZZ");
  await waitFor(() => expect(status("No search results found.")).toBe(true));
  expect(cityInput()).toHaveAttribute("aria-expanded", "false");
  await user.clear(cityInput());
  expect(status("No search results found.")).toBe(false);

  jest.spyOn(console, "error").mockImplementation(() => {});
  mockFetch.mockResolvedValueOnce(json([], false));
  await user.type(cityInput(), "a");
  await waitFor(() => expect(status("City search failed. Please try again.")).toBe(true));
  expect(status("No search results found.")).toBe(false);
});

test("units disclosure uses keyboard-operable, named radio groups and returns focus on Escape", async () => {
  const user = userEvent.setup();
  renderApp();
  const units = screen.getByRole("button", { name: "Units" });
  await user.tab();
  await user.tab();
  await user.keyboard("{Enter}");
  expect(units).toHaveAttribute("aria-expanded", "true");
  await user.tab();
  expect(screen.getByRole("button", { name: "Switch to Imperial" })).toHaveFocus();
  await user.tab();
  const celsius = screen.getByRole("radio", { name: "Celsius (°C)" });
  const fahrenheit = screen.getByRole("radio", { name: "Fahrenheit (°F)" });
  expect(celsius).toHaveFocus();
  expect(celsius).toBeChecked();
  expect(screen.getByRole("group", { name: "Temperature" })).toContainElement(celsius);
  await user.keyboard("{ArrowRight}");
  expect(fahrenheit).toHaveFocus();
  expect(fahrenheit).toBeChecked();
  expect(screen.getByRole("radio", { name: "km/h" })).toBeChecked();
  expect(screen.getByRole("radio", { name: "Millimeters (mm)" })).toBeChecked();
  await user.keyboard("{Escape}");
  expect(units).toHaveFocus();
  expect(units).toHaveAttribute("aria-expanded", "false");
  expect(screen.queryByRole("radio")).not.toBeInTheDocument();
  await user.tab();
  expect(cityInput()).toHaveFocus();
});

test("units settings close when tabbing out or clicking outside", async () => {
  const user = userEvent.setup();
  renderApp();
  const units = screen.getByRole("button", { name: "Units" });
  await user.click(units);
  await user.tab();
  await user.tab();
  await user.tab();
  await user.tab();
  await user.tab();
  expect(cityInput()).toHaveFocus();
  expect(units).toHaveAttribute("aria-expanded", "false");
  await user.click(units);
  await user.click(screen.getByRole("heading", { level: 1 }));
  expect(units).toHaveAttribute("aria-expanded", "false");
});

test("clicking unit rows changes only their own measurement and the bulk switch sets all units", async () => {
  const user = userEvent.setup();
  renderApp();
  await loadBerlin(user);
  const current = screen.getByRole("region", { name: "Current weather" });
  const daily = screen.getByRole("region", { name: "Daily forecast" });
  const hours = screen.getByRole("list", { name: "Hourly forecast for Tuesday" });
  const units = screen.getByRole("button", { name: "Units" });
  const fetchCount = mockFetch.mock.calls.length;

  await user.click(units);
  // Click the visible label, not just the underlying radio control.
  await user.click(screen.getByText("Fahrenheit (°F)"));
  expect(units).toHaveAttribute("aria-expanded", "true");
  expect(screen.getByRole("radio", { name: "Fahrenheit (°F)" })).toBeChecked();
  expect(screen.getByRole("radio", { name: "km/h" })).toBeChecked();
  expect(screen.getByRole("radio", { name: "Millimeters (mm)" })).toBeChecked();
  expect(within(current).getByText("Current temperature: 68 degrees Fahrenheit")).toBeInTheDocument();
  expect(within(current).getByText("66 degrees Fahrenheit")).toBeInTheDocument();
  expect(within(daily).getAllByText("High: 77 degrees Fahrenheit")).toHaveLength(7);
  expect(within(hours).getAllByText("68 degrees Fahrenheit")).toHaveLength(24);
  expect(within(current).getByText("16 kilometers per hour")).toBeInTheDocument();
  expect(within(current).getByText("2.5 millimeters")).toBeInTheDocument();

  await user.click(screen.getByText("mph", { selector: "label" }));
  expect(screen.getByRole("radio", { name: "mph" })).toBeChecked();
  expect(within(current).getByText("10 miles per hour")).toBeInTheDocument();
  expect(within(current).getByText("2.5 millimeters")).toBeInTheDocument();

  await user.click(screen.getByText("Inches (in)"));
  expect(screen.getByRole("radio", { name: "Inches (in)" })).toBeChecked();
  expect(within(current).getByText("0.1 inches")).toBeInTheDocument();
  expect(screen.getByRole("button", { name: "Switch to Metric" })).toBeInTheDocument();

  await user.click(screen.getByText("Celsius (°C)"));
  expect(screen.getByRole("radio", { name: "Celsius (°C)" })).toBeChecked();
  expect(within(current).getByText("Current temperature: 20 degrees Celsius")).toBeInTheDocument();
  expect(within(current).getByText("10 miles per hour")).toBeInTheDocument();
  expect(within(current).getByText("0.1 inches")).toBeInTheDocument();

  await user.click(screen.getByRole("button", { name: "Switch to Imperial" }));
  expect(screen.getByRole("radio", { name: "Fahrenheit (°F)" })).toBeChecked();
  expect(screen.getByRole("radio", { name: "mph" })).toBeChecked();
  expect(screen.getByRole("radio", { name: "Inches (in)" })).toBeChecked();
  await user.click(screen.getByRole("button", { name: "Switch to Metric" }));
  expect(screen.getByRole("radio", { name: "Celsius (°C)" })).toBeChecked();
  expect(screen.getByRole("radio", { name: "km/h" })).toBeChecked();
  expect(screen.getByRole("radio", { name: "Millimeters (mm)" })).toBeChecked();
  expect(within(current).getByText("16 kilometers per hour")).toBeInTheDocument();
  expect(within(current).getByText("2.5 millimeters")).toBeInTheDocument();
  expect(mockFetch).toHaveBeenCalledTimes(fetchCount);
});

test("forecast has semantic headings, lists, full units, and a keyboard-accessible day selector", async () => {
  const user = userEvent.setup();
  renderApp();
  await loadBerlin(user);
  expect(screen.getAllByRole("heading", { level: 1 })).toHaveLength(1);
  const current = screen.getByRole("region", { name: "Current weather" });
  expect(within(current).getByText("Current temperature: 20 degrees Celsius")).toBeInTheDocument();
  expect(within(current).getByRole("img", { name: "Partially cloudy" })).toBeInTheDocument();
  const daily = screen.getByRole("region", { name: "Daily forecast" });
  expect(within(daily).getAllByRole("listitem")).toHaveLength(7);
  expect(within(daily).getAllByText("High: 25 degrees Celsius")).toHaveLength(7);
  expect(within(daily).getAllByText("Low: 10 degrees Celsius")).toHaveLength(7);

  await user.tab();
  expect(screen.getByRole("button", { name: "Search" })).toHaveFocus();
  await user.tab();
  expect(screen.getByRole("region", { name: "Scrollable hourly forecast" })).toHaveFocus();
  await user.tab();
  const day = screen.getByRole("combobox", { name: "Hourly forecast day" });
  expect(day).toHaveFocus();
  expect(day).toHaveValue("Tuesday");
  // user-event's selectOptions simulates native selection/change; the browser
  // supplies arrow-key navigation for a native select.
  await user.selectOptions(day, "Wednesday");
  expect(day).toHaveFocus();
  const hours = screen.getByRole("list", { name: "Hourly forecast for Wednesday" });
  expect(within(hours).getAllByRole("listitem")).toHaveLength(24);
  expect(within(hours).getAllByText("25 degrees Celsius")).toHaveLength(24);

  await user.click(screen.getByRole("button", { name: "Units" }));
  await user.click(screen.getByRole("button", { name: "Switch to Imperial" }));
  expect(within(current).getByText("Current temperature: 68 degrees Fahrenheit")).toBeInTheDocument();
  expect(within(hours).getAllByText("77 degrees Fahrenheit")).toHaveLength(24);
});

test("weather loading is announced and skeleton controls are inaccessible until completion", async () => {
  const user = userEvent.setup();
  let resolve!: (value: ReturnType<typeof json>) => void;
  mockFetch.mockImplementation(async (url: string) => {
    if (url.startsWith("/api/weather")) return new Promise((done) => { resolve = done; });
    return json([berlin]);
  });
  renderApp();
  await user.type(cityInput(), "Berlin");
  await screen.findByRole("option", { name: /Berlin, Germany/i });
  await user.keyboard("{ArrowDown}{Enter}");
  expect(status("Loading weather forecast")).toBe(true);
  expect(screen.queryByRole("combobox", { name: "Hourly forecast day" })).not.toBeInTheDocument();
  expect(screen.queryByRole("region", { name: "Current weather" })).not.toBeInTheDocument();
  await act(async () => resolve(json(weather)));
  expect(await screen.findByRole("heading", { name: "Berlin, Germany" })).toBeInTheDocument();
  expect(status("Weather forecast for Berlin, Germany is ready.")).toBe(true);
});

test("an outdated weather failure cannot interrupt a new keyboard search", async () => {
  const user = userEvent.setup();
  let reject!: (reason: Error) => void;
  mockFetch.mockImplementation(async (url: string) => {
    if (url.startsWith("/api/weather")) {
      if (url.includes("52.52")) return new Promise((_, fail) => { reject = fail; });
      return json(weather);
    }
    return json(url.toLowerCase().endsWith("berlin") ? [berlin] : [bern]);
  });
  renderApp();
  await user.type(cityInput(), "Berlin");
  await screen.findByRole("option", { name: /Berlin, Germany/i });
  await user.keyboard("{ArrowDown}{Enter}");
  await user.clear(cityInput());
  await user.type(cityInput(), "Bern");
  await screen.findByRole("option", { name: "Bern, Switzerland" });
  await user.keyboard("{ArrowDown}{Enter}");
  await screen.findByRole("heading", { name: "Bern, Switzerland" });
  await act(async () => reject(new Error("Old weather request failed")));
  expect(screen.queryByRole("heading", { name: "Something went wrong." })).not.toBeInTheDocument();
  expect(cityInput()).toHaveFocus();
  expect(status("Weather forecast for Bern, Switzerland is ready.")).toBe(true);
});

test("API error moves focus to its heading and Retry recovers without a page reload", async () => {
  const user = userEvent.setup();
  jest.spyOn(console, "error").mockImplementation(() => {});
  let fail = true;
  mockFetch.mockImplementation(async (url: string) => {
    if (url.startsWith("/api/weather")) return json(weather, !fail);
    return json([berlin]);
  });
  renderApp();
  await user.type(cityInput(), "Berlin");
  await screen.findByRole("option", { name: /Berlin, Germany/i });
  await user.keyboard("{ArrowDown}{Enter}");
  const error = await screen.findByRole("heading", { name: "Something went wrong." });
  expect(error).toHaveFocus();
  expect(error).toHaveAccessibleDescription(/could not connect to the server/i);
  expect(screen.getAllByRole("main")).toHaveLength(1);
  await user.tab();
  const retry = screen.getByRole("button", { name: "Retry" });
  expect(retry).toHaveFocus();
  fail = false;
  await user.keyboard("{Enter}");
  expect(await screen.findByRole("heading", { name: "Berlin, Germany" })).toBeInTheDocument();
  expect(cityInput()).toHaveFocus();
});

test("axe reports no WCAG A/AA violations in initial, expanded and forecast states", async () => {
  const user = userEvent.setup();
  const { container } = renderApp();
  const audit = async () => {
    const result = await axe.run(container, {
      runOnly: { type: "tag", values: ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"] },
      rules: { "color-contrast": { enabled: false } }, // jsdom cannot compute rendered contrast
    });
    expect(result.violations.map(({ id, nodes }) => ({ id, targets: nodes.map((node) => node.target) }))).toEqual([]);
  };
  await audit();
  await user.click(screen.getByRole("button", { name: "Units" }));
  await audit();
  await user.keyboard("{Escape}");
  await user.type(cityInput(), "Berlin");
  await screen.findByRole("listbox");
  await user.keyboard("{ArrowDown}");
  await audit();
  await user.keyboard("{Enter}");
  await screen.findByRole("heading", { name: "Berlin, Germany" });
  await audit();
});
