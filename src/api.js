

const GEO_API_URL = 'https://geocoding-api.open-meteo.com/v1/search';
const REVERSE_GEO_API_URL = 'https://geocoding-api.open-meteo.com/v1/reverse';
const FORECAST_API_URL = 'https://api.open-meteo.com/v1/forecast';
const AQI_API_URL = 'https://air-quality-api.open-meteo.com/v1/air-quality';


export async function searchCities(query) {
  if (!query || query.trim().length < 2) return [];
  try {
    const response = await fetch(`${GEO_API_URL}?name=${encodeURIComponent(query)}&count=8&language=en&format=json`);
    if (!response.ok) throw new Error('Geocoding API error');
    const data = await response.json();
    return data.results || [];
  } catch (error) {
    console.error('Error fetching city search results:', error);
    return [];
  }
}


export async function reverseGeocode(lat, lon) {
  try {
    const response = await fetch(`${REVERSE_GEO_API_URL}?latitude=${lat}&longitude=${lon}&language=en&format=json`);
    if (!response.ok) throw new Error('Reverse geocoding failed');
    const data = await response.json();
    return data.results?.[0] || null;
  } catch (error) {
    console.error('Error resolving current location:', error);
    return null;
  }
}


export async function fetchWeatherData(lat, lon, useImperial = false) {
  const tempUnit = useImperial ? 'fahrenheit' : 'celsius';
  const windUnit = useImperial ? 'mph' : 'kmh';
  const precipUnit = 'mm'; 

  const forecastUrl = `${FORECAST_API_URL}?latitude=${lat}&longitude=${lon}` +
    `&current=temperature_2m,relative_humidity_2m,apparent_temperature,is_day,precipitation,rain,showers,snowfall,weather_code,wind_speed_10m,wind_direction_10m,wind_gusts_10m` +
    `&hourly=temperature_2m,relative_humidity_2m,apparent_temperature,precipitation_probability,weather_code,uv_index` +
    `&daily=weather_code,temperature_2m_max,temperature_2m_min,apparent_temperature_max,apparent_temperature_min,sunrise,sunset,uv_index_max,precipitation_probability_max` +
    `&timezone=auto&temperature_unit=${tempUnit}&wind_speed_unit=${windUnit}&precipitation_unit=${precipUnit}`;

  const aqiUrl = `${AQI_API_URL}?latitude=${lat}&longitude=${lon}` +
    `&current=pm2_5,pm10,us_aqi&timezone=auto`;

  try {
    const [forecastRes, aqiRes] = await Promise.all([
      fetch(forecastUrl),
      fetch(aqiUrl)
    ]);

    if (!forecastRes.ok) throw new Error('Forecast API failed');
    if (!aqiRes.ok) throw new Error('AQI API failed');

    const forecastData = await forecastRes.json();
    const aqiData = await aqiRes.json();

    return {
      forecast: forecastData,
      aqi: aqiData,
      units: {
        temp: useImperial ? '°F' : '°C',
        wind: useImperial ? 'mph' : 'km/h'
      }
    };
  } catch (error) {
    console.error('Error fetching complete weather data:', error);
    throw error;
  }
}


export function getWMODetails(code, isDay = 1) {
  const mapping = {
    0: { text: 'Clear Sky', state: isDay ? 'clear-day' : 'clear-night' },
    1: { text: 'Mainly Clear', state: isDay ? 'clear-day' : 'clear-night' },
    2: { text: 'Partly Cloudy', state: 'cloudy' },
    3: { text: 'Overcast', state: 'cloudy' },
    45: { text: 'Foggy', state: 'fog' },
    48: { text: 'Depositing Rime Fog', state: 'fog' },
    51: { text: 'Light Drizzle', state: 'rainy' },
    53: { text: 'Moderate Drizzle', state: 'rainy' },
    55: { text: 'Dense Drizzle', state: 'rainy' },
    56: { text: 'Light Freezing Drizzle', state: 'rainy' },
    57: { text: 'Dense Freezing Drizzle', state: 'rainy' },
    61: { text: 'Slight Rain', state: 'rainy' },
    63: { text: 'Moderate Rain', state: 'rainy' },
    65: { text: 'Heavy Rain', state: 'rainy' },
    66: { text: 'Light Freezing Rain', state: 'rainy' },
    67: { text: 'Heavy Freezing Rain', state: 'rainy' },
    71: { text: 'Slight Snowfall', state: 'snowy' },
    73: { text: 'Moderate Snowfall', state: 'snowy' },
    75: { text: 'Heavy Snowfall', state: 'snowy' },
    77: { text: 'Snow Grains', state: 'snowy' },
    80: { text: 'Slight Rain Showers', state: 'rainy' },
    81: { text: 'Moderate Rain Showers', state: 'rainy' },
    82: { text: 'Violent Rain Showers', state: 'rainy' },
    85: { text: 'Slight Snow Showers', state: 'snowy' },
    86: { text: 'Heavy Snow Showers', state: 'snowy' },
    95: { text: 'Thunderstorm', state: 'stormy' },
    96: { text: 'Thunderstorm with Slight Hail', state: 'stormy' },
    99: { text: 'Thunderstorm with Heavy Hail', state: 'stormy' }
  };

  const match = mapping[code] || { text: 'Unknown Weather', state: 'cloudy' };
  return {
    description: match.text,
    state: match.state,
    icon: getWeatherIconSVG(match.state)
  };
}


