const sample = require('../data/sample')
const { teamById } = require('../data/teams')
const { fields, validate, check } = require('./records')

const key = 'stallions.demo.v1'

function write(db) {
  try {
    wx.setStorageSync(key, db)
  } catch (error) {
    throw new Error('Could not save. Check device storage and try again.')
  }
  return db
}

function read() {
  let db
  try {
    if (!wx.getStorageInfoSync().keys.includes(key)) return write(sample())
    db = wx.getStorageSync(key)
  } catch (error) {
    throw new Error('Storage unavailable. Check device storage and retry.')
  }
  // Reject a damaged snapshot as a whole. Never silently replace saved data.
  try {
    check(typeof db.admin === 'boolean' && (db.favorite === '' || teamById(db.favorite)))
    check(Number.isSafeInteger(db.next) && db.next > 0)
    const ids = new Set()
    for (const kind of Object.keys(fields)) {
      check(Array.isArray(db[kind]))
      for (const row of db[kind]) {
        check(typeof row.id === 'string' && /^[1-9]\d*$/.test(row.id) && Number(row.id) < db.next && !ids.has(row.id))
        ids.add(row.id)
        validate(kind, row, [], undefined, true)
      }
    }
  } catch (error) {
    throw new Error('Invalid local data. Use Reset in User to restore the demo.')
  }
  return db
}

function setting(name, value) {
  const db = read()
  check((name === 'admin' && typeof value === 'boolean') ||
    (name === 'favorite' && (value === '' || teamById(value))), 'Invalid setting.')
  db[name] = value
  return write(db)
}

function edit(kind, teamId, id, values) {
  const db = read()
  check(db.admin, 'Enable Demo admin in User first.')
  check(teamById(teamId) && Object.keys(fields).includes(kind), 'Invalid editor link.')
  const rows = db[kind]
  const index = rows.findIndex(row => row.id === id && row.teamId === teamId)
  check(!id || index >= 0, 'This entry no longer exists.')
  if (values === null) {
    check(index >= 0, 'Choose an entry to delete.')
    rows.splice(index, 1)
  } else {
    const row = { teamId, id: id || String(db.next++) }
    for (const field of fields[kind]) row[field] = String(values[field] == null ? '' : values[field]).trim()
    if (kind === 'match' && row.status !== 'Completed') row.ours = row.theirs = ''
    validate(kind, row, rows)
    if (id) rows[index] = row
    else rows.push(row)
  }
  return write(db)
}

module.exports = { read, setting, edit, reset: () => write(sample()) }
