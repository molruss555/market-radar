import {aiStatus, categories, companies, countries, headlines, loadFeed, news, offline, quoteStatus, ranking, sectors, sourceStatuses, updated} from './data.js';
import {subscriptionSettings} from './push.js';
import {marketAt} from './market.js';
import {languages, strings} from './strings.js';

const prefix = 'mr-md2-demo:';
function read(key, fallback) {
  try { return JSON.parse(localStorage.getItem(prefix + key)) ?? fallback; }
  catch { return fallback; }
}
function write(key, value) {
  try { localStorage.setItem(prefix + key, JSON.stringify(value)); } catch {}
}

const $ = id => document.getElementById(id);
const companyByTicker = new Map(companies.map(company => [company.ticker, company]));
const kindValues = ['company', 'sector', 'country', 'event'];
const saved = read('language', null);
let lang = languages.includes(saved) ? saved : 'ru';
let watch = read('watch', []);
if (!Array.isArray(watch)) watch = [];
let section = 'today';
let kind = 'company';
let expandNews = false;
let expandStocks = false;
let feedError = false;
let savePush = null;

const local = values => values[languages.indexOf(lang)];
const t = key => local(strings[key]);
const dateLabel = date => date ? date.split('-').reverse().join('.') : '';
const companyLabel = ({name, ticker}) => `${name} (${ticker})`;
const marked = (type, value) => watch.some(item => item?.type === type && item.value === value);

function node(tag, value, className) {
  const element = document.createElement(tag);
  if (value) element.textContent = value;
  if (className) element.className = className;
  return element;
}

function button(label, action) {
  const element = node('button', label);
  element.type = 'button';
  element.addEventListener('click', action);
  return element;
}

function link(text, url) {
  const element = node('a', text);
  element.href = url;
  element.target = '_blank';
  element.rel = 'noopener noreferrer';
  return element;
}

function eventMeta(event) {
  const time = event.time ? ` · ${event.time} ${event.zone || ''}`.trimEnd() : '';
  const note = event.upcoming ? `${t('upcoming')} · ` : '';
  const meta = node('p', `${note}${local(['Дата', 'Date', 'Fecha'])}: ${event.period || dateLabel(event.date) || t('unknownDate')}${time} · `, 'meta');
  meta.append(link(`${t('example')}: ${event.source}`, event.url));
  return meta;
}

function impactLabel(ticker, sign) {
  const value = node('span', null, 'impact-company');
  value.append(node('span', companyLabel(companyByTicker.get(ticker))), node('strong', sign, 'impact-sign'));
  value.dataset.ticker = ticker;
  value.dataset.sign = sign;
  value.setAttribute('aria-label', `${companyLabel(companyByTicker.get(ticker))}: ${t('impact')}, ${t(sign === '+' ? 'positive' : 'negative')}`);
  return value;
}

function story(event, index) {
  const [title, summary] = local(event.copy);
  const article = node('article');
  article.dataset.story = event.id;
  article.append(
    node('p', `${String(index + 1).padStart(2, '0')} / ${(categories[event.category] ? local(categories[event.category]) : event.category).toLocaleUpperCase(lang)}`, 'meta'),
    node('h3', title), node('p', summary), eventMeta(event),
  );
  if (event.autoTranslated && lang !== 'en') article.append(node('p', local(['Автоматический перевод ИИ', 'AI translation', 'Traducción automática por IA']), 'meta'));
  if (event.impacts.length) {
    const impacts = node('div', null, 'impact');
    impacts.append(...event.impacts.map(({ticker, sign}) => impactLabel(ticker, sign)));
    article.append(impacts);
    if (event.impactMethod === 'gemini') article.append(node('p', local(['Оценка Gemini · не прогноз цены', 'Gemini assessment · not a price forecast', 'Evaluación Gemini · no predice el precio']), 'meta'));
  }
  return article;
}

