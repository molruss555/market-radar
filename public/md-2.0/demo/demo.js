"use strict";

let language = "ru";
let currentPage = "today";
let allNewsVisible = false;
let allStocksVisible = false;
let watchItems = [];

const translations = {
    ru: {
        today: "Сегодня",
        upcoming: "Предстоит",
        categories: "Категории",
        watch: "Моё направление",
        archive: "Архив",
        settings: "Настройки",
        topStocks: "TOP-10 акций",
        mainNews: "Главные новости",
        company: "Компания",
        companies: "Компании — 100",
        price: "Цена",
        change: "Изменение",
        showStocks: "Показать ещё 5",
        hideStocks: "Скрыть 5",
        showNews: "Показать ещё 20 новостей",
        hideNews: "Скрыть 20 новостей",
        open: "Открыто",
        closed: "Закрыто",
        nextOpen: "До открытия",
        nextClose: "До закрытия",
        calendar: "Биржевой календарь",
        add: "Добавить",
        remove: "Удалить",
        watchDescription:
            "Добавьте компанию, страну, отрасль или событие.",
        personalNews: "Персональная лента",
        watchPlaceholder: "Например: NVIDIA, США, нефть",
        searchPlaceholder: "Поиск компании или тикера",
        noNews: "Нет событий по выбранному направлению.",
        emptyArchive: "Нет событий за выбранную дату.",
        language: "Язык",
        notifications: "Уведомления",
        frequency: "Частота обновления",
        importantOnly: "Только главные новости",
        watchNotifications: "Моё направление",
        timezone: "Часовой пояс",
        version: "Версия",
        sources: "Источники",
        reset: "Сбросить настройки",
        event: "Событие",
        source: "Источник",
        published: "Опубликовано",
        scheduled: "Запланировано",
        unknownTime: "Время не объявлено",
        all: "Все категории",
        demo: "Демо",
        holiday: "Биржа закрыта",
        earlyClose: "Закрытие в 13:00 ET",
        session: "Основная сессия: 09:30–16:00 ET",
        demoNotice:
            "Все новости, котировки, оценки влияния и статусы источников условные. Календарь демонстрационный.",
        sessionNotice:
            "Настройки действуют только в текущем сеансе. Реальные уведомления не отправляются.",
        footer:
            "Информационный демонстрационный макет. Без прогнозов и инвестиционных рекомендаций."
    },

    en: {
        today: "Today",
        upcoming: "Upcoming",
        categories: "Categories",
        watch: "My Watch",
        archive: "Archive",
        settings: "Settings",
        topStocks: "TOP-10 Stocks",
        mainNews: "Top News",
        company: "Company",
        companies: "Companies — 100",
        price: "Price",
        change: "Change",
        showStocks: "Show 5 more",
        hideStocks: "Hide 5",
        showNews: "Show 20 more stories",
        hideNews: "Hide 20 stories",
        open: "Open",
        closed: "Closed",
        nextOpen: "Until opening",
        nextClose: "Until closing",
        calendar: "Exchange Calendar",
        add: "Add",
        remove: "Remove",
        watchDescription:
            "Add a company, country, industry or event.",
        personalNews: "Personal Feed",
        watchPlaceholder: "Example: NVIDIA, USA, oil",
        searchPlaceholder: "Search company or ticker",
        noNews: "No matching events.",
        emptyArchive: "No events for this date.",
        language: "Language",
        notifications: "Notifications",
        frequency: "Update Frequency",
        importantOnly: "Top News Only",
        watchNotifications: "My Watch Notifications",
        timezone: "Time Zone",
        version: "Version",
        sources: "Sources",
        reset: "Reset Settings",
        event: "Event",
        source: "Source",
        published: "Published",
        scheduled: "Scheduled",
        unknownTime: "Time not announced",
        all: "All Categories",
        demo: "Demo",
        holiday: "Exchange Closed",
        earlyClose: "Closes at 13:00 ET",
        session: "Regular session: 09:30–16:00 ET",
        demoNotice:
            "News, quotes, impact assessments and source statuses are fictional. Calendar is illustrative.",
        sessionNotice:
            "Settings apply to the current session only. No real notifications are sent.",
        footer:
            "Informational prototype. No forecasts or investment recommendations."
    },

    es: {
        today: "Hoy",
        upcoming: "Próximamente",
        categories: "Categorías",
        watch: "Mi seguimiento",
        archive: "Archivo",
        settings: "Configuración",
        topStocks: "TOP-10 Acciones",
        mainNews: "Noticias principales",
        company: "Empresa",
        companies: "Empresas — 100",
        price: "Precio",
        change: "Cambio",
        showStocks: "Mostrar 5 más",
        hideStocks: "Ocultar 5",
        showNews: "Mostrar 20 noticias más",
        hideNews: "Ocultar 20 noticias",
        open: "Abierto",
        closed: "Cerrado",
        nextOpen: "Hasta apertura",
        nextClose: "Hasta cierre",
        calendar: "Calendario bursátil",
        add: "Añadir",
        remove: "Eliminar",
        watchDescription:
            "Añade una empresa, país, industria o evento.",
        personalNews: "Noticias personales",
        watchPlaceholder: "Ejemplo: NVIDIA, EE. UU., petróleo",
        searchPlaceholder: "Buscar empresa o símbolo",
        noNews: "No hay eventos coincidentes.",
        emptyArchive: "No hay eventos para esta fecha.",
        language: "Idioma",
        notifications: "Notificaciones",
        frequency: "Frecuencia de actualización",
        importantOnly: "Solo noticias principales",
        watchNotifications: "Mi seguimiento",
        timezone: "Zona horaria",
        version: "Versión",
        sources: "Fuentes",
        reset: "Restablecer configuración",
        event: "Evento",
        source: "Fuente",
        published: "Publicado",
        scheduled: "Programado",
        unknownTime: "Hora no anunciada",
        all: "Todas las categorías",
        demo: "Demo",
        holiday: "Mercado cerrado",
        earlyClose: "Cierre a las 13:00 ET",
        session: "Sesión regular: 09:30–16:00 ET",
        demoNotice:
            "Noticias, cotizaciones, impacto y estados de fuentes ficticios. Calendario ilustrativo.",
        sessionNotice:
            "Configuración temporal. No se envían notificaciones reales.",
        footer:
            "Prototipo informativo. Sin pronósticos ni recomendaciones de inversión."
    }
};

