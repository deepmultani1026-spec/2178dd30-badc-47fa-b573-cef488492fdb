
import "./App.css";
import { createContext, useContext, useEffect, useState } from "react";
import {
  BrowserRouter, Routes, Route, useNavigate, useLocation, useParams
} from "react-router-dom";
import {
  AppBar, Box, Button, BottomNavigation, BottomNavigationAction,
  CircularProgress, Container, IconButton, InputAdornment, Paper,
  Stack, TextField, Typography, ThemeProvider, createTheme
} from "@mui/material";
import SearchIcon from "@mui/icons-material/SearchRounded";
import LocationIcon from "@mui/icons-material/MyLocationRounded";
import RefreshIcon from "@mui/icons-material/RefreshRounded";
import WaterIcon from "@mui/icons-material/WaterDropRounded";
import AirIcon from "@mui/icons-material/AirRounded";
import NightsIcon from "@mui/icons-material/NightsStayRounded";
import SunIcon from "@mui/icons-material/WbSunnyRounded";
import HomeIcon from "@mui/icons-material/HomeRounded";
import CalendarIcon from "@mui/icons-material/CalendarMonthRounded";
import InfoIcon from "@mui/icons-material/InfoRounded";
import ArrowBackIcon from "@mui/icons-material/ArrowBackRounded";

const WeatherContext = createContext(null);

const weatherMap = {
  0: ["Clear sky", "☀️"], 1: ["Mainly clear", "🌤️"],
  2: ["Partly cloudy", "⛅"], 3: ["Cloudy", "☁️"],
  45: ["Fog", "🌫️"], 48: ["Fog", "🌫️"],
  51: ["Light drizzle", "🌦️"], 53: ["Drizzle", "🌦️"],
  55: ["Heavy drizzle", "🌧️"], 61: ["Light rain", "🌧️"],
  63: ["Rain", "🌧️"], 65: ["Heavy rain", "🌧️"],
  71: ["Light snow", "🌨️"], 73: ["Snow", "❄️"],
  75: ["Heavy snow", "❄️"], 80: ["Rain showers", "🌦️"],
  81: ["Showers", "🌧️"], 82: ["Heavy showers", "⛈️"],
  95: ["Thunderstorm", "⛈️"], 96: ["Thunderstorm", "⛈️"],
  99: ["Heavy thunderstorm", "⛈️"]
};

const weather = code => weatherMap[code] || ["Weather", "🌤️"];

function WeatherProvider({ children }) {
  const [place, setPlace] = useState({
    name: "Montreal", country: "Canada",
    latitude: 45.5019, longitude: -73.5674
  });
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [unit, setUnit] = useState("celsius");
  const [dark, setDark] = useState(false);

  useEffect(() => {
    async function loadWeather() {
      setLoading(true);
      setError("");
      try {
        const params = new URLSearchParams({
          latitude: place.latitude,
          longitude: place.longitude,
          current: "temperature_2m,relative_humidity_2m,apparent_temperature,is_day,precipitation,weather_code,cloud_cover,pressure_msl,wind_speed_10m,wind_direction_10m",
          hourly: "temperature_2m,precipitation_probability,weather_code,wind_speed_10m,relative_humidity_2m",
          daily: "weather_code,temperature_2m_max,temperature_2m_min,apparent_temperature_max,apparent_temperature_min,sunrise,sunset,uv_index_max,precipitation_probability_max,precipitation_sum,wind_speed_10m_max,wind_direction_10m_dominant",
          forecast_days: "7",
          timezone: "auto",
          temperature_unit: unit
        });

        const response = await fetch(
          `https://api.open-meteo.com/v1/forecast?${params}`
        );
        if (!response.ok) throw new Error("Weather unavailable");
        const result = await response.json();
        setData(result);
      } catch {
        setError("Unable to load weather. Please check your internet connection.");
        setData(null);
      } finally {
        setLoading(false);
      }
    }

    loadWeather();
  }, [place, unit]);

  return (
    <WeatherContext.Provider value={{
      place, setPlace, data, loading, error,
      unit, setUnit, dark, setDark
    }}>
      {children}
    </WeatherContext.Provider>
  );
}