function add(type, value) {
  if (marked(type, value)) return;
  watch.push({type, value});
  write('watch', watch);
}

function stock({ticker, price, change, event, volume, asOf, delayMinutes}, index) {
  const [title, summary] = local(event.copy);
  const article = node('article');
  article.className = 'stock-detail';
  const sign = event.impacts.find(impact => impact.ticker === ticker)?.sign;
  const control = button(marked('company', ticker) ? t('added') : t('addWatch'), () => {
    add('company', ticker);
    control.textContent = t('added');
    control.setAttribute('aria-disabled', 'true');
  });
  if (marked('company', ticker)) control.setAttribute('aria-disabled', 'true');
  const row = node('tr');
  row.dataset.stock = ticker;
  const company = node('th');
  company.scope = 'row';
  const {name} = companyByTicker.get(ticker);
  company.append(node('strong', ticker), node('div', name));
  row.append(node('td', String(index + 1)), company);
  const hasQuote = Number.isFinite(price) && Number.isFinite(change) && asOf;
  let amount = '—';
  let delta = '—';
  if (hasQuote) {
    amount = new Intl.NumberFormat(lang, {style: 'currency', currency: 'USD'}).format(price);
    delta = new Intl.NumberFormat(lang, {style: 'percent', signDisplay: 'always', minimumFractionDigits: 2}).format(change / 100);
    const delay = delayMinutes === null ? t('delayUnknown') : `${t('delay')} ${delayMinutes} ${t('minutes')}`;
    article.append(node('p', `${t('volume')} ${new Intl.NumberFormat(lang).format(volume)} · ${quoteStatus.source} · ${dateLabel(asOf.slice(0, 10))} ${asOf.slice(11, 16)} UTC · ${delay}`, 'meta'));
  }
  row.append(node('td', amount, 'quote'), node('td', delta, 'quote'));
  article.append(node('h3', title), node('p', summary));
  if (event.autoTranslated && lang !== 'en') article.append(node('p', local(['Автоматический перевод ИИ', 'AI translation', 'Traducción automática por IA']), 'meta'));
  if (sign) article.append(node('p', `${t('impact')}: ${sign}`, 'impact'));
  if (sign && event.impactMethod === 'gemini') article.append(node('p', local(['Оценка Gemini · не прогноз цены', 'Gemini assessment · not a price forecast', 'Evaluación Gemini · no predice el precio']), 'meta'));
  article.append(eventMeta(event));
  article.append(control);
  const detail = node('tr');
  const cell = node('td');
  cell.colSpan = 4;
  cell.append(article);
  detail.append(cell);
  return [row, detail];
}

function stockTable(rows, offset = 0) {
  const table = node('table', null, 'stock-table');
  table.setAttribute('aria-label', t('ranking'));
  const head = node('thead');
  const labels = node('tr');
  for (const label of ['#', t('company'), t('price'), t('change')]) {
    const column = node('th', label);
    column.scope = 'col';
    labels.append(column);
  }
  head.append(labels);
  const body = node('tbody');
  body.append(...rows.flatMap((row, index) => stock(row, index + offset)));
  table.append(head, body);
  return table;
}

function disclosure(open, more, less, content, save, count = content.length) {
  const details = node('details');
  const label = value => value ? t(less) : `${t(more)} (${count})`;
  const trigger = node('summary', label(open));
  details.open = open;
  details.append(trigger, ...content);
  details.addEventListener('toggle', () => {
    save(details.open);
    trigger.textContent = label(details.open);
  });
  return details;
}

