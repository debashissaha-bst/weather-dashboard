import './style.css';
import { searchCities, reverseGeocode, fetchWeatherData, getWMODetails } from './api.js';
import { initThemeEngine, setWeatherTheme } from './theme.js';
import { renderHourlyChart } from './charts.js';


let currentLocation = null;
let currentWeatherData = null;
let useImperial = false;
let favorites = [];


const searchInput = document.getElementById('search-input');
const suggestionsBox = document.getElementById('suggestions-box');
const clearSearchBtn = document.getElementById('clear-search-btn');
const favoritesToggleBtn = document.getElementById('favorites-toggle-btn');
const favoritesBadge = document.getElementById('favorites-badge');
const favoritesDrawer = document.getElementById('favorites-drawer');
const closeDrawerBtn = document.getElementById('close-drawer-btn');
const locationBtn = document.getElementById('location-btn');
const locationStatus = document.getElementById('location-status');
const favoritesList = document.getElementById('favorites-list');
const unitCBtn = document.getElementById('unit-c');
const unitFBtn = document.getElementById('unit-f');
const mainDashboard = document.getElementById('main-dashboard');
const welcomeScreen = document.getElementById('welcome-screen');
const addFavoriteBtn = document.getElementById('add-favorite-btn');


const suggestedCityBtns = document.querySelectorAll('.suggested-city-btn');


function init() {
  
  loadFavorites();

  function showLocationStatus(message, isError = false) {
    if (!locationStatus) return;
    locationStatus.textContent = message;
    locationStatus.classList.toggle('error', isError);
  }

  
  initThemeEngine();
  setWeatherTheme('clear-day');

  
  let searchTimeout = null;
  searchInput.addEventListener('input', (e) => {
    const val = e.target.value;
    clearSearchBtn.style.display = val ? 'block' : 'none';
    
    clearTimeout(searchTimeout);
    if (val.trim().length >= 2) {
      searchTimeout = setTimeout(async () => {
        const results = await searchCities(val);
        renderSuggestions(results);
      }, 200);
    } else {
      suggestionsBox.style.display = 'none';
    }
  });

  
  clearSearchBtn.addEventListener('click', () => {
    searchInput.value = '';
    searchInput.focus();
    clearSearchBtn.style.display = 'none';
    suggestionsBox.style.display = 'none';
  });

  
  searchInput.addEventListener('focus', () => {
    if (searchInput.value.trim().length >= 2 && suggestionsBox.children.length > 0) {
      suggestionsBox.style.display = 'block';
    }
  });

  
  document.addEventListener('click', (e) => {
    if (!searchInput.contains(e.target) && !suggestionsBox.contains(e.target)) {
      suggestionsBox.style.display = 'none';
    }
  });

  
  unitCBtn.addEventListener('click', () => {
    if (useImperial) {
      useImperial = false;
      unitCBtn.classList.add('active');
      unitFBtn.classList.remove('active');
      if (currentLocation) refreshWeather();
    }
  });

  unitFBtn.addEventListener('click', () => {
    if (!useImperial) {
      useImperial = true;
      unitFBtn.classList.add('active');
      unitCBtn.classList.remove('active');
      if (currentLocation) refreshWeather();
    }
  });

  
  favoritesToggleBtn.addEventListener('click', () => {
    favoritesDrawer.classList.add('open');
  });

  closeDrawerBtn.addEventListener('click', () => {
    favoritesDrawer.classList.remove('open');
  });

  
  addFavoriteBtn.addEventListener('click', () => {
    toggleFavoriteCurrent();
  });

  locationBtn.addEventListener('click', async () => {
    if (!navigator.geolocation) {
      showLocationStatus('Geolocation is not supported in this browser.', true);
      return;
    }

    locationBtn.disabled = true;
    locationBtn.classList.add('active');
    showLocationStatus('Getting your location…');

    navigator.geolocation.getCurrentPosition(
      async (position) => {
        try {
          const place = await reverseGeocode(position.coords.latitude, position.coords.longitude);
          const city = {
            name: place?.name || 'Your Location',
            country: place?.country || '',
            admin1: place?.admin1 || '',
            latitude: position.coords.latitude,
            longitude: position.coords.longitude
          };

          searchInput.value = city.name;
          clearSearchBtn.style.display = 'block';
          currentLocation = city;
          showLocationStatus(`Showing weather for ${city.name}`);
          await selectLocation(city);
        } catch (error) {
          showLocationStatus('Unable to load your current location right now.', true);
          console.error(error);
        } finally {
          locationBtn.disabled = false;
          locationBtn.classList.remove('active');
        }
      },
      (error) => {
        let message = 'Location access was denied.';
        if (error.code === 2) {
          message = 'Your position is currently unavailable.';
        } else if (error.code === 3) {
          message = 'Location request timed out.';
        }
        showLocationStatus(message, true);
        locationBtn.disabled = false;
        locationBtn.classList.remove('active');
      },
      { enableHighAccuracy: true, timeout: 10000, maximumAge: 600000 }
    );
  });

  
  suggestedCityBtns.forEach(btn => {
    btn.addEventListener('click', async () => {
      const city = btn.dataset.city;
      searchInput.value = city;
      clearSearchBtn.style.display = 'block';
      
      const results = await searchCities(city);
      if (results && results.length > 0) {
        
        selectLocation(results[0]);
      }
    });
  });
}


