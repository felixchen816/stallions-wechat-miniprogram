// Shanghai uses UTC+8 year-round. Device time zones can differ.
function schoolTime(now = Date.now(), days = 0) {
  return new Date(now + (days * 24 + 8) * 3600000).toISOString().slice(0, 16)
}

function validDate(date) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) return false
  const parsed = new Date(date + 'T00:00:00Z')
  return !isNaN(parsed.getTime()) && parsed.toISOString().slice(0, 10) === date
}

function start(match) {
  return match.date + 'T' + match.time
}

function statusOf(match, now = schoolTime()) {
  if (match.status === 'Upcoming' && start(match) <= now) return 'Awaiting result'
  return match.status
}

function chronological(a, b) {
  return start(a).localeCompare(start(b))
}

module.exports = { schoolTime, validDate, start, statusOf, chronological }
