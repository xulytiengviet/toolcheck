/**
 * Minimal OpenAlex client used by ToolCheck.
 * Current API guidance: per_page <= 100, optional API key via Bearer token.
 * @see https://help.openalex.org/api/authentication/
 */

const BASE_URL = 'https://api.openalex.org';
const PER_PAGE = 100;
const MAX_RETRIES = 4;
const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

let apiKey = '';

export class OpenAlexError extends Error {
  constructor(message, { status = 0, code = 'OPENALEX_ERROR' } = {}) {
    super(message);
    this.name = 'OpenAlexError';
    this.status = status;
    this.code = code;
  }
}

export function setApiKey(value) {
  apiKey = String(value || '').trim();
}

export function getApiKey() {
  return apiKey;
}

function buildUrl(path, parameters = {}) {
  const url = new URL(path, BASE_URL);
  Object.entries(parameters).forEach(([key, value]) => {
    if (value !== undefined && value !== null && value !== '') {
      url.searchParams.set(key, String(value));
    }
  });
  return url;
}

async function getJson(path, parameters = {}, { signal } = {}) {
  const url = buildUrl(path, parameters);
  let lastError;

  for (let attempt = 0; attempt <= MAX_RETRIES; attempt += 1) {
    if (signal?.aborted) throw new DOMException('Đã hủy yêu cầu', 'AbortError');

    try {
      const headers = apiKey ? { Authorization: `Bearer ${apiKey}` } : {};
      const response = await fetch(url, { headers, signal, mode: 'cors' });

      if (response.ok) return response.json();

      const body = await response.text().catch(() => '');
      if (response.status === 401 || response.status === 403) {
        throw new OpenAlexError('Khóa API OpenAlex không hợp lệ hoặc không có quyền truy cập.', {
          status: response.status,
          code: 'AUTH',
        });
      }

      if (response.status === 429 || response.status >= 500) {
        lastError = new OpenAlexError(
          response.status === 429
            ? 'Đã vượt hạn mức OpenAlex. Hãy thêm khóa API miễn phí hoặc thử lại sau.'
            : `OpenAlex tạm thời không sẵn sàng (HTTP ${response.status}).`,
          { status: response.status, code: response.status === 429 ? 'RATE_LIMIT' : 'UPSTREAM' },
        );
        if (attempt < MAX_RETRIES) {
          await sleep(Math.min(8000, 500 * (2 ** attempt)));
          continue;
        }
        throw lastError;
      }

      throw new OpenAlexError(
        `OpenAlex từ chối truy vấn (HTTP ${response.status})${body ? `: ${body.slice(0, 160)}` : ''}`,
        { status: response.status, code: 'REQUEST' },
      );
    } catch (error) {
      if (error.name === 'AbortError' || error instanceof OpenAlexError) throw error;
      lastError = new OpenAlexError(
        'Không thể kết nối OpenAlex. Hãy kiểm tra Internet, CORS hoặc tiện ích chặn mạng.',
        { code: 'NETWORK' },
      );
      if (attempt < MAX_RETRIES) {
        await sleep(Math.min(8000, 500 * (2 ** attempt)));
        continue;
      }
    }
  }

  throw lastError || new OpenAlexError('Không thể đọc dữ liệu OpenAlex.');
}

export function shortOpenAlexId(value) {
  return String(value || '').replace(/^https?:\/\/openalex\.org\//i, '');
}

export function normalizeSource(source) {
  const primaryIssn = source.issn_l || source.issn?.[0] || '';
  return {
    id: shortOpenAlexId(source.id),
    displayName: source.display_name || 'Không rõ tên',
    type: source.type || 'source',
    issnL: primaryIssn,
    issns: Array.isArray(source.issn) ? source.issn : (primaryIssn ? [primaryIssn] : []),
    publisher: source.host_organization_name || source.host_organization_lineage_names?.[0] || 'Chưa có dữ liệu',
    worksCount: Number(source.works_count || 0),
    citedByCount: Number(source.cited_by_count || 0),
    hIndex: Number(source.summary_stats?.h_index || 0),
    i10Index: Number(source.summary_stats?.i10_index || 0),
    twoYearMeanCitedness: Number(source.summary_stats?.['2yr_mean_citedness'] || 0),
    isOa: Boolean(source.is_oa),
    isInDoaj: Boolean(source.is_in_doaj),
    apcUsd: source.apc_usd == null ? null : Number(source.apc_usd),
    homepageUrl: source.homepage_url || '',
    countsByYear: Array.isArray(source.counts_by_year) ? source.counts_by_year : [],
    raw: source,
  };
}

export async function searchSources(query, { signal, limit = 8 } = {}) {
  const value = String(query || '').trim();
  if (!value) return [];

  const compactIssn = value.toUpperCase().replace(/[^0-9X]/g, '');
  const parameters = { per_page: Math.min(limit, 25) };

  if (/^\d{7}[\dX]$/.test(compactIssn)) {
    parameters.filter = `issn:${compactIssn.slice(0, 4)}-${compactIssn.slice(4)}`;
  } else if (/^S\d+$/i.test(value)) {
    return [await getSourceById(value, { signal })];
  } else {
    parameters.search = value;
  }

  const data = await getJson('/sources', parameters, { signal });
  return (data.results || []).map(normalizeSource);
}

export async function getSourceById(sourceId, { signal } = {}) {
  const id = shortOpenAlexId(sourceId);
  const data = await getJson(`/sources/${encodeURIComponent(id)}`, {}, { signal });
  return normalizeSource(data);
}

/**
 * Fetch at most maxWorks recent records, newest first. ToolCheck intentionally
 * samples instead of downloading an entire large journal in the browser.
 */
export async function fetchRecentWorks(sourceId, {
  signal,
  maxWorks = 1000,
  yearsBack = 6,
  onProgress,
} = {}) {
  const id = shortOpenAlexId(sourceId);
  const currentYear = new Date().getUTCFullYear();
  const fromYear = currentYear - Math.max(1, yearsBack) + 1;
  const results = [];
  let cursor = '*';
  let estimatedTotal = null;

  while (cursor && results.length < maxWorks) {
    const data = await getJson('/works', {
      filter: `primary_location.source.id:${id},from_publication_date:${fromYear}-01-01`,
      select: 'id,doi,display_name,publication_year,type,cited_by_count,is_retracted,authorships,open_access',
      sort: 'publication_date:desc',
      per_page: Math.min(PER_PAGE, maxWorks - results.length),
      cursor,
    }, { signal });

    if (estimatedTotal === null) estimatedTotal = Number(data.meta?.count || 0);
    const page = Array.isArray(data.results) ? data.results : [];
    if (!page.length) break;

    results.push(...page);
    cursor = data.meta?.next_cursor || null;
    onProgress?.({
      fetched: results.length,
      target: Math.min(maxWorks, estimatedTotal || maxWorks),
      estimatedTotal,
      fromYear,
    });
  }

  return {
    works: results.slice(0, maxWorks),
    estimatedTotal: estimatedTotal ?? results.length,
    fromYear,
    truncated: Boolean(cursor) || (estimatedTotal != null && estimatedTotal > results.length),
  };
}