function renderSuggestions(cities) {
  suggestionsBox.innerHTML = '';
  if (cities.length === 0) {
    suggestionsBox.style.display = 'none';
    return;
  }

  cities.forEach(city => {
    const item = document.createElement('div');
    item.className = 'suggestion-item';
    
    const admin = [city.admin1, city.country].filter(Boolean).join(', ');
    const latLon = `${city.latitude.toFixed(2)}°, ${city.longitude.toFixed(2)}°`;

    item.innerHTML = `
      <div class="suggestion-info">
        <span class="suggestion-city">${city.name}</span>
        <span class="suggestion-admin">${admin}</span>
      </div>
      <span class="suggestion-coords">${latLon}</span>
    `;

    item.addEventListener('click', () => {
      selectLocation(city);
    });

    suggestionsBox.appendChild(item);
  });

  suggestionsBox.style.display = 'block';
}


async function selectLocation(city) {
  suggestionsBox.style.display = 'none';
  currentLocation = {
    name: city.name,
    country: city.country,
    admin1: city.admin1,
    latitude: city.latitude,
    longitude: city.longitude
  };
  
  await refreshWeather();
  
  
  welcomeScreen.style.display = 'none';
  mainDashboard.style.display = 'grid';
  
  
  mainDashboard.classList.remove('weather-animate-in');
  void mainDashboard.offsetWidth; 
  mainDashboard.classList.add('weather-animate-in');
}


async function refreshWeather() {
  if (!currentLocation) return;
  
  
  document.getElementById('city-name').textContent = 'Fetching weather...';
  
  try {
    const data = await fetchWeatherData(currentLocation.latitude, currentLocation.longitude, useImperial);
    currentWeatherData = data;
    renderDashboard();
  } catch (error) {
    document.getElementById('city-name').textContent = 'Error Loading Weather';
    console.error(error);
  }
}


function renderDashboard() {
  const current = currentWeatherData.forecast.current;
  const hourly = currentWeatherData.forecast.hourly;
  const daily = currentWeatherData.forecast.daily;
  const aqiCurrent = currentWeatherData.aqi.current;
  const wmo = getWMODetails(current.weather_code, current.is_day);

  
  setWeatherTheme(wmo.state);

  
  document.getElementById('city-name').textContent = currentLocation.name;
  const adminString = [currentLocation.admin1, currentLocation.country].filter(Boolean).join(', ');
  document.getElementById('city-country').textContent = adminString;
  document.getElementById('hero-temp').textContent = Math.round(current.temperature_2m);
  document.getElementById('hero-desc').textContent = wmo.description;
  document.getElementById('hero-weather-icon').innerHTML = wmo.icon;

  
  const todayHigh = Math.round(daily.temperature_2m_max[0]);
  const todayLow = Math.round(daily.temperature_2m_min[0]);
  document.getElementById('hero-high').textContent = `${todayHigh}°`;
  document.getElementById('hero-low').textContent = `${todayLow}°`;

  
  const now = new Date();
  const timeString = now.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  document.getElementById('last-updated-time').textContent = `Last updated: ${timeString}`;

  
  const isFav = isCurrentFavorite();
  if (isFav) {
    addFavoriteBtn.classList.add('active');
  } else {
    addFavoriteBtn.classList.remove('active');
  }

  
  renderHourlyForecast(hourly);

  
  renderDailyForecast(daily);

  
  renderAirQuality(aqiCurrent);
  renderWind(current);
  renderSunTimes(current, daily);
  renderHumidity(current);
  renderUVIndex(current);
  renderPrecipitation(current);
}


