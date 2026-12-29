// Colours and the drawn pencils, crayons, markers and glitter pens.
const COLOURS = [
  ['Red','#e8202a'],['Tomato','#ff5436'],['Orange','#ff8a1f'],['Mango','#ffae1a'],['Yellow','#ffdd1f'],['Lemon','#fff27a'],
  ['Lime','#b5dc2c'],['Grass','#58b832'],['Green','#168a3f'],['Forest','#0d5b34'],['Mint','#8fe3c0'],['Teal','#0fa3a0'],
  ['Aqua','#35d0e0'],['Sky','#6cc4ff'],['Blue','#1f7fe8'],['Royal blue','#2046c4'],['Navy','#18246b'],['Violet','#5d35c8'],
  ['Purple','#8b3bd1'],['Lavender','#c3a2f2'],['Magenta','#d425b0'],['Hot pink','#ff3d95'],['Pink','#ff8cc0'],['Baby pink','#ffc4dc'],
  ['Peach','#ffcba4'],['Light skin','#f3bd92'],['Tan','#d59a66'],['Brown skin','#a4683c'],['Brown','#7a4522'],['Chocolate','#4b2a18'],
  ['Maroon','#8c1a34'],['Gold','#d9a521'],['White','#ffffff'],['Light grey','#c4c8d0'],['Grey','#7f8694'],['Black','#1d1a22']];
const GLITTERS = [
  ['Rainbow','rainbow'],['Gold','#f0b429'],['Silver','#b9c2d0'],['Rose gold','#eb9486'],['Ruby','#e3173e'],['Orange','#ff7a1a'],['Sunshine','#ffd91f'],
  ['Lime','#9ddb1f'],['Emerald','#0fa958'],['Mermaid','#12bfae'],['Ice blue','#7fd6ff'],['Sapphire','#1c5fe0'],['Midnight','#2a2676'],
  ['Purple','#8a35d6'],['Lilac','#c08cf5'],['Fairy pink','#ff62b0'],['Hot pink','#f51e8e'],['Pearl','#fdf3ff'],['Copper','#b5622c'],['Black','#26202e']];
const coloursFor = t => t === 'glitter' ? GLITTERS : COLOURS;

const hex = c => [1,3,5].map(i => parseInt(c.slice(i,i+2),16));
const mix = (c,d,k) => { const a=hex(c), b=hex(d); return '#'+a.map((v,i)=>Math.round(v+(b[i]-v)*k).toString(16).padStart(2,'0')).join(''); };
const lite = (c,k) => mix(c,'#ffffff',k), dark = (c,k) => mix(c,'#2a1030',k);