function getWeatherIconSVG(state) {
  const commonAttrs = 'viewBox="0 0 100 100" width="100%" height="100%" xmlns="http://www.w3.org/2000/svg"';
  
  switch (state) {
    case 'clear-day':
      return `
        <svg ${commonAttrs}>
          <defs>
            <radialGradient id="sun-glow" cx="50%" cy="50%" r="50%">
              <stop offset="0%" stop-color="#fbbf24" stop-opacity="1"/>
              <stop offset="100%" stop-color="#f59e0b" stop-opacity="0.2"/>
            </radialGradient>
          </defs>
          <circle cx="50" cy="50" r="28" fill="url(#sun-glow)" />
          <circle class="svg-sun" cx="50" cy="50" r="18" fill="#fbbf24" stroke="#f59e0b" stroke-width="2"/>
          <g class="svg-sun" style="transform-origin: 50px 50px;">
            <line x1="50" y1="12" x2="50" y2="4" stroke="#fbbf24" stroke-width="4" stroke-linecap="round" />
            <line x1="50" y1="88" x2="50" y2="96" stroke="#fbbf24" stroke-width="4" stroke-linecap="round" />
            <line x1="12" y1="50" x2="4" y2="50" stroke="#fbbf24" stroke-width="4" stroke-linecap="round" />
            <line x1="88" y1="50" x2="96" y2="50" stroke="#fbbf24" stroke-width="4" stroke-linecap="round" />
            <line x1="23" y1="23" x2="17" y2="17" stroke="#fbbf24" stroke-width="4" stroke-linecap="round" />
            <line x1="77" y1="77" x2="83" y2="83" stroke="#fbbf24" stroke-width="4" stroke-linecap="round" />
            <line x1="23" y1="77" x2="17" y2="83" stroke="#fbbf24" stroke-width="4" stroke-linecap="round" />
            <line x1="77" y1="23" x2="83" y2="17" stroke="#fbbf24" stroke-width="4" stroke-linecap="round" />
          </g>
        </svg>
      `;
    case 'clear-night':
      return `
        <svg ${commonAttrs}>
          <path d="M45 25 A 25 25 0 1 0 80 55 A 18 18 0 1 1 45 25 Z" fill="#e2e8f0" stroke="#cbd5e1" stroke-width="1.5" filter="drop-shadow(0 0 4px rgba(226, 232, 240, 0.4))"/>
          <circle cx="75" cy="22" r="1.5" fill="#fff" opacity="0.8">
            <animate attributeName="opacity" values="0.2;1;0.2" dur="2s" repeatCount="indefinite"/>
          </circle>
          <circle cx="28" cy="30" r="1" fill="#fff" opacity="0.6">
            <animate attributeName="opacity" values="0.1;0.9;0.1" dur="3s" repeatCount="indefinite"/>
          </circle>
          <circle cx="35" cy="78" r="2" fill="#fff" opacity="0.9">
            <animate attributeName="opacity" values="0.3;1;0.3" dur="2.5s" repeatCount="indefinite"/>
          </circle>
          <circle cx="82" cy="62" r="1" fill="#fff" opacity="0.5">
            <animate attributeName="opacity" values="0.2;0.8;0.2" dur="3.5s" repeatCount="indefinite"/>
          </circle>
        </svg>
      `;
    case 'cloudy':
      return `
        <svg ${commonAttrs}>
          <!-- Back cloud -->
          <path class="svg-cloud" d="M36 62h28a16 16 0 0 0 10.3-28.2 14 14 0 0 0-25.5-5.3A18 18 0 0 0 20 46a16 16 0 0 0 16 16z" fill="#94a3b8" opacity="0.5" />
          <!-- Front cloud -->
          <path class="svg-cloud" style="animation-delay: 1.5s;" d="M44 70h26a14 14 0 0 0 9.8-24 12 12 0 0 0-21.8-4.5A15 15 0 0 0 30 55a14 14 0 0 0 14 14z" fill="#f1f5f9" stroke="#cbd5e1" stroke-width="1" />
        </svg>
      `;
    case 'rainy':
      return `
        <svg ${commonAttrs}>
          <path class="svg-cloud" d="M40 56h24a12 12 0 0 0 8.4-20.5 10 10 0 0 0-18.2-3.8A13 13 0 0 0 28 43a12 12 0 0 0 12 12z" fill="#64748b" />
          <!-- Rain strokes -->
          <g stroke="#60a5fa" stroke-width="2.5" stroke-linecap="round">
            <line class="svg-rain" x1="38" y1="62" x2="33" y2="76" stroke-dasharray="8 4" />
            <line class="svg-rain" style="animation-delay: 0.3s;" x1="50" y1="62" x2="45" y2="76" stroke-dasharray="8 4" />
            <line class="svg-rain" style="animation-delay: 0.6s;" x1="62" y1="62" x2="57" y2="76" stroke-dasharray="8 4" />
          </g>
        </svg>
      `;
    case 'stormy':
      return `
        <svg ${commonAttrs}>
          <path class="svg-cloud" d="M40 56h24a12 12 0 0 0 8.4-20.5 10 10 0 0 0-18.2-3.8A13 13 0 0 0 28 43a12 12 0 0 0 12 12z" fill="#334155" />
          <!-- Lightning Bolt -->
          <path d="M48 56 L40 68 L48 68 L42 82 L58 66 L50 66 Z" fill="#fbbf24" stroke="#f59e0b" stroke-width="1">
            <animate attributeName="opacity" values="0.2;1;0.2;1;0.2;0.2;1;0.2" dur="3s" repeatCount="indefinite"/>
          </path>
          <!-- Rain -->
          <g stroke="#3b82f6" stroke-width="2" stroke-linecap="round">
            <line class="svg-rain" x1="33" y1="62" x2="28" y2="74" stroke-dasharray="6 3" />
            <line class="svg-rain" style="animation-delay: 0.5s;" x1="64" y1="62" x2="59" y2="74" stroke-dasharray="6 3" />
          </g>
        </svg>
      `;
    case 'snowy':
      return `
        <svg ${commonAttrs}>
          <path class="svg-cloud" d="M40 56h24a12 12 0 0 0 8.4-20.5 10 10 0 0 0-18.2-3.8A13 13 0 0 0 28 43a12 12 0 0 0 12 12z" fill="#94a3b8" opacity="0.8" />
          <!-- Falling snow circles -->
          <g fill="#e0f2fe">
            <circle cx="38" cy="66" r="2.5">
              <animate attributeName="translateY" from="0" to="20" dur="2s" repeatCount="indefinite"/>
              <animate attributeName="opacity" values="1;0" dur="2s" repeatCount="indefinite"/>
            </circle>
            <circle cx="50" cy="72" r="3">
              <animate attributeName="translateY" from="-5" to="15" dur="2.5s" repeatCount="indefinite"/>
              <animate attributeName="opacity" values="1;0" dur="2.5s" repeatCount="indefinite"/>
            </circle>
            <circle cx="62" cy="65" r="2">
              <animate attributeName="translateY" from="2" to="22" dur="1.8s" repeatCount="indefinite"/>
              <animate attributeName="opacity" values="1;0" dur="1.8s" repeatCount="indefinite"/>
            </circle>
          </g>
        </svg>
      `;
    case 'fog':
      return `
        <svg ${commonAttrs}>
          <path class="svg-cloud" d="M40 50h24a12 12 0 0 0 8.4-20.5 10 10 0 0 0-18.2-3.8A13 13 0 0 0 28 37a12 12 0 0 0 12 12z" fill="#94a3b8" opacity="0.6" />
          <!-- Fog lines -->
          <g stroke="#e2e8f0" stroke-width="3.5" stroke-linecap="round" opacity="0.8">
            <line x1="24" y1="60" x2="76" y2="60">
              <animate attributeName="x1" values="24;20;24" dur="4s" repeatCount="indefinite"/>
              <animate attributeName="x2" values="76;80;76" dur="4s" repeatCount="indefinite"/>
            </line>
            <line x1="30" y1="68" x2="70" y2="68">
              <animate attributeName="x1" values="30;34;30" dur="3s" repeatCount="indefinite"/>
              <animate attributeName="x2" values="70;66;70" dur="3s" repeatCount="indefinite"/>
            </line>
            <line x1="20" y1="76" x2="80" y2="76">
              <animate attributeName="x1" values="20;16;20" dur="5s" repeatCount="indefinite"/>
              <animate attributeName="x2" values="80;84;80" dur="5s" repeatCount="indefinite"/>
            </line>
          </g>
        </svg>
      `;
    default:
      return getWeatherIconSVG('cloudy');
  }
}