function renderHourlyForecast(hourly) {
  const container = document.getElementById('hourly-list');
  container.innerHTML = '';
  
  const formattedHourly = [];
  
  
  for (let i = 0; i < 24; i++) {
    const timeRaw = new Date(hourly.time[i]);
    const hours = timeRaw.getHours();
    const ampm = hours >= 12 ? 'PM' : 'AM';
    const hour12 = hours % 12 || 12;
    const timeFormatted = `${hour12} ${ampm}`;
    
    const temp = hourly.temperature_2m[i];
    const pop = hourly.precipitation_probability[i];
    const code = hourly.weather_code[i];
    const wmo = getWMODetails(code, 1); 

    formattedHourly.push({
      time: timeFormatted,
      temp: temp,
      pop: pop
    });

    const card = document.createElement('div');
    card.className = 'hourly-item';
    card.innerHTML = `
      <span class="hourly-time">${timeFormatted}</span>
      <div class="hourly-icon">${wmo.icon}</div>
      <span class="hourly-temp">${Math.round(temp)}°</span>
      <span class="hourly-pop" style="visibility: ${pop > 0 ? 'visible' : 'hidden'}">${pop}%</span>
    `;
    container.appendChild(card);
  }

  
  const svg = document.getElementById('hourly-chart');
  renderHourlyChart(svg, formattedHourly, currentWeatherData.units.temp);
}


function renderDailyForecast(daily) {
  const container = document.getElementById('daily-list');
  container.innerHTML = '';

  
  const allMins = daily.temperature_2m_min;
  const allMaxs = daily.temperature_2m_max;
  const absoluteMin = Math.min(...allMins);
  const absoluteMax = Math.max(...allMaxs);
  const totalRange = absoluteMax - absoluteMin || 1;

  for (let i = 0; i < 7; i++) {
    const timeRaw = new Date(daily.time[i]);
    let dayName = timeRaw.toLocaleDateString('en-US', { weekday: 'long' });
    
    
    if (i === 0) dayName = 'Today';

    const maxTemp = daily.temperature_2m_max[i];
    const minTemp = daily.temperature_2m_min[i];
    const pop = daily.precipitation_probability_max[i];
    const code = daily.weather_code[i];
    const wmo = getWMODetails(code, 1);

    
    const offsetLeft = ((minTemp - absoluteMin) / totalRange) * 100;
    const barWidth = ((maxTemp - minTemp) / totalRange) * 100;

    const row = document.createElement('div');
    row.className = 'daily-row';
    row.innerHTML = `
      <span class="daily-day">${dayName}</span>
      <div class="daily-icon">${wmo.icon}</div>
      <span class="daily-pop" style="opacity: ${pop > 0 ? 1 : 0}">${pop}%</span>
      <div class="daily-range-bar-container">
        <div class="daily-range-bar" style="left: ${offsetLeft}%; width: ${barWidth}%;"></div>
      </div>
      <div class="daily-temps">
        <span class="daily-min">${Math.round(minTemp)}°</span>
        <span class="daily-max">${Math.round(maxTemp)}°</span>
      </div>
    `;
    container.appendChild(row);
  }
}


function renderAirQuality(aqi) {
  const score = Math.round(aqi.us_aqi);
  document.getElementById('aqi-value').textContent = score;

  const statusEl = document.getElementById('aqi-status');
  const descEl = document.getElementById('aqi-desc');
  const fillEl = document.getElementById('aqi-gauge-fill');

  let statusText = 'Good';
  let descText = 'PM2.5 is healthy. Air quality is ideal for outdoor activities.';
  let scoreClass = '#4ade80'; 
  let fillPercent = Math.min(100, (score / 300) * 100);

  if (score > 300) {
    statusText = 'Hazardous';
    descText = 'Extreme risk. Avoid all outdoor exposures and keep windows closed.';
    scoreClass = '#b91c1c';
  } else if (score > 200) {
    statusText = 'Very Unhealthy';
    descText = 'Health warnings of emergency conditions. Entire population is likely affected.';
    scoreClass = '#a855f7';
  } else if (score > 150) {
    statusText = 'Unhealthy';
    descText = 'Everyone may begin to experience adverse effects. Restrict active outdoor time.';
    scoreClass = '#ef4444';
  } else if (score > 100) {
    statusText = 'Sensitive Groups';
    descText = 'Members of sensitive groups may experience health effects. Restrict exertion.';
    scoreClass = '#fb923c';
  } else if (score > 50) {
    statusText = 'Moderate';
    descText = 'Acceptable air quality. Extremely sensitive people should consider reducing exertion.';
    scoreClass = '#facc15';
  }

  statusEl.textContent = statusText;
  statusEl.style.color = scoreClass;
  statusEl.style.borderColor = `${scoreClass}33`;
  statusEl.style.backgroundColor = `${scoreClass}1a`;
  descEl.textContent = descText;
  fillEl.style.width = `${fillPercent}%`;
}