function today() {
  const feed = node('section');
  const heading = node('div', null, 'sectionhead');
  heading.append(node('h2', t('headlines')), node('span', `${headlines.length} ${local(['новостей', 'news items', 'noticias'])}`, 'meta'));
  feed.append(heading, ...headlines.slice(0, 10).map(story));
  if (!headlines.length) feed.append(node('p', t('noNews')));
  if (headlines.length > 10) {
    feed.append(disclosure(expandNews, 'moreNews', 'lessNews',
      headlines.slice(10).map((event, index) => story(event, index + 10)), value => { expandNews = value; }));
  }
  const stocks = node('section');
  stocks.append(node('h2', t('ranking')), node('p', t('quotes'), 'meta'));
  if (!quoteStatus.count) stocks.append(node('p', t('noQuotes'), 'notice'));
  if (!ranking.length) stocks.append(node('p', t('noRankedNews'), 'meta'));
  if (ranking.length) stocks.append(stockTable(ranking.slice(0, 5)));
  if (ranking.length > 5) {
    stocks.append(disclosure(expandStocks, 'moreStocks', 'lessStocks',
      [stockTable(ranking.slice(5), 5)], value => { expandStocks = value; }, ranking.length - 5));
  }
  return [feed, stocks];
}

function options(type) {
  switch (type) {
    case 'company': return companies.map(company => [company.ticker, companyLabel(company)]);
    case 'sector': return Object.entries(sectors).map(([id, title]) => [id, local(title)]);
    case 'country': return Object.entries(countries).map(([id, title]) => [id, local(title)]);
    case 'event': return news.map(event => [String(event.id), local(event.copy)[0]]);
    default: return [];
  }
}

function select(label, id, options, selected) {
  const wrapper = node('div', null, 'form-row');
  const caption = node('label', label);
  caption.htmlFor = id;
  const input = node('select');
  input.id = id;
  input.append(...options.map(([value, title]) => new Option(title, value)));
  if (selected) input.value = selected;
  wrapper.append(caption, input);
  return {wrapper, input};
}

function matches(event, {type, value}) {
  if (type === 'event') return String(event.id) === value;
  if (type === 'country') return event.country === value;
  if (type === 'company') return event.associated.includes(value);
  return type === 'sector' && (event.category === value ||
    event.associated.some(ticker => companyByTicker.get(ticker)?.sector === value));
}

function watchlist() {
  const panel = node('section');
  const type = select(t('kind'), 'watch-kind', kindValues.map(key => [key, t(key)]), kind);
  const choice = select(t('choice'), 'watch-choice', options(kind));
  const addButton = button(t('add'), () => {
    if (!choice.input.value) return;
    add(kind, choice.input.value);
    updateResults();
  });
  const list = node('ul', null, 'watch-list');
  const results = node('div');
  const labels = Object.fromEntries(kindValues.map(key => [key, new Map(options(key))]));
  function updateResults() {
    list.replaceChildren();
    for (const [index, item] of watch.entries()) {
      const title = labels[item?.type]?.get(item.value);
      if (!title) continue;
      const li = node('li');
      const remove = button(t('remove'), () => {
        watch.splice(index, 1);
        write('watch', watch);
        updateResults();
        (list.querySelector('button') || choice.input).focus();
      });
      remove.setAttribute('aria-label', `${t('remove')} ${title}`);
      li.append(node('span', `${t(item.type)} · ${title}`), remove);
      list.append(li);
    }
    addButton.disabled = marked(kind, choice.input.value);
    const matching = news.filter(event => watch.some(item => item && matches(event, item)));
    results.replaceChildren(node('h2', t('watchNews')));
    if (matching.length) results.append(...matching.map(story));
    else results.append(node('p', t(list.childElementCount ? 'noMatches' : 'emptyWatch')));
  }
  type.input.addEventListener('change', () => {
    kind = type.input.value;
    choice.input.replaceChildren(...options(kind).map(([value, title]) => new Option(title, value)));
    addButton.disabled = marked(kind, choice.input.value);
  });
  choice.input.addEventListener('change', () => { addButton.disabled = marked(kind, choice.input.value); });
  choice.wrapper.append(addButton);
  panel.append(node('h2', t('watch')), type.wrapper, choice.wrapper, list, results);
  updateResults();
  return [panel];
}

