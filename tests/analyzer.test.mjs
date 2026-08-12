import test from 'node:test';
import assert from 'node:assert/strict';
import {
  aggregateWorks,
  analyzeJournal,
  calculateIssnCheckDigit,
  isValidIssn,
  normalizeIssn,
} from '../src/core/analyzer.js';

test('chuẩn hóa và xác minh checksum ISSN', () => {
  assert.equal(normalizeIssn('00280836'), '0028-0836');
  assert.equal(normalizeIssn(' 0034-6861 '), '0034-6861');
  assert.equal(calculateIssnCheckDigit('0028083'), '6');
  assert.equal(isValidIssn('0028-0836'), true);
  assert.equal(isValidIssn('0028-0837'), false);
  assert.equal(normalizeIssn('Nature'), null);
});

const works = [
  {
    publication_year: 2025,
    type: 'article',
    cited_by_count: 10,
    is_retracted: false,
    open_access: { is_oa: true },
    authorships: [
      {
        author: { id: 'A1', display_name: 'Nguyễn An' },
        institutions: [{ id: 'I1', display_name: 'Đại học A', country_code: 'VN' }],
      },
    ],
  },
  {
    publication_year: 2026,
    type: 'review',
    cited_by_count: 4,
    is_retracted: true,
    open_access: { is_oa: false },
    authorships: [
      {
        author: { id: 'A1', display_name: 'Nguyễn An' },
        institutions: [{ id: 'I1', display_name: 'Đại học A', country_code: 'VN' }],
      },
      {
        author: { id: 'A2', display_name: 'Trần Bình' },
        institutions: [{ id: 'I2', display_name: 'Đại học B', country_code: 'SG' }],
      },
    ],
  },
  {
    publication_year: 2026,
    type: 'article',
    cited_by_count: 0,
    is_retracted: false,
    open_access: { is_oa: true },
    authorships: [],
  },
];

test('tổng hợp mẫu không đếm lặp thực thể trong cùng công trình', () => {
  const aggregate = aggregateWorks(works);
  assert.equal(aggregate.total, 3);
  assert.deepEqual(aggregate.years, [{ year: 2025, count: 1 }, { year: 2026, count: 2 }]);
  assert.equal(aggregate.countries[0].name, 'VN');
  assert.equal(aggregate.countries[0].count, 2);
  assert.equal(aggregate.authors[0].count, 2);
  assert.equal(aggregate.retractedCount, 1);
  assert.equal(aggregate.citedByInSample, 14);
  assert.equal(aggregate.openAccessShare, 66.7);
});

test('tạo báo cáo có điểm và tín hiệu giải thích được', () => {
  const source = {
    id: 'S1',
    displayName: 'Tạp chí thử nghiệm',
    type: 'journal',
    issnL: '0028-0836',
    issns: ['0028-0836'],
    publisher: 'Nhà xuất bản thử nghiệm',
    worksCount: 100,
    citedByCount: 200,
    hIndex: 10,
    isOa: true,
    isInDoaj: true,
    apcUsd: null,
    homepageUrl: 'https://example.org',
    countsByYear: [{ year: 2026, works_count: 2 }],
    raw: { updated_date: '2026-08-12' },
  };
  const report = analyzeJournal(source, {
    works,
    fromYear: 2021,
    estimatedTotal: 3,
    truncated: false,
  });
  assert.ok(report.assessment.score >= 0 && report.assessment.score <= 100);
  assert.equal(report.assessment.signals.length, 6);
  assert.equal(report.aggregate.total, 3);
  assert.equal(report.methodologyVersion, '1.0.0');
});
