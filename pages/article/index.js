const ui = require('../../utils/ui')
const { teamById } = require('../../data/teams')

Page({
  data: { missing: {} },
  onLoad(options) {
    ui.refresh(this, db => {
      const item = db.news.find(row => row.id === options.id)
      if (!item) throw new Error('Announcement unavailable.')
      return { item, team: teamById(item.teamId) }
    })
  },
  imageError: ui.imageError
})
