const test = require('node:test')
const assert = require('node:assert/strict')
const fs = require('node:fs')
const path = require('node:path')
const { schoolTime, statusOf, validDate } = require('../utils/dates')
const { list, validate } = require('../utils/records')
const store = require('../utils/storage')
const sample = require('../data/sample')
const { teams } = require('../data/teams')
const app = require('../app.json')

const key = 'stallions.demo.v1'
const today = schoolTime().slice(0, 10)
const future = schoolTime(Date.now(), 3).slice(0, 10)
const past = schoolTime(Date.now(), -3).slice(0, 10)
let disk, modal, route, stack

test.beforeEach(() => {
  disk = { newsData: ['legacy'], isAdmin: true }
  stack = []
  modal = route = null
  global.getCurrentPages = () => stack
  global.wx = {
    getStorageInfoSync: () => ({ keys: Object.keys(disk) }),
    getStorageSync: k => structuredClone(disk[k]),
    setStorageSync: (k, v) => { disk[k] = structuredClone(v) },
    showModal: options => { modal = options },
    showToast() {},
    navigateTo: ({ url }) => { route = url },
    navigateBack: ({ success }) => { stack.pop(); success() },
    redirectTo: ({ url, success }) => { route = url; success() }
  }
})

function page(name, options = {}) {
  const file = require.resolve('../pages/' + name + '/' + (name === 'list' ? 'list' : 'index'))
  let p
  global.Page = config => { p = config }
  delete require.cache[file]
  require(file)
  p.route = 'pages/' + name + '/index'
  p.setData = changes => {
    for (const [k, value] of Object.entries(changes)) {
      const [outer, inner] = k.split('.')
      if (inner) p.data[outer][inner] = value
      else p.data[outer] = value
    }
  }
  if (p.onLoad) p.onLoad(options)
  if (p.onShow) p.onShow()
  if (p.onHide) p.onHide()
  return p
}

const event = (dataset, value) => ({ currentTarget: { dataset }, detail: { value } })

test('registered pages, configurations, assets and bound handlers exist', () => {
  let launched = false
  global.App = () => { launched = true }
  require('../app')
  assert.ok(launched)
  const root = path.join(__dirname, '..')
  for (const route of app.pages) {
    const file = path.join(root, route)
    JSON.parse(fs.readFileSync(file + '.json'))
    assert.ok(fs.existsSync(file + '.wxss'))
    const p = page(route.split('/')[1])
    const markup = fs.readFileSync(file + '.wxml', 'utf8')
    for (const [, handler] of markup.matchAll(/bind\w+="(\w+)"/g)) assert.equal(typeof p[handler], 'function', handler)
  }
  for (const tab of app.tabBar.list) {
    assert.ok(app.pages.includes(tab.pagePath))
    for (const icon of [tab.iconPath, tab.selectedIconPath]) assert.ok(fs.existsSync(path.join(root, icon)))
  }
  for (const team of teams) assert.ok(fs.existsSync(path.join(root, 'images', team.id + '.png')))
})

test('Shanghai rollover, leap day, same-minute cutoff and fixture ordering', () => {
  assert.equal(schoolTime(Date.parse('2026-12-31T16:00:00Z')), '2027-01-01T00:00')
  assert.ok(validDate('2024-02-29'))
  for (const date of ['2025-02-29', '2026-04-31', '2026-13-01', '01/02/26']) assert.ok(!validDate(date))
  const db = sample()
  const match = db.match[0]
  assert.equal(statusOf(match, match.date + 'T16:30'), 'Awaiting result')
  db.match.reverse()
  assert.deepEqual(list(db, 'fixtures').map(r => r.label), ['Upcoming', 'Upcoming', 'Upcoming', 'Postponed', 'Cancelled'])
  assert.deepEqual(list(db, 'fixtures').slice(0, 3).map(r => r.teamId), teams.map(t => t.id))
  assert.equal(list(db, 'results', 'football')[0].outcome, 'W')
  assert.equal(list(db, 'results', 'basketball')[0].outcome, 'L')
  assert.equal(list(db, 'results', 'football')[1].outcome, 'D')
})