function useWeather() {
  return useContext(WeatherContext);
}

function Detail({ icon, label, value, note }) {
  return (
    <Paper className="detail-card" elevation={0}>
      <Stack direction="row" spacing={1} alignItems="center">
        {icon}
        <Typography className="detail-label">{label}</Typography>
      </Stack>
      <Typography className="detail-value">{value}</Typography>
      <Typography className="detail-note">{note}</Typography>
    </Paper>
  );
}

function SearchBox() {
  const { setPlace } = useWeather();
  const [query, setQuery] = useState("");
  const [suggestions, setSuggestions] = useState([]);
  const [searching, setSearching] = useState(false);

  useEffect(() => {
    if (query.trim().length < 2) {
      setSuggestions([]);
      return;
    }

    const controller = new AbortController();
    const timer = setTimeout(async () => {
      setSearching(true);
      try {
        const response = await fetch(
          `https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(query.trim())}&count=8&language=en&format=json`,
          { signal: controller.signal }
        );
        const result = await response.json();
        setSuggestions(result.results || []);
      } catch (e) {
        if (e.name !== "AbortError") setSuggestions([]);
      } finally {
        setSearching(false);
      }
    }, 300);

    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [query]);

  function choosePlace(result) {
    setPlace({
      name: result.name,
      country: [result.admin1, result.country].filter(Boolean).join(", "),
      latitude: result.latitude,
      longitude: result.longitude
    });
    setQuery("");
    setSuggestions([]);
  }

  return (
    <Box className="search-area">
      <Box component="form" onSubmit={e => e.preventDefault()}>
        <TextField
          fullWidth
          value={query}
          onChange={e => setQuery(e.target.value)}
          placeholder="Search any city in the world..."
          className="search-field"
          autoComplete="off"
          error={query.length > 0 && query.trim().length < 2}
          helperText={
            query.length > 0 && query.trim().length < 2
              ? "Please enter at least 2 letters."
              : ""
          }
          InputProps={{
            startAdornment: (
              <InputAdornment position="start"><SearchIcon /></InputAdornment>
            )
          }}
        />
      </Box>

      {query.trim().length >= 2 && (
        <Paper className="suggestions" elevation={8}>
          {searching && (
            <Typography className="suggestion-message">
              Searching worldwide...
            </Typography>
          )}
          {!searching && suggestions.length === 0 && (
            <Typography className="suggestion-message">
              No matching places found.
            </Typography>
          )}
          {suggestions.map(result => (
            <Button
              fullWidth
              className="suggestion"
              key={result.id}
              onClick={() => choosePlace(result)}
            >
              <Box textAlign="left">
                <Typography fontWeight={700}>{result.name}</Typography>
                <Typography className="suggestion-sub">
                  {[result.admin1, result.country].filter(Boolean).join(", ")}
                </Typography>
              </Box>
            </Button>
          ))}
        </Paper>
      )}
    </Box>
  );
}

function Header() {
  const { unit, setUnit, dark, setDark } = useWeather();

  return (
    <AppBar position="sticky" elevation={0} className="topbar">
      <Container maxWidth="md">
        <Stack direction="row" justifyContent="space-between" alignItems="center" py={1.5}>
          <Stack direction="row" alignItems="center" spacing={1}>
            <Box className="brand-icon">☀</Box>
            <Typography className="brand">Weatherly</Typography>
          </Stack>
          <Stack direction="row" spacing={1}>
            <Button
              className="unit-button"
              onClick={() => setUnit(unit === "celsius" ? "fahrenheit" : "celsius")}
            >
              {unit === "celsius" ? "°C" : "°F"}
            </Button>
            <IconButton className="top-icon" onClick={() => setDark(!dark)}>
              {dark ? <SunIcon /> : <NightsIcon />}
            </IconButton>
          </Stack>
        </Stack>
      </Container>
    </AppBar>
  );
}

function PageStatus() {
  const { loading, error } = useWeather();

  if (loading) {
    return (
      <Box className="loading">
        <CircularProgress />
        <Typography mt={2}>Loading weather...</Typography>
      </Box>
    );
  }

  if (error) return <Paper className="error-card">{error}</Paper>;
  return null;
}

function HomePage() {
  const { place, data, loading, error } = useWeather();
  const [locationError, setLocationError] = useState("");
  const degree = data?.current_units?.temperature_2m || "°C";
  const current = data?.current;
  const daily = data?.daily;
  const hourly = data?.hourly;

  function useMyLocation() {
    setLocationError("");
    if (!navigator.geolocation) {
      setLocationError("Location is not supported by this browser.");
      return;
    }

    navigator.geolocation.getCurrentPosition(
      position => {
        setLocationError("");
        setPlace({
          name: "My location",
          country: "",
          latitude: position.coords.latitude,
          longitude: position.coords.longitude
        });
      },
      () => setLocationError("Location permission was not available.")
    );
  }

  const todayHours = hourly && daily
    ? hourly.time.map((time, index) => ({ time, index }))
      .filter(item =>
        item.time.startsWith(daily.time[0]) &&
        new Date(item.time).getTime() >= Date.now() - 30 * 60 * 1000
      ).slice(0, 12)
    : [];

  return (
    <>
      <SearchBox />
      <Stack direction="row" justifyContent="space-between" alignItems="center" mb={2}>
        <Button className="location-button" startIcon={<LocationIcon />} onClick={useMyLocation}>
          My location
        </Button>
        <Typography className="muted">Current conditions</Typography>
      </Stack>

      {locationError && <Paper className="error-card">{locationError}</Paper>}
      <PageStatus />

      {!loading && !error && current && daily && (
        <>
          <Paper className="hero" elevation={0}>
            <Typography className="eyebrow">CURRENT WEATHER</Typography>
            <Box className="hero-top">
              <Box>
                <Typography className="city">{place.name}</Typography>
                <Typography className="country">{place.country}</Typography>
                <Typography className="description">
                  {weather(current.weather_code)[0]}
                </Typography>
              </Box>
              <Typography className="hero-icon">
                {weather(current.weather_code)[1]}
              </Typography>
            </Box>
            <Stack direction="row" alignItems="center" spacing={2}>
              <Typography className="temperature">
                {Math.round(current.temperature_2m)}°
              </Typography>
              <Box>
                <Typography className="hero-degree">{degree}</Typography>
                <Typography className="feels">
                  Feels like {Math.round(current.apparent_temperature)}{degree}
                </Typography>
              </Box>
            </Stack>
            <Typography className="high-low">
              H: {Math.round(daily.temperature_2m_max[0])}{degree}
              {"  ·  "}
              L: {Math.round(daily.temperature_2m_min[0])}{degree}
            </Typography>
          </Paper>

          <Box className="section-heading">
            <Typography className="section-title">Today's highlights</Typography>
          </Box>
          <Box className="details-grid">
            <Detail icon={<WaterIcon />} label="Humidity"
              value={`${current.relative_humidity_2m}%`} note="Relative humidity" />
            <Detail icon={<AirIcon />} label="Wind"
              value={`${Math.round(current.wind_speed_10m)} km/h`}
              note={`Direction ${Math.round(current.wind_direction_10m)}°`} />
            <Detail icon={<SunIcon />} label="UV index"
              value={`${daily.uv_index_max[0]}`} note="Daily maximum" />
            <Detail icon={<WaterIcon />} label="Cloud cover"
              value={`${current.cloud_cover}%`} note="Sky coverage" />
          </Box>

          <Box className="section-heading">
            <Typography className="section-title">Next hours</Typography>
            <Typography className="muted">Today</Typography>
          </Box>
          <Paper className="hourly-card" elevation={0}>
            <Box className="hourly-scroll">
              {todayHours.map(({ time, index }) => (
                <Box className="hour" key={time}>
                  <Typography className="hour-time">
                    {new Date(time).toLocaleTimeString([], { hour: "numeric" })}
                  </Typography>
                  <Typography className="hour-icon">
                    {weather(hourly.weather_code[index])[1]}
                  </Typography>
                  <Typography className="hour-temperature">
                    {Math.round(hourly.temperature_2m[index])}{degree}
                  </Typography>
                  <Typography className="hour-rain">
                    💧 {hourly.precipitation_probability[index] ?? 0}%
                  </Typography>
                </Box>
              ))}
            </Box>
          </Paper>
        </>
      )}
    </>
  );
}

function ForecastPage() {
  const { data, loading, error } = useWeather();
  const navigate = useNavigate();
  const daily = data?.daily;
  const degree = data?.current_units?.temperature_2m || "°C";

  return (
    <>
      <Typography className="page-heading">7-Day Forecast</Typography>
      <Typography className="page-subtitle">
        A look at the weather for the next seven days.
      </Typography>

      <PageStatus />

      {!loading && !error && daily && (
        <Paper className="forecast-card" elevation={0}>
          {daily.time.map((date, index) => (
            <Button
              fullWidth
              key={date}
              className="forecast-row"
              onClick={() => navigate(`/forecast/${date}`)}
            >
              <Typography className="forecast-day">
                {index === 0 ? "Today" :
                  new Date(`${date}T12:00:00`).toLocaleDateString("en", { weekday: "short" })}
              </Typography>
              <Typography className="forecast-icon">
                {weather(daily.weather_code[index])[1]}
              </Typography>
              <Typography className="forecast-condition">
                {weather(daily.weather_code[index])[0]}
              </Typography>
              <Typography className="forecast-rain">
                💧{daily.precipitation_probability_max[index] ?? 0}%
              </Typography>
              <Typography className="forecast-temperatures">
                {Math.round(daily.temperature_2m_max[index])}°
                <span> {Math.round(daily.temperature_2m_min[index])}°</span>
              </Typography>
              <Typography className="forecast-chevron">›</Typography>
            </Button>
          ))}
        </Paper>
      )}

      {!loading && !error && (!daily || daily.time.length === 0) && (
        <Paper className="detail-card">No forecast results available.</Paper>
      )}
    </>
  );
}

function DayDetailsPage() {
  const { date } = useParams();
  const navigate = useNavigate();
  const { data, loading, error } = useWeather();
  const daily = data?.daily;
  const hourly = data?.hourly;
  const index = daily?.time.indexOf(date) ?? -1;
  const degree = data?.current_units?.temperature_2m || "°C";

  const selectedHours = index >= 0 && hourly
    ? hourly.time.map((time, hourIndex) => ({ time, index: hourIndex }))
      .filter(item => item.time.startsWith(date))
    : [];

  return (
    <>
      <Button startIcon={<ArrowBackIcon />} onClick={() => navigate("/forecast")}>
        Back to forecast
      </Button>
      <Typography className="page-heading">Daily Details</Typography>
      <PageStatus />

      {!loading && !error && index >= 0 && (
        <Paper className="day-details" elevation={0}>
          <Typography className="eyebrow blue">DAILY FORECAST DETAILS</Typography>
          <Typography className="detail-day-title">
            {new Date(`${date}T12:00:00`).toLocaleDateString("en", {
              weekday: "long", month: "long", day: "numeric"
            })}
          </Typography>
          <Typography className="detail-weather-icon">
            {weather(daily.weather_code[index])[1]}
          </Typography>
          <Typography className="detail-description">
            {weather(daily.weather_code[index])[0]}
          </Typography>

          <Box className="day-summary">
            <Box>
              <Typography className="detail-label">High</Typography>
              <Typography className="detail-value">
                {Math.round(daily.temperature_2m_max[index])}{degree}
              </Typography>
            </Box>
            <Box>
              <Typography className="detail-label">Low</Typography>
              <Typography className="detail-value">
                {Math.round(daily.temperature_2m_min[index])}{degree}
              </Typography>
            </Box>
            <Box>
              <Typography className="detail-label">Feels like</Typography>
              <Typography className="detail-value">
                {Math.round(daily.apparent_temperature_max[index])}{degree}
              </Typography>
            </Box>
          </Box>

          <Box className="details-grid">
            <Detail icon={<WaterIcon />} label="Rain chance"
              value={`${daily.precipitation_probability_max[index] ?? 0}%`}
              note={`${daily.precipitation_sum[index] ?? 0} mm expected`} />
            <Detail icon={<AirIcon />} label="Maximum wind"
              value={`${Math.round(daily.wind_speed_10m_max[index])} km/h`}
              note={`${Math.round(daily.wind_direction_10m_dominant[index])}° direction`} />
            <Detail icon={<SunIcon />} label="UV index"
              value={`${daily.uv_index_max[index]}`}
              note="Daily maximum" />
            <Detail icon={<SunIcon />} label="Sunrise"
              value={new Date(daily.sunrise[index]).toLocaleTimeString([], {
                hour: "numeric", minute: "2-digit"
              })}
              note={`Sunset ${new Date(daily.sunset[index]).toLocaleTimeString([], {
                hour: "numeric", minute: "2-digit"
              })}`} />
          </Box>

          <Typography className="section-title detail-hour-title">
            Hourly outlook
          </Typography>
          <Box className="hourly-scroll">
            {selectedHours.map(({ time, index: hourIndex }) => (
              <Box className="hour" key={time}>
                <Typography className="hour-time">
                  {new Date(time).toLocaleTimeString([], { hour: "numeric" })}
                </Typography>
                <Typography className="hour-icon">
                  {weather(hourly.weather_code[hourIndex])[1]}
                </Typography>
                <Typography className="hour-temperature">
                  {Math.round(hourly.temperature_2m[hourIndex])}{degree}
                </Typography>
                <Typography className="hour-rain">
                  💧 {hourly.precipitation_probability[hourIndex] ?? 0}%
                </Typography>
              </Box>
            ))}
          </Box>
        </Paper>
      )}

      {!loading && !error && index < 0 && (
        <Paper className="error-card">
          That forecast date could not be found. Please return to the forecast page.
        </Paper>
      )}
    </>
  );
}

function AppLayout() {
  const { dark } = useWeather();
  const navigate = useNavigate();
  const location = useLocation();

  const navValue = location.pathname.startsWith("/forecast")
    ? "/forecast" : "/";

  const theme = createTheme({
    palette: { mode: dark ? "dark" : "light" }
  });

  return (
    <ThemeProvider theme={theme}>
      <Box className={dark ? "app dark" : "app"}>
        <Header />
        <Container maxWidth="md" className="main page-content">
          <Routes>
            <Route path="/" element={<HomePage />} />
            <Route path="/forecast" element={<ForecastPage />} />
            <Route path="/forecast/:date" element={<DayDetailsPage />} />
            <Route path="*" element={<HomePage />} />
          </Routes>
          <Typography className="footer">
            Weather data provided by Open-Meteo
          </Typography>
        </Container>

        <BottomNavigation
          className="bottom-navigation"
          value={navValue}
          onChange={(_, value) => navigate(value)}
          showLabels
        >
          <BottomNavigationAction label="Home" value="/" icon={<HomeIcon />} />
          <BottomNavigationAction label="Forecast" value="/forecast" icon={<CalendarIcon />} />
        </BottomNavigation>
      </Box>
    </ThemeProvider>
  );
}

export default function App() {
  return (
    <BrowserRouter>
      <WeatherProvider>
        <AppLayout />
      </WeatherProvider>
    </BrowserRouter>
  );
}
