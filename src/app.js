import {
  OpenAlexError,
  fetchRecentWorks,
  getSourceById,
  searchSources,
  setApiKey,
} from './api/openalex.js';
import { analyzeJournal, isValidIssn, normalizeIssn } from './core/analyzer.js';
import { exportCsv, exportJson } from './core/export.js';

const $ = (selector, scope = document) => scope.querySelector(selector);
const $$ = (selector, scope = document) => [...scope.querySelectorAll(selector)];
const numberFormat = new Intl.NumberFormat('vi-VN');
const percentFormat = new Intl.NumberFormat('vi-VN', { maximumFractionDigits: 1 });
const countryNames = typeof Intl.DisplayNames === 'function'
  ? new Intl.DisplayNames(['vi'], { type: 'region' })
  : null;

const state = {
  report: null,
  selectedSource: null,
  analysisController: null,
  suggestionController: null,
  suggestionTimer: null,
  toastTimer: null,
};

const TYPE_LABELS = {
  article: 'Bài báo',
  review: 'Bài tổng quan',
  book: 'Sách',
  'book-chapter': 'Chương sách',
  editorial: 'Xã luận',
  letter: 'Thư',
  erratum: 'Đính chính',
  dataset: 'Bộ dữ liệu',
  paratext: 'Văn bản bổ trợ',
  report: 'Báo cáo',
  other: 'Khác',
};

function text(selector, value) {
  const node = typeof selector === 'string' ? $(selector) : selector;
  if (node) node.textContent = value == null || value === '' ? '—' : String(value);
}

function formatNumber(value) {
  return numberFormat.format(Number(value || 0));
}

function formatType(value) {
  const type = String(value || '').toLowerCase();
  const labels = { journal: 'Tạp chí', repository: 'Kho lưu trữ', conference: 'Kỷ yếu hội nghị', ebookplatform: 'Nền tảng sách điện tử' };
  return labels[type] || (value ? String(value) : 'Nguồn xuất bản');
}

function countryLabel(code) {
  try { return countryNames?.of(code) || code; } catch { return code; }
}

function showToast(message) {
  const toast = $('#toast');
  text(toast, message);
  toast.hidden = false;
  clearTimeout(state.toastTimer);
  state.toastTimer = setTimeout(() => { toast.hidden = true; }, 2600);
}

function showError(title, message) {
  text('#error-title', title);
  text('#error-message', message);
  $('#error-card').hidden = false;
  $('#error-card').scrollIntoView({ behavior: 'smooth', block: 'center' });
}

function hideError() {
  $('#error-card').hidden = true;
}

function setProgress(percent, title, detail) {
  $('#progress-card').hidden = false;
  $('#progress-bar').style.width = `${Math.max(3, Math.min(100, percent))}%`;
  text('#progress-title', title);
  text('#progress-detail', detail);
}

function stopProgress() {
  $('#progress-card').hidden = true;
}

function debounceSuggestions() {
  clearTimeout(state.suggestionTimer);
  state.suggestionTimer = setTimeout(loadSuggestions, 360);
}

async function loadSuggestions() {
  const query = $('#journal-query').value.trim();
  const container = $('#suggestions');
  if (query.length < 3) {
    container.hidden = true;
    return;
  }

  state.suggestionController?.abort();
  state.suggestionController = new AbortController();
  try {
    const sources = await searchSources(query, {
      signal: state.suggestionController.signal,
      limit: 7,
    });
    renderSuggestions(sources);
  } catch (error) {
    if (error.name !== 'AbortError') container.hidden = true;
  }
}

function renderSuggestions(sources) {
  const container = $('#suggestions');
  container.replaceChildren();
  if (!sources.length) {
    container.hidden = true;
    return;
  }

  sources.forEach((source) => {
    const button = document.createElement('button');
    button.className = 'suggestion';
    button.type = 'button';
    button.setAttribute('role', 'option');

    const copy = document.createElement('span');
    const name = document.createElement('strong');
    name.textContent = source.displayName;
    const publisher = document.createElement('small');
    publisher.textContent = source.publisher;
    copy.append(name, publisher);

    const issn = document.createElement('span');
    issn.textContent = source.issnL || source.id;
    button.append(copy, issn);
    button.addEventListener('click', () => {
      state.selectedSource = source;
      $('#journal-query').value = source.issnL || source.displayName;
      container.hidden = true;
      $('#search-form').requestSubmit();
    });
    container.append(button);
  });
  container.hidden = false;
}

