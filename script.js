const clock = document.querySelector("#clock");
const citySelect = document.querySelector("#city");
const loadButton = document.querySelector("#loadWeather");

const message = document.querySelector("#message");
const weather = document.querySelector("#weather");

const cityName = document.querySelector("#cityName");
const description = document.querySelector('#description');
const temperature = document.querySelector('#temperature');
const feelsLike = document.querySelector('#feelsLike');
const humidity = document.querySelector('#humidity');
const wind = document.querySelector('#wind');

const searchInput = document.querySelector("#search");

const citiesList = document.querySelector("#citiesList");

const forecast = document.querySelector("#forecast");

const searchInputs = [
    document.querySelector("#search1"),
    document.querySelector("#search2"),
    document.querySelector("#search3")
];

const citiesLists = [
    document.querySelector("#citiesList1"),
    document.querySelector("#citiesList2"),
    document.querySelector("#citiesList3")
];

const compareButton = document.querySelector("#compare");
const compareResult = document.querySelector("#compareResult");

const cityResults = [[], [], []];

let cities = [];

// const cities = [{
//     name: "Москва",
//     latitude:55.752,
//     longitude: 37.6178
//     },
//     {
//     name: "Владикавказ",
//     latitude:43.041,
//     longitude:44.6699
//     },
//     {
//     name: "Санкт-Петербург",
//     latitude:59.9386,
//     longitude:30.3141
//     },
// ]

async function findCity(name) {
    const params = new URLSearchParams({
        name: name,
        count: 5,
        language: "ru"
    }) ;

    const response = await fetch("https://geocoding-api.open-meteo.com/v1/search?" + params);

    const data = await response.json();

    return data.results || [];
}

let compareTimer;

searchInputs.forEach((input, index) => {
    input.addEventListener("input", function () {
        clearTimeout(compareTimer);

        const name = input.value;

        if (name.length < 3) {
            cityResults[index] = [];
            renderCitiesList(index);
            return;
        }

        compareTimer = setTimeout(async function () {
            const result = await findCity(name);

            if (input.value !== name) {
                return;
            }

            cityResults[index] = result;
            renderCitiesList(index);
        }, 500);
    });
});

function renderCitiesList(index) {
    const list = citiesLists[index];
    list.innerHTML = "";

    cityResults[index].forEach((city) => {
        const option = document.createElement("option");
        option.value = city.name;
        list.append(option);
    });
}

let timer;

searchInput.addEventListener("input", function(){
    clearTimeout(timer);

    const name = searchInput.value;

    if (name.length < 3){
        cities = [];
        renderCities();
        return;
    }

    timer = setTimeout(async function(){
        const result = await findCity(name);

        if(searchInput.value !== name){
            return;
        }
        
        cities = result;

        renderCities();

        if(cities.length === 0){
            message.textContent = "Город не найден";
        }
    }, 500);
})

const weatherCodes = {
  0: "Ясное небо",
  1: "Преимущественно ясно",
  2: "Переменная облачность",
  3: "Пасмурно",
  45: "Туман",
  48: "Изморозь",
  51: "Слабая морось",
  53: "Умеренная морось",
  55: "Сильная морось",
  56: "Слабая ледяная морось",
  57: "Сильная ледяная морось",
  61: "Небольшой дождь",
  63: "Умеренный дождь",
  65: "Сильный дождь",
  66: "Слабый ледяной дождь",
  67: "Сильный ледяной дождь",
  71: "Небольшой снегопад",
  73: "Умеренный снегопад",
  75: "Сильный снегопад",
  77: "Снежные зерна",
  80: "Небольшой ливень",
  81: "Умеренный ливень",
  82: "Сильный ливень",
  85: "Небольшой ливневый снегопад",
  86: "Сильный ливневый снегопад",
  95: "Гроза",
  96: "Гроза с небольшим градом",
  99: "Гроза с сильным градом"
};

async function loadWeather(){
    const city = cities.find(city => city.name === searchInput.value);

    message.textContent = "";

    const data = await getWeatherAPI(city.latitude, city.longitude);
    renderWeather(city, data.current);

    renderForecast(data.daily);
   
}

loadButton.addEventListener("click", loadWeather);

function renderCities(){
    citiesList.innerHTML = "";
    cities.forEach((city)=>{
        const option = document.createElement("option");

        option.value = city.name;

       citiesList.append(option);
    })
}

renderCities();

function updateClock(){
    const now = new Date();

    clock.textContent = now.toLocaleString("ru-RU");
}

updateClock();

setInterval(updateClock, 1000);

async function getWeatherAPI(latitude, longitude){
    const params = new URLSearchParams({
        latitude: latitude,
        longitude: longitude,
        current:[
            "temperature_2m",
            "relative_humidity_2m",
            "apparent_temperature",
            "wind_speed_10m",
            "weather_code"
        ].join(","),

        daily: [
            "temperature_2m_min",
            "temperature_2m_max",
            "weather_code",
            "precipitation_probability_max",
            "sunrise",
            "sunset",
            "precipitation_sum",
            "wind_gusts_10m_max"
        ].join(","),

        timezone: "auto",
        forecast_days: 7,
        wind_speed_unit: "ms"


    });

    const url = "https://api.open-meteo.com/v1/forecast?" + params;

    const response = await fetch(url);

    const data = await response.json();

    data.daily.time.forEach ((date, index) =>{
        console.log(date);
        console.log((data.daily.temperature_2m_max[index]))
        console.log((data.daily.temperature_2m_min[index]))
        console.log(weatherCodes[data.daily.weather_code[index]])
    })

    return data;
}

