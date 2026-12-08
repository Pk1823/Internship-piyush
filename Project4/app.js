const API_ENDPOINTS = {
  geocoding: "https://geocoding-api.open-meteo.com/v1/search",
  forecast: "https://api.open-meteo.com/v1/forecast",
};

const LAST_CITY_KEY = "weather_dashboard_last_city";

// Emoji-free WMO weather code descriptions
const WEATHER_CODES = {
  0: "Clear Sky",
  1: "Mainly Clear",
  2: "Partly Cloudy",
  3: "Overcast",
  45: "Fog",
  48: "Depositing Rime Fog",
  51: "Light Drizzle",
  53: "Moderate Drizzle",
  55: "Dense Drizzle",
  56: "Light Freezing Drizzle",
  57: "Dense Freezing Drizzle",
  61: "Slight Rain",
  63: "Moderate Rain",
  65: "Heavy Rain",
  66: "Light Freezing Rain",
  67: "Heavy Freezing Rain",
  71: "Slight Snow",
  73: "Moderate Snow",
  75: "Heavy Snow",
  77: "Snow Grains",
  80: "Slight Rain Showers",
  81: "Moderate Rain Showers",
  82: "Violent Rain Showers",
  85: "Slight Snow Showers",
  86: "Heavy Snow Showers",
  95: "Thunderstorm",
  96: "Thunderstorm with Slight Hail",
  99: "Thunderstorm with Heavy Hail",
};

const form = document.getElementById("search-form");
const cityInput = document.getElementById("city-input");
const searchBtn = document.getElementById("search-btn");
const statusEl = document.getElementById("status-message");
const currentCard = document.getElementById("current-weather");
const currentLocationEl = document.getElementById("current-location");
const currentConditionEl = document.getElementById("current-condition");
const currentTempEl = document.getElementById("current-temp");
const forecastSection = document.getElementById("forecast-section");
const forecastGrid = document.getElementById("forecast-grid");

function getConditionLabel(code) {
  return WEATHER_CODES[code] || "Unknown Conditions";
}

function setStatus(message, type = "") {
  statusEl.textContent = message;
  statusEl.className = type ? `status-message ${type}` : "status-message";
}

function setLoading(isLoading) {
  searchBtn.disabled = isLoading;
  cityInput.disabled = isLoading;
}

function formatForecastDate(isoDateStr) {
  const [year, month, day] = isoDateStr.split("-").map(Number);
  const dateObj = new Date(year, month - 1, day);
  return dateObj.toLocaleDateString(undefined, {
    weekday: "short",
    month: "short",
    day: "numeric",
  });
}

async function findCity(name) {
  const url = `${API_ENDPOINTS.geocoding}?name=${encodeURIComponent(name)}&count=1&language=en&format=json`;
  let response;
  try {
    response = await fetch(url);
  } catch {
    throw new Error("Network problem while searching for the city. Please check your connection.");
  }

  if (!response.ok) {
    throw new Error("City search service is temporarily unavailable. Please try again.");
  }

  const data = await response.json();
  if (!Array.isArray(data.results) || data.results.length === 0) {
    throw new Error(`City not found for "${name}". Try another spelling or city.`);
  }

  const match = data.results[0];
  return {
    name: match.name,
    admin1: match.admin1 || "",
    country: match.country || "",
    latitude: match.latitude,
    longitude: match.longitude,
  };
}

async function getWeather(lat, lon) {
  const params = new URLSearchParams({
    latitude: String(lat),
    longitude: String(lon),
    current: "temperature_2m,weather_code",
    daily: "weather_code,temperature_2m_max,temperature_2m_min",
    forecast_days: "5",
    timezone: "auto",
  });

  const url = `${API_ENDPOINTS.forecast}?${params.toString()}`;
  let response;
  try {
    response = await fetch(url);
  } catch {
    throw new Error("Network problem while loading weather data. Please try again.");
  }

  if (!response.ok) {
    throw new Error("Unable to fetch weather forecast right now. Please try again later.");
  }

  return response.json();
}

function renderWeather(city, weatherData) {
  const current = weatherData.current;
  const daily = weatherData.daily;

  const locationParts = [city.name, city.admin1, city.country].filter(Boolean);
  currentLocationEl.textContent = locationParts.join(", ");
  currentConditionEl.textContent = getConditionLabel(current.weather_code);
  currentTempEl.textContent = `${Math.round(current.temperature_2m)} °C`;
  currentCard.classList.remove("hidden");

  forecastGrid.innerHTML = "";
  const daysCount = Math.min(5, daily.time.length);

  for (let i = 0; i < daysCount; i += 1) {
    const dayCard = document.createElement("article");
    dayCard.className = "forecast-card";

    const dateEl = document.createElement("p");
    dateEl.className = "forecast-date";
    dateEl.textContent = formatForecastDate(daily.time[i]);

    const condEl = document.createElement("p");
    condEl.className = "forecast-condition";
    condEl.textContent = getConditionLabel(daily.weather_code[i]);

    const tempsEl = document.createElement("p");
    tempsEl.className = "forecast-temps";
    const maxTemp = Math.round(daily.temperature_2m_max[i]);
    const minTemp = Math.round(daily.temperature_2m_min[i]);
    tempsEl.textContent = `High ${maxTemp}° / Low ${minTemp}°`;

    dayCard.append(dateEl, condEl, tempsEl);
    forecastGrid.appendChild(dayCard);
  }

  forecastSection.classList.remove("hidden");
}

function saveLastCity(cityName) {
  try {
    localStorage.setItem(LAST_CITY_KEY, cityName);
  } catch {
    // Ignore storage quota or privacy mode errors
  }
}

function loadLastCity() {
  try {
    return localStorage.getItem(LAST_CITY_KEY) || "";
  } catch {
    return "";
  }
}

async function handleCitySearch(rawCity) {
  const query = rawCity.trim();
  if (!query) {
    currentCard.classList.add("hidden");
    forecastSection.classList.add("hidden");
    setStatus("Please enter a city name before searching.", "error");
    cityInput.focus();
    return;
  }

  setLoading(true);
  setStatus(`Loading weather for "${query}"...`, "info");

  try {
    const city = await findCity(query);
    const weather = await getWeather(city.latitude, city.longitude);
    renderWeather(city, weather);
    saveLastCity(city.name);
    setStatus(`Showing live weather for ${city.name}.`, "info");
  } catch (error) {
    currentCard.classList.add("hidden");
    forecastSection.classList.add("hidden");
    setStatus(error.message || "Something went wrong.", "error");
  } finally {
    setLoading(false);
  }
}

form.addEventListener("submit", (event) => {
  event.preventDefault();
  handleCitySearch(cityInput.value);
});

const savedCity = loadLastCity();
if (savedCity) {
  cityInput.value = savedCity;
  handleCitySearch(savedCity);
}