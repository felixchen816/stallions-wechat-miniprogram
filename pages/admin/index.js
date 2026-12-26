const { teamById } = require('../../data/teams')
const { fields, statuses, sides, check } = require('../../utils/records')
const { schoolTime } = require('../../utils/dates')
const storage = require('../../utils/storage')

const kinds = { news: 'news', results: 'match', fixtures: 'match', roster: 'player' }

Page({
  data: { statuses, sides, draft: {}, saving: false },
  onLoad({ team, tab, id = '' }) {
    try {
      const db = storage.read()
      check(db.admin, 'Enable Demo admin in User first.')
      const sport = teamById(team)
      const kind = kinds[tab]
      check(sport && Object.keys(fields).includes(kind), 'Invalid editor link.')
      const existing = db[kind].find(r => r.teamId === team && r.id === id)
      check(!id || existing, 'Entry unavailable.')
      const draft = {}
      for (const field of fields[kind]) draft[field] = ''
      const offset = tab === 'fixtures' ? 1 : tab === 'results' ? -1 : 0
      if (kind !== 'player') draft.date = schoolTime(Date.now(), offset).slice(0, 10)
      if (kind === 'match') {
        draft.status = tab === 'results' ? 'Completed' : 'Upcoming'
        draft.time = '16:30'
        draft.side = 'Home'
      }
      Object.assign(draft, existing || {})
      const positions = ['Unspecified', ...sport.positions]
      this.setData({
        team: sport, kind, id, draft, positions, ready: true,
        sideIndex: sides.indexOf(draft.side), statusIndex: statuses.indexOf(draft.status),
        positionIndex: Math.max(0, positions.indexOf(draft.position))
      })
    } catch (error) {
      this.setData({ error: error.message })
    }
  },
  change(e) {
    const field = e.currentTarget.dataset.field
    const value = e.detail.value
    const options = { status: statuses, side: sides, position: this.data.positions }
    if (options[field]) {
      const index = Number(value)
      this.setData({
        [field + 'Index']: index,
        ['draft.' + field]: field === 'position' && !index ? '' : options[field][index]
      })
    } else {
      this.setData({ ['draft.' + field]: value })
    }
  },
  toggleImage(e) {
    this.setData({ 'draft.image': e.detail.value ? this.data.team.id : '' })
  },
  submit(e) {
    if (this.data.saving) return
    const { team, id, kind, draft } = this.data
    const values = { ...draft, ...e.detail.value }
    try {
      storage.edit(kind, team.id, id, values)
    } catch (error) {
      this.setData({ error: error.message })
      wx.showToast({ title: error.message, icon: 'none' })
      return
    }
    this.setData({ saving: true })
    const pages = getCurrentPages()
    const previous = pages[pages.length - 2]
    const tab = kind === 'match' ? (values.status === 'Completed' ? 'results' : 'fixtures')
      : kind === 'player' ? 'roster' : 'news'
    const done = () => wx.showToast({ title: 'Saved', icon: 'success' })
    const reopen = () => wx.redirectTo({ url: '/pages/team/index?team=' + team.id + '&tab=' + tab, success: done })
    if (previous && previous.route === 'pages/team/index' && previous.data.team.id === team.id) {
      previous.setData({ currentTab: tab })
      wx.navigateBack({ success: done, fail: reopen })
    } else reopen()
  }
})