function scoreWind(gustMs) {
    if (gustMs <= 4) return 10;
    if (gustMs <= 6) return 7;
    if (gustMs <= 8) return 4;
    return 0;
}

function scorePrecip(precipMm) {
    if (precipMm === 0) return 10;
    if (precipMm <= 0.5) return 7;
    if (precipMm <= 2) return 3;
    return 0;
}

function scoreFog(weatherCode) {
    if (weatherCode === 45 || weatherCode === 48) return 0;
    return 10;
}

function calcTotalScore(gust, precip, weatherCode) {
    return 0.45 * scoreWind(gust)
         + 0.35 * scorePrecip(precip)
         + 0.20 * scoreFog(weatherCode);
}

function renderComparisonTable(results) {
    const table = document.createElement("table");

    const header = document.createElement("tr");
    ["Город", "Дата", "Порывы (м/с)", "Осадки (мм)", "Погода", "Балл ветра", "Балл осадков", "Балл тумана", "Итого"].forEach((title) => {
        const th = document.createElement("th");
        th.textContent = title;
        header.append(th);
    });
    table.append(header);

    results.forEach((r) => {
        const row = document.createElement("tr");
        const cells = [
            r.city,
            formatDate(r.date),
            r.gust,
            r.precip,
            weatherCodes[r.weatherCode],
            r.windScore,
            r.precipScore,
            r.fogScore,
            r.score.toFixed(2)
        ];
        cells.forEach((value) => {
            const td = document.createElement("td");
            td.textContent = value;
            row.append(td);
        });
        table.append(row);
    });

    compareResult.append(table);
}

function renderRecommendation(best) {
    const p = document.createElement("p");
    p.textContent = "Рекомендация: " + best.city + ", " + formatDate(best.date)
    + ". Порывы ветра " + best.gust + " м/с, осадки " + best.precip
    + " мм, Погода: " + weatherCodes[best.weatherCode] + ", Балл " + best.score.toFixed(2)
    + "/10 — лучшие условия для полёта на воздушном.";
    compareResult.append(p);
}

function renderWeather(city, data){
    weather.hidden = false;

    cityName.textContent = city.name;

    temperature.textContent = "Температура: " + data.temperature_2m + "°C";
    feelsLike.textContent = "Ощущается как: " + data.apparent_temperature + "°C";
    humidity.textContent = "Влажность: " + data.relative_humidity_2m + "%";
    wind.textContent = "Скорость ветра: " + data.wind_speed_10m + " m/s";
    description.textContent = "Погода: " + weatherCodes[data.weather_code];
}

function renderForecast(daily){
    forecast.innerHTML = "";
    daily.time.forEach((date, index)=>{
        const card = document.createElement("div");
        const day = document.createElement("h3");
        day.textContent = formatDate(date);
        const max = document.createElement('p');

        max.textContent = "Максимум " + daily.temperature_2m_max[index];

        const min = document.createElement('p');

        min.textContent = "Минимум " + daily.temperature_2m_min[index];

        const info = document.createElement('p');

        info.textContent = weatherCodes[daily.weather_code[index]];

        const prec = document.createElement('p');

        prec.textContent = "Вероятность осадков " + daily.precipitation_probability_max[index]+"%";

        card.append(day, max, min, info, prec);

        forecast.append(card);


    })
}

function formatDate(date){
        const day = new Date(date + "T00:00:00");

        return day.toLocaleDateString("ru-RU",{
            weekday: "long",
            day:"numeric",
            month:"long"
        })
    }

// loadWeather();


compareButton.addEventListener("click", async function () {
    const chosen = [];

    for (let i = 0; i < 3; i++) {
        const city = cityResults[i].find(c => c.name === searchInputs[i].value);

        if (!city) {
            message.textContent = `Город ${i + 1} не найден`;
            return;
        }

        chosen.push(city);
    }

    message.textContent = "Загрузка...";
    compareResult.innerHTML = "";

    const results = [];

    for (const city of chosen) {
        const data = await getWeatherAPI(city.latitude, city.longitude);
        const daily = data.daily;

        daily.time.forEach((date, i) => {
            const gust = daily.wind_gusts_10m_max[i];
            const precip = daily.precipitation_sum[i];
            const weatherCode = daily.weather_code[i];

            results.push({
                city: city.name,
                date: date,
                gust: gust,
                precip: precip,
                weatherCode: weatherCode,
                windScore: scoreWind(gust),
                precipScore: scorePrecip(precip),               
                fogScore: scoreFog(weatherCode),
                score: calcTotalScore(gust, precip, weatherCode)
            });
        });
    }

    results.sort((a, b) => b.score - a.score);

    renderComparisonTable(results);
    renderRecommendation(results[0]);

    message.textContent = "";
});