function validateDirectIssn(query) {
  const looksLikeIssn = /^[\dXx\s-]{8,10}$/.test(query) && /\d/.test(query);
  if (!looksLikeIssn) return;
  const normalized = normalizeIssn(query);
  if (!normalized || !isValidIssn(normalized)) {
    throw new Error('ISSN không hợp lệ theo checksum ISO 3297. Hãy kiểm tra lại 8 ký tự.');
  }
}

async function resolveSource(query, signal) {
  if (state.selectedSource) {
    const selected = state.selectedSource;
    state.selectedSource = null;
    return getSourceById(selected.id, { signal });
  }
  validateDirectIssn(query);
  const sources = await searchSources(query, { signal, limit: 8 });
  if (!sources.length) throw new Error('Không tìm thấy tạp chí phù hợp trên OpenAlex.');
  return getSourceById(sources[0].id, { signal });
}

async function runAnalysis(query) {
  state.analysisController?.abort();
  state.analysisController = new AbortController();
  const { signal } = state.analysisController;
  hideError();
  $('#results').hidden = true;
  setProgress(8, 'Đang xác minh tạp chí…', 'Kiểm tra ISSN và hồ sơ OpenAlex');

  try {
    const source = await resolveSource(query, signal);
    setProgress(24, 'Đã nhận dạng nguồn xuất bản', `${source.displayName} · ${source.issnL || source.id}`);

    const sample = await fetchRecentWorks(source.id, {
      signal,
      maxWorks: 1000,
      yearsBack: 6,
      onProgress: ({ fetched, target, fromYear }) => {
        const ratio = target ? fetched / target : 0;
        setProgress(
          24 + (ratio * 60),
          'Đang đọc mẫu công trình gần đây…',
          `${formatNumber(fetched)}/${formatNumber(target)} bản ghi · từ năm ${fromYear}`,
        );
      },
    });

    if (!sample.works.length) throw new Error('Nguồn này chưa có công trình gần đây để phân tích.');
    setProgress(90, 'Đang tổng hợp tín hiệu…', 'Tính độ phủ, mức tập trung và xu hướng');
    const report = analyzeJournal(source, sample);
    state.report = report;
    renderReport(report);
    updatePermalink(source.issnL || source.id);
    setProgress(100, 'Hoàn tất', `Đã phân tích ${formatNumber(sample.works.length)} công trình`);
    setTimeout(stopProgress, 350);
  } catch (error) {
    stopProgress();
    if (error.name === 'AbortError') {
      showToast('Đã hủy phân tích');
      return;
    }
    const title = error instanceof OpenAlexError ? 'Lỗi dữ liệu OpenAlex' : 'Không thể hoàn tất kiểm tra';
    showError(title, error.message || 'Đã xảy ra lỗi không xác định.');
  }
}

function updatePermalink(query) {
  const url = new URL(location.href);
  url.searchParams.set('q', query);
  history.replaceState(null, '', url);
}