function toggle(key) {
  const label = node('label', null, 'settings-row');
  const input = node('input');
  input.type = 'checkbox';
  input.checked = read(key, key === 'digest' && !!savePush) === true;
  input.addEventListener('change', async () => {
    write(key, input.checked);
    if (!savePush) return;
    const status = $('push-status');
    try {
      await savePush({digest: read('digest', true), urgent: read('urgent', false)});
      if (status) status.textContent = t('pushSaved');
    } catch {
      if (status) status.textContent = t('pushFailed');
    }
  });
  label.append(input, node('span', t(key)));
  return label;
}

function settings() {
  const panel = node('section');
  const language = select(t('language'), 'language', [['ru', 'Русский'], ['en', 'English'], ['es', 'Español']], lang);
  language.input.addEventListener('change', () => {
    lang = language.input.value;
    write('language', lang);
    render();
    $('language').focus();
  });
  const pushStatus = node('p', t(savePush ? 'pushReady' : 'noPush'), 'meta');
  pushStatus.id = 'push-status';
  pushStatus.setAttribute('role', 'status');
  panel.append(node('h2', t('settings')), language.wrapper, toggle('urgent'), toggle('digest'), pushStatus);
  const sources = node('section');
  const timestamp = updated ? `${dateLabel(updated.slice(0, 10))} ${updated.slice(11, 16)} UTC` : '—';
  sources.append(node('h2', t('sources')),
    node('p', `${t('updated')} · ${timestamp}`),
    node('p', `Google Gemini · ${t(aiStatus === 'attempted' ? 'aiReview' : 'aiUnavailable')}`));
  const list = node('ul', null, 'watch-list');
  for (const source of sourceStatuses) {
    list.append(node('li', `${source.name} · ${t(source.ok ? 'available' : 'unavailable')}`));
  }
  sources.append(list);
  return [panel, sources];
}

function updateClock() {
  const market = marketAt();
  $('clock').textContent = `${market.clock} ET`;
  $('market-session').textContent = local(['Основная торговая сессия', 'Regular trading session', 'Sesión regular']);
  $('market-state').textContent = t(market.state);
  $('market-next').textContent = market.date
    ? `${t(market.state === 'open' ? 'nextClose' : 'nextOpen')} · ${dateLabel(market.date)} ${market.time} ET`
    : t('noNext');
}

function render() {
  document.documentElement.lang = lang;
  const nav = $('sections');
  nav.setAttribute('aria-label', t('sections'));
  nav.replaceChildren(...Object.entries({today, watch: watchlist, settings}).map(([key]) => {
    const tab = button(t(key), () => {
      if (section === key) return;
      section = key;
      render();
      $('sections').querySelector('[aria-current]').focus();
      window.scrollTo(0, 0);
    });
    if (section === key) tab.setAttribute('aria-current', 'page');
    return tab;
  }));
  const pages = {today, watch: watchlist, settings};
  const content = $('content');
  content.replaceChildren(...pages[section]());
  if (feedError || offline || updated && Date.now() - Date.parse(updated) > 4 * 3600000) {
    content.prepend(node('p', t(feedError ? 'feedError' : 'stale'), 'notice'));
  }
  $('notice').textContent = t('footer');
  updateClock();
}

render();
let refreshing = false;
async function refresh() {
  if (refreshing) return;
  refreshing = true;
  try {
    await loadFeed();
    feedError = false;
  } catch {
    feedError = true;
  } finally {
    refreshing = false;
    render();
  }
}
refresh();
subscriptionSettings().then(save => {
  savePush = save;
  if (save && section === 'settings') render();
}).catch(() => {});
window.addEventListener('online', refresh);
document.addEventListener('visibilitychange', () => {
  if (!document.hidden) refresh();
});
setInterval(updateClock, 1000);
if ('serviceWorker' in navigator) {
  navigator.serviceWorker.register(new URL('./sw.js', import.meta.url)).catch(() => {});
}
