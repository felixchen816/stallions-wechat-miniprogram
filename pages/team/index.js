const { teamById } = require('../../data/teams')
const { list } = require('../../utils/records')
const storage = require('../../utils/storage')
const ui = require('../../utils/ui')

const tabs = [
  { id: 'news', name: 'News', kind: 'news', action: 'announcement' },
  { id: 'results', name: 'Results', kind: 'match', action: 'result' },
  { id: 'roster', name: 'Roster', kind: 'player', action: 'player' },
  { id: 'fixtures', name: 'Fixtures', kind: 'match', action: 'fixture' }
]

Page({
  data: { tabs, currentTab: 'news', rows: [], missing: {}, isAdmin: false },
  onLoad(options) {
    const team = teamById(options.team)
    if (!team) return this.setData({ error: 'Team unavailable.' })
    this.setData({ team, currentTab: tabs.some(t => t.id === options.tab) ? options.tab : 'news' })
  },
  onShow() { if (this.data.team) ui.watch(this) },
  onHide() { ui.stop(this) },
  onUnload() { ui.stop(this) },
  refresh() {
    const { team, currentTab } = this.data
    ui.refresh(this, db => ({
      isAdmin: db.admin, section: tabs.find(t => t.id === currentTab),
      rows: list(db, currentTab, team.id)
    }))
  },
  switchTab(e) {
    this.setData({ currentTab: e.currentTarget.dataset.tab })
    this.refresh()
  },
  viewArticle: ui.viewArticle,
  imageError: ui.imageError,
  edit(e) {
    const { team, currentTab } = this.data
    ui.go('/pages/admin/index?team=' + team.id + '&tab=' + currentTab + '&id=' + (e.currentTarget.dataset.id || ''))
  },
  confirmDelete(e) {
    const { section, team } = this.data
    const id = e.currentTarget.dataset.id
    wx.showModal({
      title: 'Delete ' + section.action + '?',
      content: 'This will remove the entry from ' + team.name + ' on this device.',
      confirmText: 'Delete', cancelText: 'Cancel', confirmColor: '#a12121',
      success: res => {
        if (!res.confirm) return
        try {
          storage.edit(section.kind, team.id, id, null)
          this.refresh()
          wx.showToast({ title: 'Deleted', icon: 'success' })
        } catch (error) {
          wx.showToast({ title: error.message, icon: 'none' })
        }
      }
    })
  }
})
