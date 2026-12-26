const { teamById } = require('../data/teams')
const { validDate, schoolTime, start, statusOf, chronological } = require('./dates')

const statuses = ['Upcoming', 'Completed', 'Postponed', 'Cancelled']
const sides = ['Home', 'Away', 'Neutral']
const fields = {
  news: ['title', 'body', 'date', 'image'],
  match: ['opponent', 'competition', 'venue', 'date', 'time', 'status', 'side', 'ours', 'theirs', 'summary'],
  player: ['name', 'number', 'position', 'role', 'image']
}

function check(ok, message) {
  if (!ok) throw new Error(message)
}

function validateScore(teamId, ours, theirs) {
  check([ours, theirs].every(n => /^\d{1,3}$/.test(n)), 'Enter two whole scores from 0 to 999.')
  const a = Number(ours)
  const b = Number(theirs)
  if (teamId === 'basketball') check(a !== b, 'A final basketball score cannot be tied.')
  if (teamId === 'volleyball') {
    check(Math.max(a, b) === 2 && Math.min(a, b) < 2, 'Use sets won in a best-of-three match (2–0 or 2–1).')
  }
}

function validate(kind, item, others, now = schoolTime(), stored = false) {
  const team = teamById(item.teamId)
  check(team && Object.keys(fields).includes(kind), 'Unknown team or section.')
  for (const key of fields[kind]) {
    const value = item[key]
    const limit = key === 'body' || key === 'summary' ? 2000 : 80
    check(typeof value === 'string' && value.length <= limit && value === value.trim(), 'Check the ' + key + ' field.')
  }
  const peers = others.filter(row => row.teamId === team.id && row.id !== item.id)
  if (kind !== 'player') check(validDate(item.date), 'Choose a valid date.')
  if (kind !== 'match') check(!item.image || item.image === team.id, 'Choose a built-in team image.')
  const same = (a, b) => a.toLowerCase().replace(/\s+/g, ' ') === b.toLowerCase().replace(/\s+/g, ' ')
  if (kind === 'news') {
    check(item.title && item.body, 'Enter a title and announcement.')
    check(stored || item.date <= now.slice(0, 10), 'Publication date cannot be in the future.')
    check(!peers.some(r => r.date === item.date && same(r.title, item.title)), 'This title already exists on this date.')
  } else if (kind === 'player') {
    check(item.name, 'Enter a display name.')
    check(!item.position || team.positions.includes(item.position), 'Select a position for this sport.')
    if (item.number) {
      check(/^\d{1,2}$/.test(item.number), 'Enter a jersey number from 0 to 99.')
      check(!peers.some(r => r.number && Number(r.number) === Number(item.number)), 'That jersey number is taken.')
    }
    check(!peers.some(r => same(r.name, item.name) && r.number === item.number), 'This player is already listed.')
  } else {
    check(item.opponent && item.competition, 'Enter an opponent and competition.')
    check(!same(item.opponent, 'Stallions'), 'Enter the opposing team.')
    check(sides.includes(item.side) && statuses.includes(item.status), 'Choose a side and status.')
    check(/^([01]\d|2[0-3]):[0-5]\d$/.test(item.time), 'Choose a valid match time.')
    check(!peers.some(r => start(r) === start(item) && same(r.opponent, item.opponent)), 'This match already exists. Edit it instead.')
    if (item.status === 'Completed') {
      check(stored || start(item) <= now, 'A future match cannot be completed.')
      validateScore(team.id, item.ours, item.theirs)
    } else {
      check(!item.ours && !item.theirs, 'Only completed matches have scores.')
      check(stored || statusOf(item, now) !== 'Awaiting result', 'Choose a future time or change the match status.')
    }
  }
}

function list(db, tab, teamId, now = schoolTime()) {
  const kind = tab === 'news' ? 'news' : tab === 'roster' ? 'player' : 'match'
  const rows = db[kind].filter(r => !teamId || r.teamId === teamId)
    .map(r => ({ ...r, teamName: teamById(r.teamId).name }))
  if (tab === 'news') return rows.sort((a, b) => b.date.localeCompare(a.date) || Number(b.id) - Number(a.id))
  if (tab === 'roster') return rows.sort((a, b) => Number(a.number || 100) - Number(b.number || 100))
  if (tab === 'results') {
    return rows.filter(r => r.status === 'Completed').sort((a, b) => chronological(b, a))
      .map(r => ({ ...r, outcome: Number(r.ours) > Number(r.theirs) ? 'W' : Number(r.ours) < Number(r.theirs) ? 'L' : 'D' }))
  }
  return rows.filter(r => r.status !== 'Completed')
    .map(r => ({ ...r, label: statusOf(r, now) }))
    .sort((a, b) => Number(b.label === 'Upcoming') - Number(a.label === 'Upcoming') || chronological(a, b))
}

module.exports = { statuses, sides, fields, validate, list, check }
