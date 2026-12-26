const { teams } = require('../../data/teams')
const { list } = require('../../utils/records')
const ui = require('../../utils/ui')

Page({
  data: {
    teams, news: [], games: [], missing: {},
    other: ['Swimming', 'Table Tennis', 'Track', 'Tennis', 'Ice Hockey', 'Baseball',
      'Darts', 'Rugby', 'Cheerleading', 'Lacrosse', 'Rowing', 'Chess']
  },
  onShow() { ui.watch(this) },
  onHide() { ui.stop(this) },
  onUnload() { ui.stop(this) },
  refresh() {
    ui.refresh(this, db => ({
      news: list(db, 'news').slice(0, 5),
      games: list(db, 'fixtures').filter(game => game.label === 'Upcoming').slice(0, 5),
      favorite: db.favorite
    }))
  },
  openTeam: ui.openTeam,
  viewArticle: ui.viewArticle,
  imageError: ui.imageError
})
