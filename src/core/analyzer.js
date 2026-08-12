const clamp = (value, min = 0, max = 1) => Math.min(max, Math.max(min, value));
const round = (value, digits = 1) => Number(Number(value || 0).toFixed(digits));

export function normalizeIssn(input) {
  const compact = String(input || '').trim().toUpperCase().replace(/[^0-9X]/g, '');
  if (!/^\d{7}[\dX]$/.test(compact)) return null;
  return `${compact.slice(0, 4)}-${compact.slice(4)}`;
}

export function calculateIssnCheckDigit(firstSeven) {
  const digits = String(firstSeven || '').replace(/\D/g, '');
  if (digits.length !== 7) return null;
  const sum = [...digits].reduce((total, digit, index) => total + Number(digit) * (8 - index), 0);
  const remainder = 11 - (sum % 11);
  if (remainder === 10) return 'X';
  if (remainder === 11) return '0';
  return String(remainder);
}

export function isValidIssn(input) {
  const normalized = normalizeIssn(input);
  if (!normalized) return false;
  const compact = normalized.replace('-', '');
  return calculateIssnCheckDigit(compact.slice(0, 7)) === compact[7];
}

function increment(map, key, amount = 1) {
  if (!key) return;
  map.set(key, (map.get(key) || 0) + amount);
}

function topRows(map, limit = 8) {
  return [...map.entries()]
    .map(([key, entry]) => {
      if (typeof entry === 'number') return { id: key, name: key, count: entry };
      return { id: key, name: entry.name || key, count: entry.count || 0 };
    })
    .sort((a, b) => b.count - a.count || a.name.localeCompare(b.name))
    .slice(0, limit);
}

function incrementEntity(map, id, name) {
  if (!id) return;
  const current = map.get(id) || { name: name || id, count: 0 };
  current.count += 1;
  if (name) current.name = name;
  map.set(id, current);
}

