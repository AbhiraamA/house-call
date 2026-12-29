// Thirty-two cities and color schemes. No team names, logos or real players.
// place, jersey, trim, helmet, helmet stripe, pants
const W = '#f2f1ea', K = '#1c1d23';
const LIST = [
  ['Arizona', '#a3203a', W, W, '#a3203a', W], ['Atlanta', K, '#c4223a', K, '#c4223a', W],
  ['Baltimore', '#3f2d86', '#c9a640', K, '#3f2d86', W], ['Buffalo', '#1f4fa0', '#d0283c', W, '#d0283c', W],
  ['Carolina', '#1f232c', '#1b8fd6', '#b9c2cb', '#15181f', '#c6ced6'], ['Chicago', '#1a2849', '#d8582a', '#1a2849', '#d8582a', W],
  ['Cincinnati', K, '#f0662a', '#f0662a', K, W], ['Cleveland', '#52301f', '#f0662a', '#f0662a', '#52301f', W],
  ['Dallas', '#1c3a70', '#b9c2cb', '#c3cad2', '#1c3a70', '#c3cad2'], ['Denver', '#f0662a', '#1a2b57', '#1a2b57', '#f0662a', W],
  ['Detroit', '#2a86c8', '#b9c2cb', '#b9c2cb', '#2a86c8', '#b9c2cb'], ['Green Bay', '#23573f', '#f2bd35', '#f2bd35', '#23573f', '#f2bd35'],
  ['Houston', '#182a4b', '#c4223a', '#182a4b', '#c4223a', W], ['Indianapolis', '#1d4a94', W, W, '#1d4a94', W],
  ['Jacksonville', '#14767f', '#c9a640', K, '#c9a640', W], ['Kansas City', '#d0283c', '#f2bd35', '#d0283c', W, W],
  ['Las Vegas', K, '#b9c2cb', '#b9c2cb', K, '#b9c2cb'], ['L.A. Royal', '#2353b0', '#f2c63a', '#2353b0', '#f2c63a', '#f2c63a'],
  ['L.A. Powder', '#3f9fdc', '#f2c63a', W, '#f2c63a', W], ['Miami', '#1a9a9e', '#f0762e', W, '#f0762e', W],
  ['Minnesota', '#58318f', '#f2bd35', '#58318f', '#f2bd35', W], ['New England', '#1c2f57', '#c4223a', '#b9c2cb', '#c4223a', '#b9c2cb'],
  ['New Orleans', K, '#cbb27a', '#cbb27a', K, '#cbb27a'], ['N.Y. Blue', '#20408f', '#c4223a', '#20408f', '#c4223a', '#c3cad2'],
  ['N.Y. Green', '#1f6a4a', W, '#1f6a4a', W, W], ['Philadelphia', '#145661', '#b9c2cb', '#145661', '#b9c2cb', W],
  ['Pittsburgh', K, '#f2bd35', K, '#f2bd35', '#f2bd35'], ['San Francisco', '#b3202c', '#c9a866', '#c9a866', '#b3202c', '#c9a866'],
  ['Seattle', '#17294a', '#74c043', '#17294a', '#74c043', '#2b4270'], ['Tampa', '#c4223a', '#8b8478', '#8b8478', '#c4223a', '#a39c90'],
  ['Tennessee', '#4b92dc', '#c4223a', '#1a2849', '#4b92dc', W], ['Washington', '#5c1a2a', '#f2bd35', '#5c1a2a', '#f2bd35', '#f2bd35'],
];

export function mix(a, b, k) {
  const n = (h, i) => parseInt(h.slice(1 + i * 2, 3 + i * 2), 16);
  return '#' + [0, 1, 2].map((i) => Math.round(n(a, i) + (n(b, i) - n(a, i)) * k).toString(16).padStart(2, '0')).join('');
}
const light = (h) => { const n = parseInt(h.slice(1), 16); return (n >> 16) * 0.3 + ((n >> 8) & 255) * 0.59 + (n & 255) * 0.11; };
const shade = (h) => mix(h, '#0a0c16', 0.3);
const SKINS = ['#8a5638', '#a86f4a', '#6b4229', '#c98f66'];
const kit = (id, shirt, trim, helmet, stripe, pants, num, skin) => ({
  id, helmet, helmet2: shade(helmet), stripe, shirt, shirt2: shade(shirt), sleeve: trim, pants, pants2: shade(pants), sock: trim === pants ? shirt : trim, num, skin,
});

export const TEAMS = LIST.map(([place, shirt, trim, helmet, stripe, pants], i) => ({
  place, color: shirt, trim,
  // On dark colors the bright one leads, so words and seats stay visible
  bright: light(shirt) > 75 ? shirt : light(trim) > 75 ? trim : '#7fd0ff',
  ...((c) => ({ button: c, ink: light(c) > 120 ? '#0d0f18' : '#ffffff' }))(light(shirt) > 38 ? shirt : light(trim) > 200 ? '#33415c' : trim),
  home: kit(`h${i}`, shirt, trim, helmet, stripe, pants, light(shirt) > 170 ? K : W, SKINS[0]),
  gold: kit(`g${i}`, shirt, '#f5cf47', '#f5cf47', shirt, '#f5e3a0', W, SKINS[0]),
  // Everyone else travels in white
  away: kit(`a${i}`, W, light(trim) > 200 ? shirt : trim, helmet, stripe, light(pants) > 200 ? shirt : pants, light(shirt) > 170 ? K : shirt, SKINS[(i % 3) + 1]),
}));
