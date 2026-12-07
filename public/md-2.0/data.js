const directory = {
  tech: 'NVDA:NVIDIA|AMD:AMD|AAPL:Apple|MSFT:Microsoft|AVGO:Broadcom|ORCL:Oracle|CRM:Salesforce|ADBE:Adobe|INTC:Intel|QCOM:Qualcomm',
  digital: 'AMZN:Amazon|GOOGL:Alphabet|META:Meta Platforms|NFLX:Netflix|UBER:Uber|BKNG:Booking Holdings|DASH:DoorDash|APP:AppLovin|SPOT:Spotify|PYPL:PayPal',
  finance: 'JPM:JPMorgan Chase|BAC:Bank of America|WFC:Wells Fargo|C:Citigroup|GS:Goldman Sachs|MS:Morgan Stanley|V:Visa|MA:Mastercard|AXP:American Express|SCHW:Charles Schwab',
  health: 'LLY:Eli Lilly|JNJ:Johnson & Johnson|UNH:UnitedHealth|ABBV:AbbVie|MRK:Merck|PFE:Pfizer|ABT:Abbott|TMO:Thermo Fisher Scientific|DHR:Danaher|AMGN:Amgen',
  energy: 'XOM:Exxon Mobil|CVX:Chevron|COP:ConocoPhillips|EOG:EOG Resources|SLB:SLB|PSX:Phillips 66|MPC:Marathon Petroleum|KMI:Kinder Morgan|OXY:Occidental Petroleum|VLO:Valero Energy',
  industry: 'CAT:Caterpillar|DE:Deere|GE:GE Aerospace|BA:Boeing|RTX:RTX|LMT:Lockheed Martin|HON:Honeywell|UPS:UPS|FDX:FedEx|UNP:Union Pacific',
  consumer: 'WMT:Walmart|COST:Costco|TGT:Target|HD:Home Depot|LOW:Lowe’s|MCD:McDonald’s|SBUX:Starbucks|NKE:Nike|TJX:TJX Companies|CMG:Chipotle',
  staples: 'PG:Procter & Gamble|KO:Coca-Cola|PEP:PepsiCo|MDLZ:Mondelēz|CL:Colgate-Palmolive|KMB:Kimberly-Clark|KHC:Kraft Heinz|GIS:General Mills|KR:Kroger|STZ:Constellation Brands',
  utility: 'NEE:NextEra Energy|DUK:Duke Energy|SO:Southern Company|AEP:American Electric Power|EXC:Exelon|XEL:Xcel Energy|SRE:Sempra|D:Dominion Energy|CEG:Constellation Energy|VST:Vistra',
  materials: 'LIN:Linde|APD:Air Products|SHW:Sherwin-Williams|FCX:Freeport-McMoRan|NEM:Newmont|NUE:Nucor|STLD:Steel Dynamics|MLM:Martin Marietta|VMC:Vulcan Materials|DD:DuPont',
};
export const companies = Object.entries(directory).flatMap(([sector, entries]) =>
  entries.split('|').map(entry => {
    const [ticker, name] = entry.split(':');
    return {ticker, name, sector};
  }),
).sort((a, b) => a.ticker.localeCompare(b.ticker));

export const sectors = {
  tech: ['Технологии', 'Technology', 'Tecnología'],
  digital: ['Цифровые сервисы', 'Digital services', 'Servicios digitales'],
  finance: ['Финансы', 'Finance', 'Finanzas'],
  health: ['Здравоохранение', 'Health care', 'Salud'],
  energy: ['Энергетика', 'Energy', 'Energía'],
  industry: ['Промышленность', 'Industrials', 'Industria'],
  consumer: ['Розница и услуги', 'Retail and services', 'Comercio y servicios'],
  staples: ['Потребительские товары', 'Consumer staples', 'Bienes de consumo'],
  utility: ['Электроснабжение', 'Utilities', 'Servicios eléctricos'],
  materials: ['Материалы', 'Materials', 'Materiales'],
};
export const categories = {
  ...sectors,
  agriculture: ['Сельское хозяйство', 'Agriculture', 'Agricultura'],
  economy: ['Экономика', 'Economy', 'Economía'],
  politics: ['Политика', 'Policy', 'Política'],
  world: ['Мировые события', 'Global events', 'Sucesos internacionales'],
};
export const countries = {
  GB: ['Великобритания', 'United Kingdom', 'Reino Unido'],
  US: ['США', 'United States', 'Estados Unidos'],
  CA: ['Канада', 'Canada', 'Canadá'],
  MX: ['Мексика', 'Mexico', 'México'],
  JP: ['Япония', 'Japan', 'Japón'],
  CN: ['Китай', 'China', 'China'],
  DE: ['Германия', 'Germany', 'Alemania'],
};

export let news = [];
export let headlines = [];
export let ranking = [];
export let sourceStatuses = [];
export let updated = null;
export let aiStatus = 'unknown';
export let quoteStatus = {count: 0, source: null};
export let offline = false;

export async function loadFeed() {
  const response = await fetch('/data/md2.json', {cache: 'no-store'});
  if (!response.ok) throw new Error('Feed unavailable');
  const data = await response.json();
  if (data.version !== 2 || !Array.isArray(data.news) || !Array.isArray(data.ranking) || !Array.isArray(data.sources)) {
    throw new Error('Unsupported feed');
  }
  news = data.news;
  const byId = new Map(news.map(event => [event.id, event]));
  headlines = (data.headlines || []).map(id => byId.get(id)).filter(Boolean);
  offline = response.headers.get('X-MR-Offline') === '1';
  ranking = data.ranking.map(stock => ({...stock, event: byId.get(stock.eventId)})).filter(stock => stock.event);
  sourceStatuses = data.sources;
  updated = data.generatedAt;
  aiStatus = data.ai;
  quoteStatus = data.quotes;
}
