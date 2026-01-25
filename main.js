const cityInput = document.getElementById('city-input');
const searchBtn = document.getElementById('search-btn');
const weatherResult = document.getElementById('weather-result');
const themeToggleBtn = document.getElementById('theme-toggle');

searchBtn.addEventListener('click', () => {
    const cityName = cityInput.value.trim();
    if (cityName) {
        searchWeather(cityName);
    } else {
        alert('도시 이름을 입력해주세요.');
    }
});

cityInput.addEventListener('keypress', (event) => {
    if (event.key === 'Enter') {
        searchBtn.click();
    }
});

async function searchWeather(cityName) {
    weatherResult.innerHTML = '<p>날씨 정보를 불러오는 중...</p>';

    try {
        // 1. Get coordinates for the city
        const geoResponse = await fetch(`https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(cityName)}&count=1&language=ko&format=json`);
        const geoData = await geoResponse.json();

        if (!geoData.results || geoData.results.length === 0) {
            throw new Error('도시를 찾을 수 없습니다.');
        }

        const { latitude, longitude, name } = geoData.results[0];

        // 2. Get weather for the coordinates
        const weatherResponse = await fetch(`https://api.open-meteo.com/v1/forecast?latitude=${latitude}&longitude=${longitude}&current_weather=true`);
        const weatherData = await weatherResponse.json();

        displayWeather(name, weatherData);

    } catch (error) {
        weatherResult.innerHTML = `<p style="color: red;">오류: ${error.message}</p>`;
        console.error(error);
    }
}

function displayWeather(cityName, weatherData) {
    const { temperature, weathercode } = weatherData.current_weather;
    const { icon, description } = getWeatherInfo(weathercode);

    weatherResult.innerHTML = `
        <h2>${cityName}</h2>
        <div class="weather-icon">${icon}</div>
        <div class="temperature">${temperature}°C</div>
        <div class="weather-desc">${description}</div>
    `;
}

function getWeatherInfo(weathercode) {
    // WMO Weather interpretation codes
    const codes = {
        0: { description: '맑음', icon: '☀️' },
        1: { description: '대체로 맑음', icon: '🌤️' },
        2: { description: '부분적으로 흐림', icon: '🌥️' },
        3: { description: '흐림', icon: '☁️' },
        45: { description: '안개', icon: '🌫️' },
        48: { description: '성에', icon: '🌫️' },
        51: { description: '이슬비 (약함)', icon: '🌦️' },
        53: { description: '이슬비 (보통)', icon: '🌦️' },
        55: { description: '이슬비 (강함)', icon: '🌦️' },
        56: { description: '얼어붙는 이슬비 (약함)', icon: '🥶' },
        57: { description: '얼어붙는 이슬비 (강함)', icon: '🥶' },
        61: { description: '비 (약함)', icon: '🌧️' },
        63: { description: '비 (보통)', icon: '🌧️' },
        65: { description: '비 (강함)', icon: '🌧️' },
        66: { description: '얼어붙는 비 (약함)', icon: '🥶' },
        67: { description: '얼어붙는 비 (강함)', icon: '🥶' },
        71: { description: '눈 (약함)', icon: '🌨️' },
        77: { description: '눈 (보통)', icon: '🌨️' },
        80: { description: '소나기 (약함)', icon: '🌦️' },
        81: { description: '소나기 (보통)', icon: '🌦️' },
        82: { description: '소나기 (강함)', icon: '🌦️' },
        85: { description: '눈 소나기 (약함)', icon: '🌨️' },
        86: { description: '눈 소나기 (강함)', icon: '🌨️' },
        95: { description: '뇌우', icon: ' thunderstorms' },
        96: { description: '뇌우와 우박 (약함)', icon: '⛈️' },
        99: { description: '뇌우와 우박 (강함)', icon: '⛈️' }
    };
    return codes[weathercode] || { description: '알 수 없음', icon: '🤷' };
}


themeToggleBtn.addEventListener('click', () => {
    document.body.classList.toggle('dark-mode');
    const isDarkMode = document.body.classList.contains('dark-mode');
    themeToggleBtn.textContent = isDarkMode ? '☀️' : '🌙';
    localStorage.setItem('weather_theme', isDarkMode ? 'dark' : 'light');
});

// Initial Setup
function init() {
    const savedTheme = localStorage.getItem('weather_theme');
    if (savedTheme === 'dark') {
        document.body.classList.add('dark-mode');
        themeToggleBtn.textContent = '☀️';
    }
    // Load default weather for a city, e.g., Seoul
    searchWeather('Seoul');
}

init();