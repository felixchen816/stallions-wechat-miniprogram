const teams = [
  { id: 'football', name: 'Football', positions: ['Goalkeeper', 'Defender', 'Midfielder', 'Forward'] },
  { id: 'basketball', name: 'Basketball', positions: ['Point guard', 'Shooting guard', 'Small forward', 'Power forward', 'Center'] },
  { id: 'volleyball', name: 'Volleyball', positions: ['Setter', 'Outside hitter', 'Middle blocker', 'Opposite', 'Libero'] }
]

function teamById(id) {
  return teams.find(team => team.id === id)
}

module.exports = { teams, teamById }