const t = key => translations[language][key] || key;

const categories = {
    economy: ["Экономика", "Economy", "Economía"],
    companies: ["Компании", "Companies", "Empresas"],
    technology: ["Технологии", "Technology", "Tecnología"],
    energy: ["Энергетика", "Energy", "Energía"],
    finance: ["Финансы", "Finance", "Finanzas"],
    geopolitics: ["Геополитика", "Geopolitics", "Geopolítica"],
    markets: ["Рынки", "Markets", "Mercados"],
    crypto: ["Криптовалюты", "Crypto", "Criptomonedas"]
};

function localized(values) {
    return values[{ru:0,en:1,es:2}[language]];
}

function escapeHTML(value) {
    return String(value).replace(/[&<>"']/g, char =>
        ({
            "&":"&amp;",
            "<":"&lt;",
            ">":"&gt;",
            '"':"&quot;",
            "'":"&#39;"
        })[char]
    );
}

const companies = `
AAPL|Apple
MSFT|Microsoft
NVDA|NVIDIA
AMZN|Amazon
GOOGL|Alphabet
META|Meta Platforms
TSLA|Tesla
AVGO|Broadcom
BRK.B|Berkshire Hathaway
JPM|JPMorgan Chase
V|Visa
MA|Mastercard
WMT|Walmart
COST|Costco
XOM|ExxonMobil
CVX|Chevron
UNH|UnitedHealth
LLY|Eli Lilly
JNJ|Johnson & Johnson
PG|Procter & Gamble
HD|Home Depot
ABBV|AbbVie
BAC|Bank of America
NFLX|Netflix
AMD|AMD
CRM|Salesforce
ORCL|Oracle
ADBE|Adobe
CSCO|Cisco
KO|Coca-Cola
PEP|PepsiCo
MRK|Merck
TMO|Thermo Fisher
ACN|Accenture
LIN|Linde
MCD|McDonald's
DIS|Disney
ABT|Abbott
WFC|Wells Fargo
IBM|IBM
GE|GE Aerospace
CAT|Caterpillar
INTC|Intel
QCOM|Qualcomm
TXN|Texas Instruments
AMAT|Applied Materials
MU|Micron
NOW|ServiceNow
PLTR|Palantir
UBER|Uber
SPOT|Spotify
SHOP|Shopify
PANW|Palo Alto Networks
CRWD|CrowdStrike
SNOW|Snowflake
COIN|Coinbase
MSTR|Strategy
HOOD|Robinhood
RBLX|Roblox
PYPL|PayPal
SQ|Block
SOFI|SoFi
F|Ford
GM|General Motors
TM|Toyota
RIVN|Rivian
LCID|Lucid
BA|Boeing
LMT|Lockheed Martin
RTX|RTX
NOC|Northrop Grumman
GD|General Dynamics
DE|Deere
HON|Honeywell
UPS|UPS
FDX|FedEx
UNP|Union Pacific
DAL|Delta Air Lines
UAL|United Airlines
AAL|American Airlines
MAR|Marriott
HLT|Hilton
BKNG|Booking Holdings
ABNB|Airbnb
SBUX|Starbucks
NKE|Nike
TGT|Target
LOW|Lowe's
CVS|CVS Health
PFE|Pfizer
MRNA|Moderna
BMY|Bristol Myers Squibb
GILD|Gilead Sciences
COP|ConocoPhillips
SLB|SLB
OXY|Occidental Petroleum
NEE|NextEra Energy
DUK|Duke Energy
VZ|Verizon
T|AT&T
`.trim().split("\n").map(line => {
    const [ticker,name] = line.split("|");
    return {ticker,name};
});

const stocks = companies.slice(0,10).map((company,i) => ({
    ...company,
    price: [245.20,486.15,172.80,221.40,198.60,
            640.25,315.80,285.40,492.10,268.30][i],
    change: [1.24,-0.82,2.41,0.73,-1.15,
             1.82,-2.31,1.45,0.32,-0.48][i]
}));

const sourceNames = [
    "Federal Reserve",
    "BLS",
    "BEA",
    "SEC",
    "EIA",
    "NYSE",
    "NASDAQ",
    "US Treasury",
    "IMF",
    "Company Releases"
];

const templates = [
    ["economy","Federal Reserve",
        ["ФРС: процентная ставка",
         "Federal Reserve interest rate",
         "Tasa de interés de la Reserva Federal"],
        ["Рассмотрение параметров денежно-кредитной политики.",
         "Monetary policy parameters are under review.",
         "Revisión de los parámetros de política monetaria."]],

    ["technology","NVIDIA",
        ["NVIDIA: производство чипов",
         "NVIDIA chip production",
         "Producción de chips de NVIDIA"],
        ["Компания рассматривает расширение производственных мощностей.",
         "The company is reviewing production expansion.",
         "La empresa estudia ampliar su capacidad productiva."]],

    ["companies","Apple",
        ["Apple: новые поставки",
         "Apple supply update",
         "Nuevos suministros de Apple"],
        ["Обновлены демонстрационные данные о поставках продукции.",
         "Illustrative product shipment data has been updated.",
         "Se actualizaron datos ilustrativos de envíos."]],

    ["energy","EIA",
        ["Изменение запасов нефти",
         "Oil inventories change",
         "Cambio en inventarios de petróleo"],
        ["Представлены условные данные о запасах нефти в США.",
         "Illustrative US oil inventory data is available.",
         "Datos ilustrativos de reservas de petróleo en EE. UU."]],

    ["finance","JPMorgan Chase",
        ["Банковский сектор",
         "Banking sector update",
         "Actualización del sector bancario"],
        ["Представлены демонстрационные финансовые показатели.",
         "Illustrative financial figures have been released.",
         "Se publicaron cifras financieras ilustrativas."]],

    ["companies","Tesla",
        ["Tesla: производство автомобилей",
         "Tesla vehicle production",
         "Producción de vehículos Tesla"],
        ["Обновлены условные производственные показатели.",
         "Illustrative production figures have been updated.",
         "Se actualizaron cifras ilustrativas de producción."]],

    ["economy","BLS",
        ["Инфляция в США",
         "US inflation",
         "Inflación en EE. UU."],
        ["Демонстрационное обновление индекса потребительских цен.",
         "Illustrative consumer price index update.",
         "Actualización ilustrativa del índice de precios."]],

    ["technology","Microsoft",
        ["Microsoft: облачные технологии",
         "Microsoft cloud technology",
         "Tecnología en la nube de Microsoft"],
        ["Рассматривается развитие облачной инфраструктуры.",
         "Cloud infrastructure development is under review.",
         "Se estudia el desarrollo de infraestructura en la nube."]],

    ["geopolitics","US Treasury",
        ["Международная торговля",
         "International trade",
         "Comercio internacional"],
        ["Условное обновление информации о торговой политике.",
         "Illustrative trade policy update.",
         "Actualización ilustrativa de política comercial."]],

    ["crypto","Coinbase",
        ["Рынок цифровых активов",
         "Digital asset market",
         "Mercado de activos digitales"],
        ["Представлены демонстрационные данные рынка.",
         "Illustrative market data is available.",
         "Datos ilustrativos del mercado disponibles."]]
];

function getETParts(date = new Date()) {
    const parts = new Intl.DateTimeFormat("en-CA",{
        timeZone:"America/New_York",
        year:"numeric",
        month:"2-digit",
        day:"2-digit",
        hour:"2-digit",
        minute:"2-digit",
        second:"2-digit",
        hourCycle:"h23"
    }).formatToParts(date);

    return Object.fromEntries(
        parts.map(p => [p.type,p.value])
    );
}

function etDate(date = new Date()) {
    const p = getETParts(date);
    return `${p.year}-${p.month}-${p.day}`;
}

function shiftDate(date, days) {
    const d = new Date(date + "T12:00:00Z");
    d.setUTCDate(d.getUTCDate() + days);
    return d.toISOString().slice(0,10);
}

function formatDate(date) {
    return date.split("-").reverse().join(".");
}

const todayDate = etDate();

const news = Array.from({length:30},(_,i) => {
    const item = templates[i % templates.length];

    return {
        id:i+1,
        category:item[0],
        entity:item[1],
        title:item[2],
        description:item[3],
        date:todayDate,
        time:`${String(8+Math.floor(i/4)).padStart(2,"0")}:${String((i%4)*15).padStart(2,"0")}`,
        impact:i%3===0 ? "-" : "+",
        source:item[1],
        status:"published"
    };
});

const upcomingNews = templates.slice(0,8)
    .map((item,i) => ({
        id:100+i,
        category:item[0],
        entity:item[1],
        title:item[2],
        description:item[3],
        date:shiftDate(todayDate,1+i),
        time:i%2===0 ? "08:30" : "",
        impact:i%2===0 ? "+" : "-",
        source:item[1],
        status:"scheduled"
    }));

const archiveNews = Array.from({length:10},(_,i) => ({
    ...news[i],
    date:shiftDate(todayDate,-1)
}));

// Иллюстративный календарь.
// Требуется сверка с официальными NYSE и NASDAQ.

const exchangeHolidays = {
    2026:[
        "01-01","01-19","02-16","04-03",
        "05-25","06-19","07-03","09-07",
        "11-26","12-25"
    ],
    2027:[
        "01-01","01-18","02-15","03-26",
        "05-31","06-18","07-05","09-06",
        "11-25","12-24"
    ],
    2028:[
        "01-17","02-21","04-14","05-29",
        "06-19","07-04","09-04","11-23",
        "12-25"
    ]
};

const earlyClosures = {
    2026:["11-27","12-24"],
    2027:["11-26"],
    2028:["07-03","11-24"]
};

function sessionHours(date) {
    const year = Number(date.slice(0,4));
    const day = date.slice(5);
    const weekday = new Date(
        date+"T12:00:00Z"
    ).getUTCDay();

    if (!exchangeHolidays[year]) return null;

    if (
        weekday===0 ||
        weekday===6 ||
        exchangeHolidays[year].includes(day)
    ) {
        return null;
    }

    return {
        open:570,
        close:earlyClosures[year]?.includes(day)
            ? 780 : 960
    };
}

function etTimestamp(date,minutes) {
    const hour = Math.floor(minutes/60);
    const minute = minutes%60;

    const target = Date.parse(
        `${date}T${String(hour).padStart(2,"0")}:${String(minute).padStart(2,"0")}:00Z`
    );

    let guess = target;

    for(let i=0;i<3;i++) {
        const p = getETParts(new Date(guess));

        const represented = Date.parse(
            `${p.year}-${p.month}-${p.day}T${p.hour}:${p.minute}:${p.second}Z`
        );

        guess += target-represented;
    }

    return guess;
}

function countdown(milliseconds) {
    const seconds = Math.max(
        0,Math.floor(milliseconds/1000)
    );

    const days = Math.floor(seconds/86400);
    const hours = Math.floor(seconds/3600)%24;
    const minutes = Math.floor(seconds/60)%60;
    const remainder = seconds%60;

    return `${days*24+hours}:${String(minutes).padStart(2,"0")}:${String(remainder).padStart(2,"0")}`;
}

function renderMarket() {
    const now = new Date();
    const p = getETParts(now);
    const date = etDate(now);
    const minutes = Number(p.hour)*60+Number(p.minute);
    const session = sessionHours(date);

    const isOpen = session &&
        minutes>=session.open &&
        minutes<session.close;

    let next = null;

    if(isOpen) {
        next = etTimestamp(date,session.close);
    } else {
        for(let i=0;i<14;i++) {
            const candidate = shiftDate(date,i);
            const hours = sessionHours(candidate);

            if(!hours) continue;

            const timestamp = etTimestamp(
                candidate,hours.open
            );

            if(timestamp>now.getTime()) {
                next = timestamp;
                break;
            }
        }
    }

    document.getElementById("marketStatus").innerHTML =
        `<strong>NYSE / NASDAQ — ${isOpen?t("open"):t("closed")} · ${t("demo")}</strong>
         <div>${formatDate(date)} · ${p.hour}:${p.minute}:${p.second} ET</div>
         <div>${isOpen?t("nextClose"):t("nextOpen")}: ${
            next===null ? "—" : countdown(next-now.getTime())
         }</div>`;
}

function renderNavigation() {
    const pages = [
        "today","upcoming","categories",
        "watch","archive","settings"
    ];

    document.getElementById("navigation").innerHTML =
        pages.map(page =>
            `<button class="${page===currentPage?"active":""}"
             data-page="${page}" ${page===currentPage?'aria-current="page"':""}>
             ${t(page)}</button>`
        ).join("");
}

function openPage(page) {
    currentPage = page;

    document.querySelectorAll("section").forEach(
        section => section.classList.remove("active")
    );

    document.getElementById(page).classList.add("active");

    renderNavigation();
    window.scrollTo(0,0);
}

function newsCard(item) {
    return `
        <article class="news">
            <span class="impact">${item.impact}</span>
            <div class="category">
                ${localized(categories[item.category])}
                · ${t("demo")}
            </div>

            <h3>${localized(item.title)}</h3>

            <p>${localized(item.description)}</p>

            <div class="metadata">
                ${t("event")}: ${formatDate(item.date)}
                · ${item.time?item.time+" ET":t("unknownTime")}
            </div>

            <div class="metadata">
                ${t("source")}: ${escapeHTML(item.source)}
                · ${t("demo")}
            </div>

            <div class="metadata">
                ${t(item.status)}
            </div>
        </article>
    `;
}

function renderStocks() {
    document.getElementById("stockList").innerHTML =
        stocks.slice(0,allStocksVisible?10:5)
        .map((stock,i)=>`
            <tr>
                <td>${i+1}</td>
                <td>
                    <strong>${stock.ticker}</strong>
                    <div>${stock.name}</div>
                </td>
                <td>$${stock.price.toFixed(2)}</td>
                <td>
                    ${stock.change>0?"+":""}${stock.change.toFixed(2)}%
                </td>
            </tr>
        `).join("");

    document.getElementById("stockToggle").setAttribute("aria-expanded",allStocksVisible);
    document.getElementById("stockToggle").textContent =
        t(allStocksVisible?"hideStocks":"showStocks");
}

function toggleStocks() {
    allStocksVisible = !allStocksVisible;
    renderStocks();
}

function renderNews() {
    document.getElementById("mainNews").innerHTML =
        news.slice(0,10).map(newsCard).join("");

    document.getElementById("extraNews").innerHTML =
        news.slice(10,30).map(newsCard).join("");

    document.getElementById("extraNews").classList.toggle(
        "hidden",!allNewsVisible
    );

    document.getElementById("newsToggle").setAttribute("aria-expanded",allNewsVisible);
    document.getElementById("newsToggle").textContent =
        t(allNewsVisible?"hideNews":"showNews");
}

function toggleNews() {
    allNewsVisible = !allNewsVisible;
    renderNews();
}

function renderUpcoming() {
    document.getElementById("upcomingList").innerHTML =
        upcomingNews.map(newsCard).join("");
}

function renderCalendar() {
    const year = Number(
        document.getElementById("calendarYear").value
    );

    const holidays = exchangeHolidays[year].map(date=>({
        date:`${year}-${date}`,
        description:t("holiday")
    }));

    const early = earlyClosures[year].map(date=>({
        date:`${year}-${date}`,
        description:t("earlyClose")
    }));

    const rows = [...holidays,...early]
        .sort((a,b)=>a.date.localeCompare(b.date));

    document.getElementById("calendarList").innerHTML =
        `<p>${t("session")}</p>
         <table>${
            rows.map(row=>`
                <tr>
                    <td>${formatDate(row.date)}</td>
                    <td>${row.description}</td>
                </tr>
            `).join("")
         }</table>`;
}

function renderCategoryOptions() {
    const select = document.getElementById("categorySelect");
    const oldValue = select.value || "all";

    select.innerHTML =
        `<option value="all">${t("all")}</option>`+
        Object.entries(categories).map(([key,value])=>
            `<option value="${key}">${localized(value)}</option>`
        ).join("");

    select.value = oldValue;
}

function renderCategories() {
    const category =
        document.getElementById("categorySelect").value;

    const filtered = category==="all"
        ? news
        : news.filter(item=>item.category===category);

    document.getElementById("categoryNews").innerHTML =
        filtered.map(newsCard).join("");
}

function addWatch(value) {
    const input = document.getElementById("watchInput");
    const term = String(value || input.value).trim();

    if(!term) return;

    if(!watchItems.some(
        item=>item.toLowerCase()===term.toLowerCase()
    )) {
        watchItems.push(term);
    }

    input.value = "";
    renderWatch();
}

function removeWatch(index) {
    watchItems.splice(index,1);
    renderWatch();
}

function renderWatch() {
    document.getElementById("watchList").innerHTML =
        watchItems.map((item,i)=>`
            <div class="watch-item">
                <strong>${escapeHTML(item)}</strong>
                <button data-remove-watch="${i}">
                    ${t("remove")}
                </button>
            </div>
        `).join("");

    const matches = [...news,...upcomingNews]
        .filter(item=>{
            const company = companies.find(c =>
                c.name.toLowerCase()===
                item.entity.toLowerCase()
            );

            const searchText = [
                ...item.title,
                ...item.description,
                ...categories[item.category],
                item.entity,
                item.source,
                company?.ticker || ""
            ].join(" ").toLowerCase();

            return watchItems.some(term =>
                searchText.includes(term.toLowerCase())
            );
        });

    document.getElementById("watchNews").innerHTML =
        matches.length
            ? matches.map(newsCard).join("")
            : `<p>${t("noNews")}</p>`;
}

function renderCompanies() {
    const search = document.getElementById(
        "companySearch"
    ).value.toLowerCase();

    document.getElementById("companyList").innerHTML =
        companies.map((company,index)=>({
            ...company,index
        })).filter(company=>
            `${company.ticker} ${company.name}`
                .toLowerCase().includes(search)
        ).map(company=>`
            <div class="watch-item">
                <div>
                    <strong>${company.ticker}</strong>
                    — ${company.name}
                </div>

                <button data-add-company="${company.index}">
                    ${t("add")}
                </button>
            </div>
        `).join("");
}

function renderArchive() {
    const date = document.getElementById("archiveDate").value;

    const filtered = [...news,...archiveNews]
        .filter(item=>item.date===date);

    document.getElementById("archiveList").innerHTML =
        filtered.length
            ? filtered.map(newsCard).join("")
            : `<p>${t("emptyArchive")}</p>`;
}

function renderSources() {
    document.getElementById("sourceList").innerHTML =
        sourceNames.map(source=>`
            <div class="settings-row">
                <span>${source}</span>
                <span>${t("demo")}</span>
            </div>
        `).join("");
}

function changeLanguage(value) {
    if(!translations[value]) return;

    language = value;
    document.documentElement.lang = value;

    renderAll();
}

function resetSettings() {
    document.getElementById("notifications").checked = true;
    document.getElementById("frequency").value = "3";
    document.getElementById("importantOnly").checked = false;
    document.getElementById("watchNotifications").checked = true;

    changeLanguage("ru");
}

function renderAll() {
    document.querySelectorAll("[data-t]").forEach(
        element => {
            element.textContent = t(element.dataset.t);
        }
    );

    document.getElementById("demoNotice").textContent =
        t("demoNotice");

    document.getElementById("watchInput").placeholder =
        t("watchPlaceholder");

    document.getElementById("companySearch").placeholder = t("searchPlaceholder");
    document.getElementById("companySearch").setAttribute("aria-label", t("searchPlaceholder"));
    document.getElementById("watchInput").setAttribute("aria-label", t("watchPlaceholder"));

    document.getElementById("languageSelect").value =
        language;

    renderNavigation();
    renderMarket();
    renderStocks();
    renderNews();
    renderUpcoming();
    renderCalendar();
    renderCategoryOptions();
    renderCategories();
    renderWatch();
    renderCompanies();
    renderArchive();
    renderSources();
}

document.getElementById("watchInput")
    .addEventListener("keydown",event=>{
        if(event.key==="Enter") addWatch();
    });


const bind = (id, event, handler) =>
    document.getElementById(id).addEventListener(event, handler);

bind("stockToggle", "click", toggleStocks);
bind("newsToggle", "click", toggleNews);
bind("calendarYear", "change", renderCalendar);
bind("categorySelect", "change", renderCategories);
bind("watchAdd", "click", () => addWatch());
bind("companySearch", "input", renderCompanies);
bind("archiveDate", "change", renderArchive);
bind("languageSelect", "change", event => changeLanguage(event.target.value));
bind("resetSettings", "click", resetSettings);
bind("navigation", "click", event => {
    const button = event.target.closest("button[data-page]");
    if (button) {
        openPage(button.dataset.page);
        document.querySelector("#navigation [aria-current]").focus();
    }
});
bind("watchList", "click", event => {
    const button = event.target.closest("button[data-remove-watch]");
    if (button) removeWatch(Number(button.dataset.removeWatch));
});
bind("companyList", "click", event => {
    const button = event.target.closest("button[data-add-company]");
    if (button) addWatch(companies[Number(button.dataset.addCompany)].name);
});

document.getElementById("archiveDate").value =
    shiftDate(todayDate,-1);

document.getElementById("calendarYear").value =
    exchangeHolidays[todayDate.slice(0,4)]
        ? todayDate.slice(0,4)
        : "2026";

renderAll();
setInterval(renderMarket,1000);
