export const MUHURTHAM_DATES = [
  { date: "2027-01-17", label: "Thai Poosam / Makar", season: "Winter", auspiciousness: "High" },
  { date: "2027-01-22", label: "Pausha Shukla Panchami", season: "Winter", auspiciousness: "High" },
  { date: "2027-01-29", label: "Magha Shukla Dwitiya", season: "Winter", auspiciousness: "Peak" },
  { date: "2027-02-05", label: "Vasant Panchami Eve", season: "Spring", auspiciousness: "Peak" },
  { date: "2027-02-14", label: "Magha Shukla Ashtami", season: "Spring", auspiciousness: "High" },
  { date: "2027-02-19", label: "Rohini Nakshatra", season: "Spring", auspiciousness: "Peak" },
  { date: "2027-02-26", label: "Phalguna Shukla", season: "Spring", auspiciousness: "High" },
  { date: "2027-03-07", label: "Phalguna Uttara", season: "Spring", auspiciousness: "High" },
  { date: "2027-03-14", label: "Meena Sankranti Eve", season: "Spring", auspiciousness: "Standard" },
  { date: "2027-04-18", label: "Chaitra Shukla", season: "Summer", auspiciousness: "Peak" },
  { date: "2027-04-25", label: "Vaishakha Rohini", season: "Summer", auspiciousness: "High" },
  { date: "2027-05-02", label: "Akshaya Tritiya Week", season: "Summer", auspiciousness: "Peak" },
  { date: "2027-05-14", label: "Vaishakha Shukla", season: "Summer", auspiciousness: "High" },
  { date: "2027-05-23", label: "Jyeshtha Mrigashira", season: "Summer", auspiciousness: "High" },
  { date: "2027-06-06", label: "Jyeshtha Shukla", season: "Monsoon", auspiciousness: "Standard" },
  { date: "2027-06-18", label: "Ashadha Shukla", season: "Monsoon", auspiciousness: "Standard" },
  { date: "2027-11-18", label: "Kartik Devuthani", season: "Winter", auspiciousness: "Peak" },
  { date: "2027-11-24", label: "Margashirsha Rohini", season: "Winter", auspiciousness: "Peak" },
  { date: "2027-12-03", label: "Margashirsha Shukla", season: "Winter", auspiciousness: "Peak" },
  { date: "2027-12-12", label: "Vivah Panchami Week", season: "Winter", auspiciousness: "Peak" }
];

export function getTodayIndiaYmd() {
  const ist = new Date(Date.now() + 330 * 60 * 1000);
  const pad2 = (n) => String(n).padStart(2, "0");
  return `${ist.getUTCFullYear()}-${pad2(ist.getUTCMonth() + 1)}-${pad2(ist.getUTCDate())}`;
}

export function getDaysUntilYmd(targetYmd, fromYmd = getTodayIndiaYmd()) {
  const [ty, tm, td] = targetYmd.split("-").map(Number);
  const [fy, fm, fd] = fromYmd.split("-").map(Number);
  const diffMs = Date.UTC(ty, tm - 1, td) - Date.UTC(fy, fm - 1, fd);
  return Math.round(diffMs / (24 * 60 * 60 * 1000));
}

export function formatMuhurthamDate(ymd) {
  const [y, m, d] = ymd.split("-").map(Number);
  return new Intl.DateTimeFormat("en-IN", {
    weekday: "short",
    day: "numeric",
    month: "short",
    year: "numeric",
    timeZone: "UTC"
  }).format(new Date(Date.UTC(y, m - 1, d)));
}

export function getNextMuhurtham() {
  const today = getTodayIndiaYmd();
  const upcoming = MUHURTHAM_DATES.find((item) => item.date >= today) || MUHURTHAM_DATES[0];
  return {
    ...upcoming,
    formatted: formatMuhurthamDate(upcoming.date),
    daysAway: Math.max(0, getDaysUntilYmd(upcoming.date, today))
  };
}