function renderReport(report) {
  const { source, aggregate, assessment } = report;
  $('#results').hidden = false;

  text('#journal-type', formatType(source.type));
  text('#checked-time', new Intl.DateTimeFormat('vi-VN', { dateStyle: 'medium', timeStyle: 'short' }).format(new Date(report.generatedAt)));
  text('#journal-name', source.displayName);
  text('#journal-publisher', source.publisher);
  text('#journal-issn', source.issnL || source.issns.join(', '));

  $('#score-ring').style.setProperty('--score', assessment.score);
  text('#score-value', assessment.score);
  text('#score-label', assessment.label);
  text('#score-summary', assessment.summary);
  text('#works-count', formatNumber(source.worksCount));
  text('#recent-count', `${formatNumber(aggregate.total)} trong mẫu gần đây`);
  text('#citation-count', formatNumber(source.citedByCount));
  text('#h-index', `h-index: ${formatNumber(source.hIndex)}`);
  text('#oa-value', source.isOa ? 'Có' : `${percentFormat.format(aggregate.openAccessShare)}% mẫu`);
  text('#doaj-value', `DOAJ: ${source.isInDoaj ? 'Có' : 'Chưa thấy'}`);

  text('#sample-badge', `Mẫu ${formatNumber(aggregate.total)} bài`);
  text('#trend-basis', report.sample.trendBasis === 'source_counts_by_year_completed_years'
    ? 'Toàn bộ hồ sơ · chỉ năm hoàn chỉnh'
    : 'Mẫu gần đây · dữ liệu thay thế');
  renderSignals(assessment.signals);

  text('#identity-issn', source.issnL || source.issns.join(', '));
  text('#identity-type', formatType(source.type));
  text('#identity-publisher', source.publisher);
  text('#identity-doaj', source.isInDoaj ? 'Có' : 'Chưa thấy trên OpenAlex');
  text('#identity-apc', Number.isFinite(source.apcUsd) ? `${formatNumber(source.apcUsd)} USD` : 'Chưa có dữ liệu');
  $('#openalex-link').href = `https://openalex.org/sources/${encodeURIComponent(source.id)}`;

  const growth = assessment.trend.growthRate;
  text('#growth-chip', growth == null ? 'Chưa đủ dữ liệu' : `${growth > 0 ? '+' : ''}${growth}% năm gần nhất`);
  renderYearChart(aggregate.years);
  renderTypeDonut(aggregate.types, aggregate.total);
  renderRanking('#country-ranking', aggregate.countries.map((row) => ({ ...row, name: countryLabel(row.name) })));
  renderRanking('#institution-ranking', aggregate.institutions);
  renderRanking('#author-ranking', aggregate.authors);

  text('#retracted-count', aggregate.retractedCount);
  const retractionLevel = aggregate.retractionRate === 0 ? 'good' : aggregate.retractionRate < 1 ? 'watch' : 'risk';
  const pill = $('#retraction-pill');
  pill.className = `risk-pill ${retractionLevel}`;
  text(pill, aggregate.retractionRate === 0 ? 'Chưa thấy trong mẫu' : `${aggregate.retractionRate}% mẫu`);
  text('#retraction-explanation', aggregate.retractionRate === 0
    ? 'Không thấy cờ rút bài trong mẫu đã đọc. Kết quả này không chứng minh toàn bộ lịch sử tạp chí không có bài bị rút.'
    : `OpenAlex gắn cờ ${aggregate.retractedCount} công trình trong mẫu. Hãy mở hồ sơ từng bài và đối chiếu cơ sở dữ liệu rút bài trước khi kết luận.`);

  $('#results').scrollIntoView({ behavior: 'smooth', block: 'start' });
}

function renderSignals(signals) {
  const container = $('#signal-list');
  container.replaceChildren();
  const symbol = { good: '✓', watch: '!', risk: '×' };
  signals.forEach((signal) => {
    const row = document.createElement('div');
    row.className = 'signal-item';
    row.dataset.level = signal.level;

    const status = document.createElement('span');
    status.className = 'signal-status';
    status.textContent = symbol[signal.level] || '•';

    const copy = document.createElement('div');
    const title = document.createElement('strong');
    title.textContent = signal.title;
    const detail = document.createElement('small');
    detail.textContent = signal.detail;
    copy.append(title, detail);

    const value = document.createElement('span');
    value.className = 'signal-value';
    value.textContent = signal.value;
    row.append(status, copy, value);
    container.append(row);
  });
}

function renderYearChart(years) {
  const container = $('#year-chart');
  container.replaceChildren();
  const usable = years.slice(-10);
  if (!usable.length) {
    text(container, 'Chưa có dữ liệu theo năm.');
    return;
  }
  const max = Math.max(...usable.map((row) => row.count), 1);
  const chart = document.createElement('div');
  chart.className = 'bar-chart';
  chart.style.setProperty('--bars', usable.length);
  usable.forEach((row) => {
    const column = document.createElement('div');
    column.className = 'bar-column';
    column.dataset.value = formatNumber(row.count);
    const height = Math.max(2, (row.count / max) * 88);
    column.style.setProperty('--height', `${height}%`);
    const bar = document.createElement('span');
    bar.className = 'bar';
    bar.style.height = `${height}%`;
    const year = document.createElement('small');
    year.textContent = row.year;
    column.append(bar, year);
    chart.append(column);
  });
  container.append(chart);
}

