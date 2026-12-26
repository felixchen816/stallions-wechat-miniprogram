const { schoolTime } = require('../utils/dates')

// Dates are fixed when the demo is first opened or explicitly reset.
function sample(now = Date.now()) {
  const day = offset => schoolTime(now, offset).slice(0, 10)
  let next = 1
  const id = () => String(next++)
  function story(teamId, offset, title, body) {
    return { id: id(), teamId, date: day(offset), title, body, image: teamId }
  }
  function game(teamId, offset, opponent, venue, side, status, ours = '', theirs = '') {
    return {
      id: id(), teamId, date: day(offset), time: '16:30', competition: 'Friendly',
      opponent, venue, side, status, ours, theirs, summary: ''
    }
  }
  function player(teamId, number, name, position, role = '') {
    return { id: id(), teamId, number, name, position, role, image: '' }
  }

  const news = [
    story('football', 0, 'A change of pitch', 'The friendly against Cedar Rooks will take place on the East Field. Spectators can enter through the gate beside the running track.'),
    story('basketball', -1, 'Open practice on Court 2', 'Visitors can watch warm-ups and passing drills from the upper seats. Please keep the baseline clear.'),
    story('volleyball', -2, 'Bring a second jersey', 'For the next friendly, pack both light and dark jerseys. The team will choose colors after the visitors arrive.'),
    story('football', -3, 'Kit collection', 'Pick up the gold training bibs from the equipment room before practice. Return them to the same rack after the session.')
  ]
  const match = [
    game('football', 2, 'Cedar Rooks', 'East Field', 'Home', 'Upcoming'),
    game('basketball', 4, 'Harbor Kites', 'Court 2', 'Away', 'Upcoming'),
    game('volleyball', 6, 'Pine Otters', 'North Gym', 'Home', 'Upcoming'),
    game('football', 8, 'River Larks', 'West Field', 'Away', 'Postponed'),
    game('volleyball', 9, 'Lake Finches', 'South Gym', 'Away', 'Cancelled'),
    game('football', -4, 'Harbor Kites', 'West Field', 'Away', 'Completed', '2', '1'),
    game('football', -9, 'Pine Otters', 'East Field', 'Home', 'Completed', '1', '1'),
    game('basketball', -5, 'Lake Finches', 'Court 1', 'Home', 'Completed', '48', '52'),
    game('volleyball', -6, 'River Larks', 'North Gym', 'Home', 'Completed', '2', '1')
  ]
  const playerList = [
    player('football', '1', 'Alex Example', 'Goalkeeper'),
    player('football', '7', 'Sam Sample', 'Midfielder', 'Captain'),
    player('football', '11', 'Jo Demo', 'Forward'),
    player('basketball', '7', 'Kim Example', 'Point guard'),
    player('basketball', '21', 'Max Sample', 'Center'),
    player('volleyball', '3', 'Robin Demo', 'Setter'),
    player('volleyball', '9', 'Lee Example', 'Libero')
  ]
  return { next, news, match, player: playerList, admin: false, favorite: '' }
}

module.exports = sample