function renderWind(current) {
  const speed = Math.round(current.wind_speed_10m);
  const gusts = Math.round(current.wind_gusts_10m);
  const dirDegrees = current.wind_direction_10m;
  const unit = currentWeatherData.units.wind;

  document.getElementById('wind-val').textContent = speed;
  document.getElementById('wind-gust-val').textContent = gusts;
  
  
  document.querySelectorAll('.wind-unit').forEach(el => {
    el.textContent = unit;
  });

  
  const needle = document.getElementById('wind-needle');
  needle.style.transform = `translateX(-50%) rotate(${dirDegrees}deg)`;

  
  let dirText = 'North';
  const cardinals = [
    'North', 'North-East', 'East', 'South-East',
    'South', 'South-West', 'West', 'North-West', 'North'
  ];
  const idx = Math.round((dirDegrees % 360) / 45);
  dirText = cardinals[idx];
  document.getElementById('wind-direction-txt').textContent = dirText;
}


function renderSunTimes(current, daily) {
  
  const sunriseRaw = new Date(daily.sunrise[0]);
  const sunsetRaw = new Date(daily.sunset[0]);

  const riseFormatted = sunriseRaw.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', hour12: false });
  const setFormatted = sunsetRaw.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', hour12: false });

  document.getElementById('sunrise-time').textContent = riseFormatted;
  document.getElementById('sunset-time').textContent = setFormatted;

  const now = new Date();
  const nowMs = now.getTime();
  const riseMs = sunriseRaw.getTime();
  const setMs = sunsetRaw.getTime();

  let progress = 0;
  let countdownTxt = '';

  if (nowMs < riseMs) {
    
    const diffHours = ((riseMs - nowMs) / (1000 * 60 * 60)).toFixed(1);
    countdownTxt = `${diffHours}h until Sunrise`;
    progress = 0;
  } else if (nowMs > setMs) {
    
    const tomorrowSunrise = new Date(daily.sunrise[1] || (riseMs + 24*60*60*1000));
    const diffHours = ((tomorrowSunrise.getTime() - nowMs) / (1000 * 60 * 60)).toFixed(1);
    countdownTxt = `${diffHours}h until Sunrise`;
    progress = 1;
  } else {
    
    const diffHours = ((setMs - nowMs) / (1000 * 60 * 60)).toFixed(1);
    countdownTxt = `${diffHours}h of daylight left (Sunset at ${setFormatted})`;
    progress = (nowMs - riseMs) / (setMs - riseMs);
  }

  document.getElementById('sun-countdown-txt').textContent = countdownTxt;

  
  const maxDash = 283; 
  const dashOffset = maxDash - (progress * maxDash);
  const arcProgress = document.getElementById('sun-arc-progress');
  arcProgress.setAttribute('stroke-dashoffset', dashOffset);

  
  const theta = Math.PI - (progress * Math.PI); 
  const cx = 100 + Math.cos(theta) * 90;
  const cy = 90 - Math.sin(theta) * 90;
  
  const dot = document.getElementById('sun-position-dot');
  dot.setAttribute('cx', cx);
  dot.setAttribute('cy', cy);
}


function renderHumidity(current) {
  const hum = Math.round(current.relative_humidity_2m);
  document.getElementById('humidity-val').textContent = `${hum}%`;

  
  const maxOffset = 251.2;
  const fill = document.getElementById('humidity-gauge-fill');
  fill.setAttribute('stroke-dashoffset', maxOffset - (hum / 100) * maxOffset);

  
  
  const temp = current.temperature_2m;
  const dewPoint = temp - ((100 - hum) / 5);
  document.getElementById('humidity-desc').textContent = `The dew point is ${Math.round(dewPoint)}° right now.`;
}