function renderTypeDonut(types, total) {
  const donut = $('#type-donut');
  const legend = $('#type-legend');
  legend.replaceChildren();
  const palette = ['#56a8ff', '#40d9a0', '#ff9e43', '#b58cff', '#f8cb58', '#ff6b74', '#57c4d8', '#8294aa'];
  const visible = types.slice(0, 6);
  let cursor = 0;
  const segments = visible.map((row, index) => {
    const start = cursor;
    const end = cursor + (total ? (row.count / total) * 100 : 0);
    cursor = end;
    return `${palette[index]} ${start}% ${end}%`;
  });
  if (cursor < 100) segments.push(`var(--surface-3) ${cursor}% 100%`);
  donut.style.background = `conic-gradient(${segments.join(',')})`;
  text($('span', donut), `${formatNumber(total)} công trình`);

  visible.forEach((row, index) => {
    const item = document.createElement('div');
    item.className = 'legend-row';
    const dot = document.createElement('span');
    dot.className = 'legend-dot';
    dot.style.background = palette[index];
    const label = document.createElement('span');
    label.textContent = TYPE_LABELS[row.name] || row.name;
    const value = document.createElement('span');
    value.textContent = `${row.share}%`;
    item.append(dot, label, value);
    legend.append(item);
  });
}

function renderRanking(selector, rows) {
  const container = $(selector);
  container.replaceChildren();
  if (!rows.length) {
    text(container, 'Chưa đủ dữ liệu để xếp hạng.');
    return;
  }
  const max = Math.max(...rows.map((row) => row.count), 1);
  rows.slice(0, 7).forEach((row, index) => {
    const item = document.createElement('div');
    item.className = 'rank-row';
    const number = document.createElement('span');
    number.className = 'rank-number';
    number.textContent = String(index + 1).padStart(2, '0');
    const label = document.createElement('span');
    label.className = 'rank-label';
    label.title = row.name;
    label.textContent = row.name;
    const value = document.createElement('span');
    value.className = 'rank-value';
    value.textContent = formatNumber(row.count);
    const track = document.createElement('span');
    track.className = 'rank-track';
    const fill = document.createElement('span');
    fill.style.width = `${(row.count / max) * 100}%`;
    track.append(fill);
    item.append(number, label, value, track);
    container.append(item);
  });
}

function switchTab(name) {
  $$('[role="tab"]').forEach((tab) => {
    const active = tab.dataset.tab === name;
    tab.setAttribute('aria-selected', String(active));
    tab.tabIndex = active ? 0 : -1;
  });
  $$('.tab-panel').forEach((panel) => { panel.hidden = panel.id !== `panel-${name}`; });
}

function setupTheme() {
  const stored = localStorage.getItem('toolcheck.theme');
  const preferred = matchMedia('(prefers-color-scheme: light)').matches ? 'light' : 'dark';
  document.documentElement.dataset.theme = stored || preferred;
  $('#theme-toggle').addEventListener('click', () => {
    const next = document.documentElement.dataset.theme === 'dark' ? 'light' : 'dark';
    document.documentElement.dataset.theme = next;
    localStorage.setItem('toolcheck.theme', next);
  });
}

function setupApiKey() {
  const stored = localStorage.getItem('toolcheck.openalexApiKey') || '';
  $('#api-key').value = stored;
  setApiKey(stored);
  $('#api-settings-toggle').addEventListener('click', () => {
    const panel = $('#api-settings');
    panel.hidden = !panel.hidden;
    if (!panel.hidden) $('#api-key').focus();
  });
  $('#save-api-key').addEventListener('click', () => {
    const value = $('#api-key').value.trim();
    setApiKey(value);
    if (value) localStorage.setItem('toolcheck.openalexApiKey', value);
    else localStorage.removeItem('toolcheck.openalexApiKey');
    showToast(value ? 'Đã lưu khóa API trong trình duyệt này' : 'Đã xóa khóa API cục bộ');
    $('#api-settings').hidden = true;
  });
}

