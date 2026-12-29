const INDIA_OFFSET_MINUTES = 330; // IST is fixed UTC+05:30 with no DST.

function pad2(value) {
  return String(value).padStart(2, "0");
}

/**
 * Parse a YYYY-MM-DD calendar date string into UTC midnight Date.
 * Returns null if the format or calendar day is invalid (e.g. 2026-02-31).
 */
function parseYmd(dateStr) {
  if (typeof dateStr !== "string") return null;
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(dateStr.trim());
  if (!match) return null;

  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);

  if (month < 1 || month > 12 || day < 1 || day > 31) {
    return null;
  }

  const utcDate = new Date(Date.UTC(year, month - 1, day, 0, 0, 0, 0));
  if (
    utcDate.getUTCFullYear() !== year ||
    utcDate.getUTCMonth() !== month - 1 ||
    utcDate.getUTCDate() !== day
  ) {
    return null;
  }

  return utcDate;
}

/**
 * Format a Date (interpreted in UTC) as YYYY-MM-DD.
 */
function formatYmd(date) {
  const d = date instanceof Date ? date : new Date(date);
  return `${d.getUTCFullYear()}-${pad2(d.getUTCMonth() + 1)}-${pad2(d.getUTCDate())}`;
}

/**
 * Current calendar date (YYYY-MM-DD) in India Standard Time (UTC+05:30).
 */
function getTodayIndiaYmd(now = new Date()) {
  const istInstant = new Date(now.getTime() + INDIA_OFFSET_MINUTES * 60 * 1000);
  return formatYmd(istInstant);
}

/**
 * Maximum editable calendar date (YYYY-MM-DD): 18 months ahead of India's today.
 */
function getMaxBookingDateYmd(now = new Date()) {
  const todayYmd = getTodayIndiaYmd(now);
  const [year, month, day] = todayYmd.split("-").map(Number);

  const totalMonths = year * 12 + (month - 1) + 18;
  const targetYear = Math.floor(totalMonths / 12);
  const targetMonth = (totalMonths % 12) + 1;
  const lastDayOfTargetMonth = new Date(Date.UTC(targetYear, targetMonth, 0)).getUTCDate();
  const targetDay = Math.min(day, lastDayOfTargetMonth);

  return `${targetYear}-${pad2(targetMonth)}-${pad2(targetDay)}`;
}

/**
 * Parse YYYY-MM into UTC start/end bounds and all calendar YYYY-MM-DD strings in that month.
 */
function parseMonthParam(monthStr) {
  if (typeof monthStr !== "string") return null;
  const match = /^(\d{4})-(\d{2})$/.exec(monthStr.trim());
  if (!match) return null;

  const year = Number(match[1]);
  const month = Number(match[2]);
  if (month < 1 || month > 12) return null;

  const daysInMonth = new Date(Date.UTC(year, month, 0)).getUTCDate();
  const startDate = new Date(Date.UTC(year, month - 1, 1, 0, 0, 0, 0));
  const endDate = new Date(Date.UTC(year, month - 1, daysInMonth, 0, 0, 0, 0));

  const dates = [];
  for (let day = 1; day <= daysInMonth; day += 1) {
    dates.push(`${year}-${pad2(month)}-${pad2(day)}`);
  }

  return {
    monthKey: `${year}-${pad2(month)}`,
    year,
    month,
    daysInMonth,
    startDate,
    endDate,
    dates
  };
}

module.exports = {
  parseYmd,
  formatYmd,
  getTodayIndiaYmd,
  getMaxBookingDateYmd,
  parseMonthParam
};
