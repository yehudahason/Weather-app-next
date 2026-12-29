import type { CitySearchController } from "../../hooks/useWeatherSearch";
import { bricolage } from "../../fonts";
import { getCountryName } from "../../utils/cities";

export default function CitySearch({ search }: { search: CitySearchController }) {
  const {
    query,
    cities,
    citySelectedIndex,
    searchStatus,
    popupOpen,
    searchMessage,
    searchWrapperRef,
    inputRef,
    handleSearch,
    dismissSuggestions,
    handleSearchKeyDown,
    handleSubmit,
    chooseCity,
  } = search;

  return (
    <section className="search-section" aria-labelledby="weather-title">
      <h1 id="weather-title" className={`main-title ${bricolage.className}`}>
        How’s the sky looking today?
      </h1>
      <form
        className="search-box"
        role="search"
        aria-label="Find local weather"
        onSubmit={handleSubmit}
      >
        <div
          className="input-wrapper"
          ref={searchWrapperRef}
          onBlur={(event) => {
            if (!event.currentTarget.contains(event.relatedTarget)) dismissSuggestions();
          }}
        >
          <label htmlFor="city-search" className="sr-only">Search for a place</label>
          <input
            id="city-search"
            placeholder="Search for a place.."
            ref={inputRef}
            type="text"
            className="search-input"
            value={query}
            onChange={(event) => void handleSearch(event.target.value)}
            autoComplete="off"
            required
            role="combobox"
            aria-autocomplete="list"
            aria-expanded={popupOpen}
            aria-controls={popupOpen ? "city-listbox" : undefined}
            aria-activedescendant={
              popupOpen && citySelectedIndex >= 0 ? `city-${citySelectedIndex}` : undefined
            }
            onKeyDown={handleSearchKeyDown}
          />
          <img src="/assets/images/icon-search.svg" alt="" className="searchIcon" />
          {searchStatus === "loading" && (
            <div className="dropdown-city loading" aria-hidden="true">
              <img src="/assets/images/icon-loading.svg" alt="" />
              Search in progress…
            </div>
          )}
          {(searchStatus === "empty" || searchStatus === "error") && (
            <div className="notFound" aria-hidden="true"><p>{searchMessage}</p></div>
          )}
          {popupOpen && (
            <div className="dropdown-city" role="listbox" id="city-listbox" aria-label="Suggested places" tabIndex={-1}>
              {cities.map((city, index) => (
                <div
                  id={`city-${index}`}
                  role="option"
                  aria-selected={citySelectedIndex === index}
                  key={`${city.lat}-${city.lon}-${index}`}
                  className={`dropdown-item-city ${citySelectedIndex === index ? "active" : ""}`}
                  onMouseDown={(event) => event.preventDefault()}
                  onClick={() => chooseCity(city)}
                >
                  {city.name}{city.state ? ` - ${city.state}` : ""}, {getCountryName(city.country)}
                </div>
              ))}
            </div>
          )}
        </div>
        <button className="search-button" type="submit">Search</button>
      </form>
    </section>
  );
}