function renderUVIndex(current) {
  
  const hourly = currentWeatherData.forecast.hourly;
  
  
  const now = new Date();
  const currentHour = now.getHours();
  
  const uvIndex = Math.max(0, Math.round(hourly.uv_index[currentHour] || 0));
  document.getElementById('uv-val').textContent = uvIndex;

  
  let level = 'Low';
  let descText = 'No protection required. You can safely enjoy outdoors.';
  
  if (uvIndex >= 11) {
    level = 'Extreme';
    descText = 'Unprotected skin/eyes can burn in minutes. Wear sunscreen & sunglasses.';
  } else if (uvIndex >= 8) {
    level = 'Very High';
    descText = 'Extra precautions required. Wear protective clothing, hat, SPF.';
  } else if (uvIndex >= 6) {
    level = 'High';
    descText = 'Reduction of outdoor time recommended between 10am-4pm. Seek shade.';
  } else if (uvIndex >= 3) {
    level = 'Moderate';
    descText = 'Apply sunblock if outdoors. Seek shade during midday peak.';
  }

  document.getElementById('uv-level').textContent = level;
  document.getElementById('uv-desc').textContent = descText;

  
  const dots = document.getElementById('uv-dots').children;
  for (let i = 0; i < dots.length; i++) {
    if (i < uvIndex) {
      dots[i].classList.add('active');
    } else {
      dots[i].classList.remove('active');
    }
  }
}


function renderPrecipitation(current) {
  const amount = current.precipitation || 0;
  document.getElementById('precip-val').textContent = `${amount.toFixed(1)} mm`;

  let desc = 'No rainfall expected in the next few hours.';
  if (amount > 5) {
    desc = 'Heavy rain is ongoing. Remember to carry an umbrella and drive safely.';
  } else if (amount > 1) {
    desc = 'Moderate showers. Indoor plans or light weather jackets suggested.';
  } else if (amount > 0) {
    desc = 'Light drizzle. Damp roads but conditions are expected to clear soon.';
  }
  document.getElementById('precip-desc').textContent = desc;
}


function loadFavorites() {
  const local = localStorage.getItem('skyflow_favorites');
  if (local) {
    try {
      favorites = JSON.parse(local);
    } catch (e) {
      favorites = [];
    }
  }
  updateFavoritesUI();
}

function saveFavorites() {
  localStorage.setItem('weatherpulse_favorites', JSON.stringify(favorites));
  updateFavoritesUI();
}


function toggleFavoriteCurrent() {
  if (!currentLocation) return;
  const isFav = isCurrentFavorite();
  
  if (isFav) {
    favorites = favorites.filter(f => f.latitude !== currentLocation.latitude || f.longitude !== currentLocation.longitude);
  } else {
    favorites.push({ ...currentLocation });
  }
  saveFavorites();
  
  
  renderDashboard();
}

function isCurrentFavorite() {
  if (!currentLocation) return false;
  return favorites.some(f => f.latitude === currentLocation.latitude && f.longitude === currentLocation.longitude);
}


function updateFavoritesUI() {
  favoritesBadge.textContent = favorites.length;
  favoritesList.innerHTML = '';
  
  if (favorites.length === 0) {
    favoritesList.innerHTML = '<div class="empty-favorites-msg">No saved locations yet. Search a city and click the bookmark icon!</div>';
    return;
  }

  favorites.forEach(fav => {
    const card = document.createElement('div');
    card.className = 'favorite-item';
    
    const admin = [fav.admin1, fav.country].filter(Boolean).join(', ');

    card.innerHTML = `
      <div class="favorite-item-left">
        <span class="favorite-item-name">${fav.name}</span>
        <span class="favorite-item-country">${admin}</span>
      </div>
      <div class="favorite-item-right">
        <!-- We will load cached or static default text, but user can tap to jump -->
        <button class="remove-favorite-btn" data-lat="${fav.latitude}" data-lon="${fav.longitude}">&times;</button>
      </div>
    `;

    
    card.addEventListener('click', (e) => {
      
      if (e.target.classList.contains('remove-favorite-btn')) return;
      selectLocation(fav);
      favoritesDrawer.classList.remove('open');
    });

    
    const removeBtn = card.querySelector('.remove-favorite-btn');
    removeBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      favorites = favorites.filter(f => f.latitude !== fav.latitude || f.longitude !== fav.longitude);
      saveFavorites();
      if (currentLocation && currentLocation.latitude === fav.latitude && currentLocation.longitude === fav.longitude) {
        renderDashboard();
      }
    });

    favoritesList.appendChild(card);
  });
}


window.addEventListener('DOMContentLoaded', () => {
  init();
});