test('score validation and match times', () => {
  const game = sample().match[5]
  const score = (teamId, ours, theirs) => validate('match', { ...game, teamId, ours, theirs }, [])
  for (const bad of ['-1', '1.5', '', '1a', '1000']) assert.throws(() => score('football', bad, '1'))
  assert.throws(() => score('basketball', '10', '10'))
  score('basketball', '10', '9')
  score('football', '0', '0')
  for (const pair of [['2','2'], ['1','1'], ['3','2']]) assert.throws(() => score('volleyball', ...pair))
  score('volleyball', '0', '2')
  for (const bad of [{ time: '24:00' }, { date: future }, { status: 'Cancelled' }]) {
    assert.throws(() => validate('match', { ...game, ...bad }, []))
  }
})

test('legacy keys remain untouched, corrupted storage and failed writes are recoverable', () => {
  assert.equal(store.read().admin, false)
  assert.throws(() => store.edit('news', 'football', '', {}), /admin/)
  const bad = sample()
  bad.player[1].id = bad.news[0].id
  for (const invalid of ['', null, {}, bad, { ...sample(), match: [null] }]) {
    disk[key] = invalid
    assert.throws(store.read, /Invalid local data/)
    assert.equal(disk[key], invalid)
  }
  store.reset()
  wx.setStorageSync = () => { throw new Error('full') }
  assert.throws(() => store.setting('admin', true), /save/)
  assert.equal(store.read().admin, false)
  assert.deepEqual(disk.newsData, ['legacy'])
  wx.getStorageInfoSync = () => { throw new Error('unavailable') }
  assert.throws(store.read, /unavailable/)
})

test('team isolation, duplicates, editing, deletion and reload', () => {
  store.setting('admin', true)
  const story = { title: ' Team note ', body: 'Details', date: today }
  const created = store.edit('news', 'football', '', story).news.at(-1)
  assert.throws(() => store.edit('news', 'football', '', story), /already/)
  assert.throws(() => store.edit('news', 'football', '', { ...story, body: ' ' }))
  assert.throws(() => store.edit('news', 'football', '', { ...story, date: future }))
  assert.throws(() => store.edit('news', 'basketball', created.id, null))
  assert.ok(!list(store.read(), 'news', 'basketball').some(r => r.id === created.id))
  store.edit('news', 'football', created.id, { ...story, body: 'Edited' })
  assert.equal(page('article', { id: created.id }).data.item.body, 'Edited')
  assert.equal(list(store.read(), 'news', 'football')[0].id, created.id)
  store.edit('news', 'football', created.id, null)
  const other = store.edit('news', 'basketball', '', story).news.at(-1)
  assert.notEqual(other.id, created.id)
  const player = { number: '07', name: 'Demo' }
  assert.throws(() => store.edit('player', 'football', '', player), /jersey/)
  const id = store.edit('player', 'volleyball', '', player).player.at(-1).id
  store.edit('player', 'volleyball', id, { ...player, number: '0' })
  assert.equal(list(store.read(), 'roster', 'volleyball')[0].id, id)
  store.edit('player', 'volleyball', id, null)
  assert.equal(list(store.read(), 'roster', 'volleyball').length, 2)
})

test('one match moves from fixture to result and back without stale scores', () => {
  store.setting('admin', true)
  const row = { ...sample().match[0], opponent: 'Blue Team' }
  const save = (id, fields) => store.edit('match', 'football', id, { ...row, ...fields })
  const id = save('', {}).match.at(-1).id
  assert.throws(() => save('', {}), /already/)
  assert.throws(() => save(id, { date: past }), /future/)
  const completed = save(id, { date: past, status: 'Completed', ours: '3', theirs: '1' })
  assert.ok(!list(completed, 'fixtures').some(r => r.id === id))
  assert.equal(list(completed, 'results')[0].id, id)
  assert.equal(save(id, { status: 'Postponed', ours: '3' }).match.at(-1).ours, '')
  assert.equal(save(id, { status: 'Cancelled' }).match.at(-1).status, 'Cancelled')
  store.edit('match', 'football', id, null)
  assert.ok(!store.read().match.some(r => r.id === id))
})