function setupEvents() {
  const input = $('#journal-query');
  input.addEventListener('input', () => {
    state.selectedSource = null;
    $('#clear-search').hidden = !input.value;
    debounceSuggestions();
  });

  input.addEventListener('keydown', (event) => {
    if (event.key === 'Escape') $('#suggestions').hidden = true;
    if (event.key === 'ArrowDown' && !$('#suggestions').hidden) {
      event.preventDefault();
      $('.suggestion', $('#suggestions'))?.focus();
    }
  });

  $('#suggestions').addEventListener('keydown', (event) => {
    if (!['ArrowDown', 'ArrowUp'].includes(event.key)) return;
    event.preventDefault();
    const items = $$('.suggestion', $('#suggestions'));
    const current = items.indexOf(document.activeElement);
    const next = event.key === 'ArrowDown'
      ? items[(current + 1) % items.length]
      : items[(current - 1 + items.length) % items.length];
    next?.focus();
  });

  $('#clear-search').addEventListener('click', () => {
    input.value = '';
    input.focus();
    $('#clear-search').hidden = true;
    $('#suggestions').hidden = true;
  });

  $('#search-form').addEventListener('submit', (event) => {
    event.preventDefault();
    const query = input.value.trim();
    if (!query) {
      showError('Thiếu thông tin', 'Hãy nhập ISSN hoặc tên tạp chí cần kiểm tra.');
      input.focus();
      return;
    }
    $('#suggestions').hidden = true;
    runAnalysis(query);
  });

  $$('.example-query').forEach((button) => button.addEventListener('click', () => {
    input.value = button.dataset.query;
    $('#clear-search').hidden = false;
    $('#search-form').requestSubmit();
  }));

  $('#cancel-button').addEventListener('click', () => state.analysisController?.abort());
  $('#close-error').addEventListener('click', hideError);
  $$('[data-scroll]').forEach((button) => button.addEventListener('click', () => {
    $(`#${button.dataset.scroll}`)?.scrollIntoView({ behavior: 'smooth' });
  }));

  $$('[role="tab"]').forEach((tab) => tab.addEventListener('click', () => switchTab(tab.dataset.tab)));

  $('#copy-link').addEventListener('click', async () => {
    try {
      await navigator.clipboard.writeText(location.href);
      showToast('Đã sao chép liên kết kết quả');
    } catch {
      showToast('Không thể truy cập clipboard; hãy sao chép URL trên thanh địa chỉ');
    }
  });

  $('#export-button').addEventListener('click', () => {
    const menu = $('#export-menu');
    menu.hidden = !menu.hidden;
    $('#export-button').setAttribute('aria-expanded', String(!menu.hidden));
  });

  $$('[data-export]').forEach((button) => button.addEventListener('click', () => {
    $('#export-menu').hidden = true;
    $('#export-button').setAttribute('aria-expanded', 'false');
    if (!state.report) return;
    if (button.dataset.export === 'json') exportJson(state.report);
    if (button.dataset.export === 'csv') exportCsv(state.report);
    if (button.dataset.export === 'print') window.print();
  }));

  document.addEventListener('click', (event) => {
    if (!event.target.closest('.search-input-wrap')) $('#suggestions').hidden = true;
    if (!event.target.closest('.menu-wrap')) {
      $('#export-menu').hidden = true;
      $('#export-button').setAttribute('aria-expanded', 'false');
    }
  });
}

function bootFromUrl() {
  const query = new URL(location.href).searchParams.get('q');
  if (!query) return;
  $('#journal-query').value = query;
  $('#clear-search').hidden = false;
  runAnalysis(query);
}

function registerServiceWorker() {
  if ('serviceWorker' in navigator && (location.protocol === 'https:' || location.hostname === 'localhost')) {
    navigator.serviceWorker.register('./service-worker.js').catch(() => {});
  }
}

setupTheme();
setupApiKey();
setupEvents();
registerServiceWorker();
bootFromUrl();