// dark outline behind each one, so even white shows up on white paper
const EDGE = { pencil:'M7 27L62 9H225V45H62Z', crayon:'M10 21L50 10V7H225V47H50V44L10 33Z', marker:'M8 23L30 15 46 9V7H225V47H46V45L30 39 8 31Z', glitter:'M8 24L42 11V8H54V7H225V47H54V46H42V43L8 30Z', eraser:'M20 8H225V47H20Q9 46 9 27T20 8Z' };
let uid = 0;
// Every utensil is 220x54, tip at the left.
function utensil(type, colour){
  const rb = colour === 'rainbow', c = rb || !colour ? '#ff62b0' : colour, id = 'u'+(uid++);
  const d1 = dark(c,.18), d2 = dark(c,.36), l1 = lite(c,.35), l2 = lite(c,.65);
  let s = '';
  if(type === 'pencil') s = `
    <path d="M62 8H220V46H62Z" fill="${c}"/><path d="M62 8H220V19H62Z" fill="${l1}"/><path d="M62 35H220V46H62Z" fill="${d1}"/>
    <path d="M8 27L62 8Q56 13.500 62 19 54 27 62 35 56 40.500 62 46Z" fill="#f0c890"/><path d="M8 27L62 35Q56 40.500 62 46Z" fill="#d9a666"/>
    <path d="M6 27L27 19.600Q24 27 27 34.400Z" fill="${c}"/><path d="M6 27L26 27Q25 31 27 34.400Z" fill="${d1}"/>
    <path d="M120 23H190" stroke="${l2}" stroke-width="3" stroke-linecap="round" opacity=".8"/>`;
  if(type === 'crayon') s = `
    <path d="M10 20Q7 27 10 34L50 44V10Z" fill="${c}"/><path d="M10 20L50 10V20L9 25Z" fill="${l1}"/><path d="M9 30L50 36V44L10 34Z" fill="${d1}"/>
    <path d="M50 6H220V48H50Z" fill="${c}"/><path d="M58 5H220V49H58Z" fill="${lite(c,.12)}"/>
    <path d="M58 5H220V14H58Z" fill="${l1}"/><path d="M58 40H220V49H58Z" fill="${d1}"/>
    <path d="M66 5V49M73 5V49" stroke="${d2}" stroke-width="3.500"/>
    <path d="M86 27Q93 17 100 27T114 27 128 27 142 27 156 27 170 27 184 27 198 27 212 27" fill="none" stroke="${d2}" stroke-width="4" stroke-linecap="round"/>`;
  if(type === 'marker') s = `
    <path d="M8 22Q4 27 8 32L30 38V16Z" fill="${c}"/><path d="M8 22L30 16V23L7 26Z" fill="${l1}"/>
    <path d="M28 14L48 11V43L28 40Z" fill="#dfe3ea"/><path d="M28 32L48 34V43L28 40Z" fill="#b8bfca"/>
    <path d="M46 5H220V49H46Z" fill="#fff"/><path d="M46 38H220V49H46Z" fill="#dde1e9"/>
    <path d="M46 5H64V49H46Z" fill="${c}"/><path d="M46 38H64V49H46Z" fill="${d1}"/>
    <path d="M104 5H220V49H104Z" fill="${c}"/><path d="M104 5H220V15H104Z" fill="${l1}"/><path d="M104 38H220V49H104Z" fill="${d1}"/>
    <path d="M122 27H200" stroke="#fff" stroke-width="5" stroke-linecap="round" opacity=".75"/>`;
  if(type === 'glitter'){
    let st = ''; let r = 7; const rnd = () => (r = (r*73+41)%199)/199;
    for(let i=0;i<26;i++){ const x=66+rnd()*148, y=13+rnd()*28, k=1.6+rnd()*3.4;
      st += `<path d="M${x} ${y-k*1.7}L${x+k*.5} ${y-k*.5} ${x+k*1.7} ${y} ${x+k*.5} ${y+k*.5} ${x} ${y+k*1.7} ${x-k*.5} ${y+k*.5} ${x-k*1.7} ${y} ${x-k*.5} ${y-k*.5}Z" fill="${i%3?'#fff':l2}" opacity="${.55+rnd()*.45}"/>`; }
    s = `<defs><linearGradient id="${id}"><stop stop-color="#ff3d5a"/><stop offset=".2" stop-color="#ff9a1f"/><stop offset=".4" stop-color="#ffe11f"/><stop offset=".6" stop-color="#2fc75a"/><stop offset=".8" stop-color="#2a8cf0"/><stop offset="1" stop-color="#a03be0"/></linearGradient></defs>
    <circle cx="8" cy="27" r="4" fill="${rb?'#ff3d5a':c}"/><path d="M10 23L42 11V43L10 31Z" fill="#e6e9f0"/><path d="M10 28L42 33V43L10 31Z" fill="#aeb5c2"/>
    <path d="M42 8H54V46H42Z" fill="${rb?'#a03be0':d1}"/>
    <path d="M54 5H220V49H54Z" fill="#ffffffcc"/><path d="M58 9H220V45H58Z" fill="${rb?`url(#${id})`:c}"/>${st}
    <path d="M62 14H214" stroke="#fff" stroke-width="4" stroke-linecap="round" opacity=".6"/>`;
  }
  if(type === 'eraser') s = `
    <path d="M20 7H96V47H20Q8 47 8 27T20 7Z" fill="#ff8fb8"/><path d="M12 36H96V47H20Q14 46 12 36Z" fill="#e56a99"/>
    <path d="M84 5H220V49H84Z" fill="#2f8df0"/><path d="M84 5H220V14H84Z" fill="#74b8ff"/><path d="M84 39H220V49H84Z" fill="#1c66bd"/><path d="M100 5H112V49H100ZM194 5H206V49H194Z" fill="#fff"/>`;
  return `<svg viewBox="0 0 220 54" preserveAspectRatio="xMinYMid slice" aria-hidden="true"><path d="${EDGE[type]}" fill="#3b1a4a" stroke="#3b1a4a" stroke-width="5" stroke-linejoin="round"/>${s}</svg>`;
}