export function aggregateWorks(works = []) {
  const yearCounts = new Map();
  const typeCounts = new Map();
  const countryCounts = new Map();
  const institutionCounts = new Map();
  const authorCounts = new Map();

  let worksWithCountry = 0;
  let worksWithInstitution = 0;
  let worksWithAuthor = 0;
  let retractedCount = 0;
  let citedByInSample = 0;
  let openAccessCount = 0;

  for (const work of works) {
    const year = Number(work.publication_year);
    if (Number.isInteger(year)) increment(yearCounts, String(year));

    const type = String(work.type || 'other').replace(/^https?:\/\/openalex\.org\/types\//, '') || 'other';
    increment(typeCounts, type.toLowerCase());
    if (work.is_retracted) retractedCount += 1;
    citedByInSample += Number(work.cited_by_count || 0);
    if (work.open_access?.is_oa) openAccessCount += 1;

    const countries = new Set();
    const institutions = new Map();
    const authors = new Map();

    for (const authorship of (Array.isArray(work.authorships) ? work.authorships : [])) {
      const authorId = authorship?.author?.id || authorship?.author?.display_name;
      if (authorId) authors.set(authorId, authorship?.author?.display_name || authorId);

      for (const institution of (Array.isArray(authorship?.institutions) ? authorship.institutions : [])) {
        const country = String(institution?.country_code || '').toUpperCase();
        if (country) countries.add(country);
        const institutionId = institution?.id || institution?.display_name;
        if (institutionId) institutions.set(institutionId, institution?.display_name || institutionId);
      }
    }

    if (countries.size) worksWithCountry += 1;
    if (institutions.size) worksWithInstitution += 1;
    if (authors.size) worksWithAuthor += 1;
    countries.forEach((country) => increment(countryCounts, country));
    institutions.forEach((name, id) => incrementEntity(institutionCounts, id, name));
    authors.forEach((name, id) => incrementEntity(authorCounts, id, name));
  }

  const total = works.length;
  const years = [...yearCounts.entries()]
    .map(([year, count]) => ({ year: Number(year), count }))
    .sort((a, b) => a.year - b.year);
  const countries = topRows(countryCounts, 10);
  const institutions = topRows(institutionCounts, 10);
  const authors = topRows(authorCounts, 10);
  const types = topRows(typeCounts, 8);

  const withDenominator = (rows, denominator = total) => rows.map((row) => ({
    ...row,
    share: denominator ? round((row.count / denominator) * 100, 1) : 0,
  }));

  return {
    total,
    years,
    types: withDenominator(types, total),
    // Concentration must be calculated only among works with attribution.
    // Dividing by all works would make missing metadata look like diversity.
    countries: withDenominator(countries, worksWithCountry),
    institutions: withDenominator(institutions, worksWithInstitution),
    authors: withDenominator(authors, worksWithAuthor),
    worksWithCountry,
    worksWithInstitution,
    worksWithAuthor,
    attributionCoverage: total ? round((worksWithCountry / total) * 100, 1) : 0,
    institutionCoverage: total ? round((worksWithInstitution / total) * 100, 1) : 0,
    authorCoverage: total ? round((worksWithAuthor / total) * 100, 1) : 0,
    retractedCount,
    retractionRate: total ? round((retractedCount / total) * 100, 2) : 0,
    citedByInSample,
    openAccessCount,
    openAccessShare: total ? round((openAccessCount / total) * 100, 1) : 0,
  };
}

/**
 * Build a year series from source-level OpenAlex counts. The current calendar
 * year is deliberately excluded because it is incomplete and must not be
 * compared with a full previous year as if it were a year-on-year decline.
 */
export function buildSourceYearSeries(countsByYear = [], {
  currentYear = new Date().getUTCFullYear(),
  maxYears = 8,
} = {}) {
  return (Array.isArray(countsByYear) ? countsByYear : [])
    .map((row) => ({
      year: Number(row?.year),
      count: Number(row?.works_count ?? row?.count),
    }))
    .filter((row) => Number.isInteger(row.year)
      && row.year < currentYear
      && Number.isFinite(row.count)
      && row.count >= 0)
    .sort((a, b) => a.year - b.year)
    .slice(-Math.max(2, maxYears));
}

export function calculateTrend(years = []) {
  const usable = years.filter((row) => Number.isFinite(row.count) && row.count >= 0).slice(-6);
  if (usable.length < 2) return { growthRate: null, stability: 0.5, volatility: null };

  const previous = usable.at(-2).count;
  const latest = usable.at(-1).count;
  const growthRate = previous > 0 ? round(((latest - previous) / previous) * 100, 1) : null;

  const changes = [];
  for (let index = 1; index < usable.length; index += 1) {
    const base = usable[index - 1].count;
    if (base > 0) changes.push((usable[index].count - base) / base);
  }
  if (!changes.length) return { growthRate, stability: 0.5, volatility: null };

  const mean = changes.reduce((sum, value) => sum + value, 0) / changes.length;
  const variance = changes.reduce((sum, value) => sum + ((value - mean) ** 2), 0) / changes.length;
  const volatility = Math.sqrt(variance);
  const stability = clamp(1 - (volatility / 1.25));

  return { growthRate, stability: round(stability, 3), volatility: round(volatility, 3) };
}

function scoreLabel(score) {
  if (score >= 80) return { label: 'Dữ liệu rất rõ', summary: 'Hồ sơ có nhiều trường kiểm chứng được; vẫn cần thẩm định thủ công.' };
  if (score >= 65) return { label: 'Dữ liệu khá rõ', summary: 'Có nền tảng tốt để sàng lọc, nhưng còn một số điểm cần đối chiếu.' };
  if (score >= 45) return { label: 'Cần kiểm tra thêm', summary: 'Độ phủ hoặc tính nhất quán dữ liệu còn hạn chế.' };
  return { label: 'Dữ liệu còn mỏng', summary: 'Chưa đủ dữ liệu để đưa ra nhận định đáng tin cậy.' };
}

function concentrationScore(aggregate) {
  const country = (aggregate.countries[0]?.share || 0) / 100;
  const institution = (aggregate.institutions[0]?.share || 0) / 100;
  const author = (aggregate.authors[0]?.share || 0) / 100;
  return clamp(1 - ((country * .45) + (institution * .35) + (author * .20)));
}

export function buildAssessment(source, aggregate, { truncated = false, estimatedTotal = 0 } = {}) {
  const primaryIssn = source.issnL || source.issns?.[0] || '';
  const identityScore = (isValidIssn(primaryIssn) ? 10 : 0) + (source.id ? 5 : 0) + (source.publisher && source.publisher !== 'Chưa có dữ liệu' ? 5 : 0);
  const coverageRatio = aggregate.attributionCoverage / 100;
  const coverageScore = round(20 * clamp((coverageRatio * .75) + (aggregate.institutionCoverage / 100 * .25)), 1);
  const diversityScore = round(20 * concentrationScore(aggregate), 1);
  const trend = calculateTrend(aggregate.years);
  const trendScore = round(20 * trend.stability, 1);
  const verifiabilityParts = [
    Boolean(source.issns?.length),
    Boolean(source.homepageUrl),
    Boolean(source.countsByYear?.length),
    source.citedByCount >= 0,
    Boolean(source.raw?.updated_date || source.raw?.created_date || source.id),
  ];
  const verifiabilityScore = verifiabilityParts.filter(Boolean).length * 4;
  const score = Math.round(identityScore + coverageScore + diversityScore + trendScore + verifiabilityScore);
  const labels = scoreLabel(score);

  const signals = [];
  signals.push({
    id: 'issn',
    level: isValidIssn(primaryIssn) ? 'good' : 'risk',
    title: isValidIssn(primaryIssn) ? 'ISSN vượt qua kiểm tra checksum' : 'ISSN không vượt qua kiểm tra checksum',
    detail: primaryIssn || 'Không tìm thấy ISSN-L trong hồ sơ',
    value: isValidIssn(primaryIssn) ? 'Hợp lệ' : 'Kiểm tra lại',
  });

  signals.push({
    id: 'doaj',
    level: source.isInDoaj ? 'good' : 'watch',
    title: source.isInDoaj ? 'OpenAlex ghi nhận trong DOAJ' : 'Chưa thấy tín hiệu DOAJ trên OpenAlex',
    detail: source.isInDoaj ? 'Một tín hiệu truy cập mở có thể kiểm chứng' : 'Không hiện diện không đồng nghĩa tạp chí có vấn đề',
    value: source.isInDoaj ? 'Có' : 'Chưa thấy',
  });

  const coverageLevel = aggregate.attributionCoverage >= 70 ? 'good' : aggregate.attributionCoverage >= 40 ? 'watch' : 'risk';
  signals.push({
    id: 'coverage',
    level: coverageLevel,
    title: 'Độ phủ quốc gia/tổ chức trong mẫu',
    detail: `${aggregate.worksWithCountry}/${aggregate.total} công trình có dữ liệu quốc gia`,
    value: `${aggregate.attributionCoverage}%`,
  });

  const topCountryShare = aggregate.countries[0]?.share || 0;
  signals.push({
    id: 'concentration',
    level: topCountryShare > 70 ? 'risk' : topCountryShare > 50 ? 'watch' : 'good',
    title: 'Mức tập trung đóng góp theo quốc gia',
    detail: aggregate.countries[0] ? `Đứng đầu: ${aggregate.countries[0].name}` : 'Không đủ dữ liệu quốc gia',
    value: aggregate.countries[0] ? `${topCountryShare}%` : '—',
  });

  const growthAbs = Math.abs(trend.growthRate || 0);
  signals.push({
    id: 'growth',
    level: trend.growthRate === null ? 'watch' : growthAbs > 100 ? 'risk' : growthAbs > 50 ? 'watch' : 'good',
    title: 'Biến động sản lượng năm gần nhất',
    detail: trend.growthRate === null ? 'Cần ít nhất hai năm dữ liệu' : 'Biến động lớn cần được giải thích bằng bối cảnh tạp chí',
    value: trend.growthRate === null ? '—' : `${trend.growthRate > 0 ? '+' : ''}${trend.growthRate}%`,
  });

  const retractionLevel = aggregate.retractionRate === 0 ? 'good' : aggregate.retractionRate < 1 ? 'watch' : 'risk';
  signals.push({
    id: 'retraction',
    level: retractionLevel,
    title: 'Cờ rút bài trong mẫu gần đây',
    detail: 'Dựa trên trường is_retracted của OpenAlex, có thể chưa đầy đủ',
    value: `${aggregate.retractedCount}/${aggregate.total}`,
  });

  return {
    score,
    ...labels,
    components: {
      identity: identityScore,
      coverage: coverageScore,
      diversity: diversityScore,
      trend: trendScore,
      verifiability: verifiabilityScore,
    },
    trend,
    signals,
    sample: {
      size: aggregate.total,
      estimatedTotal,
      truncated,
    },
  };
}

export function analyzeJournal(source, sample) {
  const aggregate = aggregateWorks(sample.works || []);
  const sampleYears = aggregate.years;
  const sourceYears = buildSourceYearSeries(source.countsByYear);
  const trendUsesSourceSeries = sourceYears.length >= 2;
  if (trendUsesSourceSeries) aggregate.years = sourceYears;
  aggregate.sampleYears = sampleYears;
  const assessment = buildAssessment(source, aggregate, sample);
  const sampledPublicationYears = (sample.works || [])
    .map((work) => Number(work.publication_year))
    .filter(Number.isInteger);
  return {
    generatedAt: new Date().toISOString(),
    methodologyVersion: '1.0.1',
    source,
    sample: {
      fromYear: sample.fromYear,
      actualFromYear: sampledPublicationYears.length ? Math.min(...sampledPublicationYears) : null,
      actualToYear: sampledPublicationYears.length ? Math.max(...sampledPublicationYears) : null,
      estimatedTotal: sample.estimatedTotal,
      truncated: sample.truncated,
      trendBasis: trendUsesSourceSeries
        ? 'source_counts_by_year_completed_years'
        : 'recent_works_sample',
    },
    aggregate,
    assessment,
  };
}