test('home, tabs, image fallback, settings, editor return and confirmation dialogs', () => {
  const home = page('list')
  assert.equal(home.data.games.length, 3)
  for (const { id } of teams) {
    home.openTeam(event({ team: id }))
    assert.equal(route, '/pages/team/index?team=' + id + '&tab=news')
    const p = page('team', { team: id })
    for (const { id: tab } of p.data.tabs) {
      p.switchTab(event({ tab }))
      assert.ok(p.data.rows.length && p.data.rows.every(r => r.teamId === id))
    }
  }
  home.viewArticle(event({ id: '1' }))
  assert.equal(route, '/pages/article/index?id=1')
  home.imageError(event({ id: '1' }))
  assert.equal(home.data.missing['1'], true)
  assert.ok(page('admin', { team: 'football', tab: 'news' }).data.error)
  const user = page('user-center')
  user.chooseTeam(event({}, '2'))
  user.toggleAdminStatus(event({}, true))
  assert.equal(page('list').data.favorite, 'basketball')
  const team = page('team', { team: 'basketball', tab: 'fixtures' })
  const id = team.data.rows[0].id
  team.edit(event({ id }))
  const editor = page('admin', Object.fromEntries(new URL(route, 'https://local.test').searchParams))
  stack = [team, editor]
  editor.change(event({ field: 'status' }, '1'))
  editor.change(event({ field: 'date' }, past))
  editor.submit(event({}, { ours: '55', theirs: '43' }))
  assert.equal(stack.length, 1)
  team.refresh()
  assert.equal(team.data.currentTab, 'results')
  assert.equal(team.data.rows[0].outcome, 'W')
  team.confirmDelete(event({ id }))
  modal.success({ confirm: false })
  assert.equal(team.data.rows.length, 2)
  team.confirmDelete(event({ id }))
  modal.success({ confirm: true })
  assert.equal(team.data.rows.length, 1)
  team.switchTab(event({ tab: 'fixtures' }))
  assert.deepEqual(team.data.rows, [])
  user.confirmReset()
  modal.success({ confirm: false })
  assert.equal(store.read().admin, true)
  user.confirmReset()
  modal.success({ confirm: true })
  assert.equal(store.read().admin, false)
})

test('editor submits all record types, including optional artwork and position', () => {
  store.setting('admin', true)
  const open = tab => page('admin', { team: 'volleyball', tab })
  const story = open('news')
  story.toggleImage(event({}, true))
  story.submit(event({}, { title: '', body: 'Test' }))
  assert.ok(story.data.error)
  story.submit(event({}, { title: 'Board', body: 'Test' }))
  assert.equal(store.read().news.at(-1).image, 'volleyball')
  assert.match(route, /team=volleyball&tab=news/)
  const player = open('roster')
  player.change(event({ field: 'position' }, '1'))
  player.submit(event({}, { name: 'Example', number: '10' }))
  assert.equal(store.read().player.at(-1).position, 'Setter')
  const fixture = open('fixtures')
  fixture.submit(event({}, { opponent: 'Larks', competition: 'Friendly' }))
  assert.equal(store.read().match.at(-1).status, 'Upcoming')
  const result = open('results')
  result.submit(event({}, { opponent: 'Rooks', competition: 'Friendly', ours: '2', theirs: '0' }))
  assert.equal(store.read().match.at(-1).status, 'Completed')
  assert.match(route, /team=volleyball&tab=results/)
})
