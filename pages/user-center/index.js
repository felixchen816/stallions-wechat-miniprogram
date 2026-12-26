const { teams, teamById } = require('../../data/teams')
const storage = require('../../utils/storage')
const ui = require('../../utils/ui')

Page({
  data: { choices: ['None', ...teams.map(t => t.name)], teams },
  onShow() {
    ui.refresh(this, db => ({
      isAdmin: db.admin, favorite: teamById(db.favorite) || null,
      choice: teams.findIndex(t => t.id === db.favorite) + 1
    }))
  },
  change(name, value) {
    try {
      storage.setting(name, value)
      this.onShow()
      wx.showToast({ title: 'Saved', icon: 'success' })
    } catch (error) {
      this.onShow()
      wx.showToast({ title: error.message, icon: 'none' })
    }
  },
  toggleAdminStatus(e) { this.change('admin', e.detail.value) },
  chooseTeam(e) {
    const team = teams[Number(e.detail.value) - 1]
    this.change('favorite', team ? team.id : '')
  },
  openTeam: ui.openTeam,
  confirmReset() {
    wx.showModal({
      title: 'Reset sample data?',
      content: 'Replace all local demo entries, clear your team choice and turn off Demo admin?',
      confirmText: 'Reset', cancelText: 'Cancel',
      success: res => {
        if (!res.confirm) return
        try {
          storage.reset()
          this.onShow()
          wx.showToast({ title: 'Reset', icon: 'success' })
        } catch (error) {
          wx.showToast({ title: error.message, icon: 'none' })
        }
      }
    })
  }
})
