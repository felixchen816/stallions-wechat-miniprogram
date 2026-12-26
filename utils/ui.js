const storage = require('./storage')

function refresh(page, select) {
  try {
    page.setData({ ...select(storage.read()), error: '' })
  } catch (error) {
    page.setData({ error: error.message })
  }
}

// Reclassify kickoffs even if the same screen stays open.
function watch(page) {
  stop(page)
  page.refresh()
  page.clock = setInterval(() => page.refresh(), 30000)
}

function stop(page) {
  clearInterval(page.clock)
}

function go(url) {
  wx.navigateTo({ url, fail: () => wx.showToast({ title: 'Unable to open page', icon: 'none' }) })
}

function openTeam(e) {
  const { team, tab } = e.currentTarget.dataset
  go('/pages/team/index?team=' + team + '&tab=' + (tab || 'news'))
}

function viewArticle(e) {
  go('/pages/article/index?id=' + e.currentTarget.dataset.id)
}

function imageError(e) {
  this.setData({ ['missing.' + e.currentTarget.dataset.id]: true })
}

module.exports = { refresh, watch, stop, go, openTeam, viewArticle, imageError }
