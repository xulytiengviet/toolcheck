function safeFilename(value) {
  return String(value || 'tap-chi')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '')
    .slice(0, 70) || 'tap-chi';
}

function csvCell(value) {
  let text = value == null ? '' : String(value);
  // Prevent spreadsheet formula injection in exported user/upstream strings.
  if (/^[=+\-@]/.test(text)) text = `'${text}`;
  return `"${text.replace(/"/g, '""')}"`;
}

function download(content, mimeType, filename) {
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = filename;
  document.body.append(anchor);
  anchor.click();
  anchor.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export function exportJson(report) {
  const name = safeFilename(report?.source?.displayName);
  download(
    `${JSON.stringify(report, null, 2)}\n`,
    'application/json;charset=utf-8',
    `toolcheck-${name}.json`,
  );
}

export function toCsv(report) {
  const rows = [
    ['nhom', 'chi_so', 'gia_tri', 'ghi_chu'],
    ['ho_so', 'ten_tap_chi', report.source.displayName, 'OpenAlex'],
    ['ho_so', 'issn_l', report.source.issnL, ''],
    ['ho_so', 'nha_xuat_ban', report.source.publisher, ''],
    ['ho_so', 'cong_trinh_openalex', report.source.worksCount, ''],
    ['ho_so', 'luot_trich_dan', report.source.citedByCount, ''],
    ['danh_gia', 'diem_minh_bach', report.assessment.score, 'Không phải điểm chất lượng tạp chí'],
    ['mau', 'so_cong_trinh', report.aggregate.total, `Từ năm ${report.sample.fromYear || ''}`],
    ['mau', 'do_phu_quoc_gia_pct', report.aggregate.attributionCoverage, ''],
    ['mau', 'do_phu_to_chuc_pct', report.aggregate.institutionCoverage, ''],
    ['mau', 'do_phu_tac_gia_pct', report.aggregate.authorCoverage, ''],
    ['mau', 'co_rut_bai', report.aggregate.retractedCount, 'Cờ is_retracted của OpenAlex'],
    ...report.aggregate.years.map((row) => [
      'xu_huong_nam',
      row.year,
      row.count,
      report.sample.trendBasis === 'source_counts_by_year_completed_years'
        ? 'Toàn bộ hồ sơ OpenAlex; năm hoàn chỉnh'
        : 'Số công trình trong mẫu',
    ]),
    ...report.aggregate.countries.map((row) => ['quoc_gia', row.name, row.count, `${row.share}% mẫu`]),
    ...report.aggregate.institutions.map((row) => ['to_chuc', row.name, row.count, `${row.share}% mẫu`]),
    ...report.aggregate.authors.map((row) => ['tac_gia', row.name, row.count, `${row.share}% mẫu`]),
  ];
  return `\uFEFF${rows.map((row) => row.map(csvCell).join(',')).join('\r\n')}\r\n`;
}

export function exportCsv(report) {
  const name = safeFilename(report?.source?.displayName);
  download(toCsv(report), 'text/csv;charset=utf-8', `toolcheck-${name}.csv`);
}
