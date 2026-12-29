// Names, texts and hand-drawn icons of the abilities. Index = ability id in the rules.
const O = 'stroke="#1a0d28" stroke-width="2.4" stroke-linejoin="round" stroke-linecap="round"'
const svg = body => `<svg viewBox="0 0 48 48">${body}</svg>`
const shoe = (c, d) => `<path d="M4 31q-2 8 6 8h24q9 0 11-9 1-7-3-13-1 7-8 9-8-8-18-5-9 2-12 10z" fill="${c}" ${O}/><path d="M10 30q8-7 17-2-2 7-10 7-7 0-7-5z" fill="${d}" ${O}/>`
const glass = `<path d="M13 19h22l-3 24H16z" fill="#e8a83a" ${O}/><path d="M15 25h18l-2 16H17z" fill="#c8761f"/><path d="M19 15q-5-6 1-10 4 4 2 10M27 15q-1-8 6-9 1 7-4 10" fill="#5fc85a" ${O}/>`
const lid = c => `<path d="M5 37q2-15 14-22 1-4 5-4t5 4q12 7 14 22z" fill="${c}" ${O}/><path d="M10 29q14-6 28 0M16 21q8-4 16 0" fill="none" stroke="#fff0cf" stroke-width="2.6"/><circle cx="24" cy="9" r="4.2" fill="#ffd166" ${O}/><path d="M3 37h42v5H3z" fill="#8a2f1e" ${O}/>`
const drop = `<path d="M24 4q15 19 15 27a15 14 0 0 1-30 0Q9 23 24 4z" fill="#ffb52e" ${O}/><path d="M16 30q1 8 8 9" fill="none" stroke="#fff3c0" stroke-width="3.4" stroke-linecap="round"/>`
const hand = `<path d="M8 27q-6-6-2-8 4-1 7 4V11q0-4 3-4t3 4V7q0-4 5-4t5 4v4q0-4 3-4t3 4v12q3-5 7-4 4 2-2 8-6 18-16 18T8 27z" fill="#2f8fe0" ${O}/><ellipse cx="24" cy="28" rx="8" ry="5.4" fill="#fff" ${O}/><circle cx="24" cy="28" r="3" fill="#1a0d28"/>`
const donkey = `<path d="M13 20 8 3q8 2 10 12M29 15Q31 4 39 4l-5 16" fill="#9a8fa8" ${O}/><path d="M12 19q12-9 23 0l2 16q-3 10-13 10T11 36z" fill="#b0a4bc" ${O}/><ellipse cx="24" cy="37" rx="10" ry="7" fill="#f0e4e4" ${O}/><circle cx="18" cy="25" r="2.4" fill="#1a0d28"/><circle cx="30" cy="25" r="2.4" fill="#1a0d28"/><path d="M20 36v2M28 36v2" ${O}/>`
const flame = `<path d="M24 1q3 9 10 13 11 9 7 21-4 11-17 12Q9 46 7 34 6 24 14 18q1 5 4 6Q17 10 24 1z" fill="#ff6a1f" ${O}/>`

export const ABILITIES = [
  { name: 'Babouche boomerang', text: 'A slipper that always comes back. Hits on the way out and on the way home.', icon: svg(shoe('#ffc23d', '#e0702c')) },
  { name: 'Mint tea circle', text: 'Pours boiling tea in a full circle around you.', icon: svg(glass) },
  { name: 'Tagine lid', text: 'Heavy lids orbit you, hit hard and stop snakes and spirits.', icon: svg(lid('#d8622e')) },
  { name: 'Argan oil', text: 'Leaves a slick behind you. Everybody slips.', icon: svg(drop) },
  { name: 'Khamsa', text: 'The hand blocks one hit, then comes back after a while.', icon: svg(hand) },
  { name: "Grandma's sellou", text: 'More maximum health. She says you are too thin.', icon: svg(`<path d="M5 33q19 10 38 0l-5 10H10z" fill="#2f8a9a" ${O}/><path d="M7 33Q15 8 24 7t17 26q-17 7-34 0z" fill="#b8763a" ${O}/><path d="M16 23l3-3M25 16l3 3M30 27l3-3M21 30l3-2" stroke="#fff0cf" stroke-width="4" stroke-linecap="round"/>`) },
  { name: 'Tea poured very high', text: 'The higher the foam, the faster you heal.', icon: svg(`<path d="M5 9q9-6 17 0l6-3-3 8q-1 7-10 7T5 13z" fill="#c8d4e4" ${O}/><path d="M28 8q5 14 5 25" fill="none" stroke="#ffb52e" stroke-width="4" stroke-linecap="round"/><path d="M25 30h16l-3 15H28z" fill="#e8a83a" ${O}/><path d="M25 31q8-5 16 0" fill="#fff4d8" ${O}/>`) },
  { name: 'Ras el hanout', text: 'Thirty-five spices. All your weapons hit harder.', icon: svg(`<path d="M6 32q18 9 36 0l-5 12H11z" fill="#1f7a8a" ${O}/><path d="M7 32 24 6l17 26q-17 8-34 0z" fill="#e8481f" ${O}/><path d="M24 6l7 11q-7 5-14 0z" fill="#ffb52e" ${O}/><circle cx="19" cy="26" r="1.8" fill="#ffd98a"/><circle cx="28" cy="29" r="1.8" fill="#ffd98a"/>`) },
  { name: "Mum's flying babouche", text: 'It aims itself. There is nowhere to hide.', icon: svg(shoe('#ff6aa0', '#8a2f6a') + `<path d="M22 20Q14 4 6 7q0 8 9 15M27 20q3-15 13-15 2 8-6 16" fill="#fff" ${O}/>`) },
  { name: "Jeha's donkey", text: 'You move faster. The donkey takes the credit.', icon: svg(donkey) },
  { name: "Jeha's nail", text: 'He sold the house but kept the nail. It pins every enemy near it.', icon: svg(`<path d="M21 14h6l-1 24-2 8-2-8z" fill="#c8d4e8" ${O}/><path d="M12 8q12-6 24 0v6q-12 4-24 0z" fill="#eef4ff" ${O}/><path d="M7 30q-5 6 0 12M41 30q5 6 0 12" fill="none" stroke="#ffc23d" stroke-width="3" stroke-linecap="round"/>`) },
  { name: 'Baraka', text: 'Luck: more critical hits, more gifts, and gems come from farther away.', icon: svg(`<path d="M24 2l5 9 10-3-3 10 10 6-10 6 3 10-10-3-5 9-5-9-10 3 3-10L2 24l10-6L9 8l10 3z" fill="#ffd166" ${O}/><circle cx="24" cy="24" r="8" fill="#22c4b4" ${O}/><path d="M24 18v12M18 24h12" stroke="#fff" stroke-width="2.6"/>`) },
  { name: 'Hammam kessa glove', text: 'Scrubs away slows and smoke. You will feel new.', icon: svg(`<path d="M11 44V16q0-12 12-12t13 12v5q8-3 8 4 0 5-8 9v10z" fill="#3a3f5a" ${O}/><path d="M11 36h25v8H11z" fill="#e0353f" ${O}/><path d="M17 14h12M17 21h12M17 28h12" stroke="#7a84b0" stroke-width="2.6" stroke-linecap="round"/>`) },
  { name: 'Inchallah', text: 'Something big will happen. Now, or later. Good, probably.', icon: svg(`<path d="M31 5A20 20 0 1 0 43 31 16 16 0 0 1 31 5z" fill="#ffe08a" ${O}/><path d="M36 9l2.2 5 5 2.2-5 2.2L36 24l-2.200-5.600-5-2.200 5-2.200z" fill="#8af0ff" ${O}/>`) },
  { name: "Mum's Fury", text: 'Flaming slippers, three at a time. They follow, and they do not forgive.', icon: svg(flame + `<g transform="translate(9 14) scale(.64)">${shoe('#ffe08a', '#e0353f')}</g>`) },
  { name: 'Wedding Teapot', text: 'Tea for four hundred guests. A huge scalding circle that also heals you.', icon: svg(`<path d="M12 19q12-7 24 0 5 18-3 24H15q-8-6-3-24z" fill="#e8eef8" ${O}/><path d="M35 23q9-1 8-11 4 14-6 21M12 21q-10 0-8 9t10 7" fill="none" stroke="#1a0d28" stroke-width="6"/><path d="M35 23q9-1 8-11 4 14-6 21M12 21q-10 0-8 9t10 7" fill="none" stroke="#e8eef8" stroke-width="2.500"/><path d="M15 17 24 7l9 10z" fill="#ffc23d" ${O}/><circle cx="24" cy="6" r="3" fill="#e0353f" ${O}/><path d="M15 31q9 5 18 0" stroke="#ffc23d" stroke-width="3" fill="none"/>`) },
  { name: 'Great Couscoussier', text: 'Five giant steaming lids. Friday comes early.', icon: svg(lid('#ffb52e') + `<path d="M8 12Q4 8 8 3M40 12q4-4 0-9" fill="none" stroke="#fff" stroke-width="3" stroke-linecap="round"/>`) },
  { name: 'Goat Stampede', text: 'The goats have seen the argan tree. Get out of the way.', icon: svg(`<path d="M14 15Q4 13 7 3q7 2 12 10M34 15q10-2 7-12-7 2-12 10" fill="#8a7a74" ${O}/><path d="M13 14q11-6 22 0l-2 17q-3 9-9 9t-9-9z" fill="#fff4e0" ${O}/><path d="M20 38l4 9 4-9z" fill="#e0d0b8" ${O}/><path d="M17 21h4M27 21h4" stroke="#1a0d28" stroke-width="4" stroke-linecap="round"/><path d="M21 32q3 2 6 0" fill="none" ${O}/>`) },
]
export const LEVEL_TEXT = [
  ['', 'More damage, faster throw', 'Two slippers', 'More damage, faster throw', 'Three slippers'],
  ['', 'Wider and hotter', 'Wider and hotter', 'Wider and hotter', 'Wider and hotter'],
  ['', 'More damage', 'Three lids', 'More damage', 'Four lids'],
  ['', 'Bigger slick, more damage', 'Bigger slick, more damage', 'Bigger slick, more damage', 'Bigger slick, more damage'],
  ['', 'Two hands, faster return', 'Three hands, faster return'],
  ['', '+22 maximum health', '+22 maximum health', '+22 maximum health', '+22 maximum health'],
  ['', 'Heals faster', 'Heals faster', 'Heals faster', 'Heals faster'],
  ['', '+22% damage', '+22% damage', '+22% damage', '+22% damage'],
  ['', 'Flies more often, hits harder', 'Flies more often, hits harder', 'Flies more often, hits harder', 'Flies more often, hits harder'],
  ['', '+9% speed', '+9% speed', '+9% speed', '+9% speed'],
  ['', 'More nails, wider trap', 'More nails, wider trap', 'More nails, wider trap', 'More nails, wider trap'],
  ['', 'Even luckier', 'Even luckier', 'Even luckier', 'Even luckier'],
  ['', 'Slows and smoke lose most of their effect', 'Slows and smoke do nothing'],
]
// Which partner evolves which weapon.
export const PARTNER = { 0: 7, 1: 5, 2: 4, 3: 9, 7: 0, 5: 1, 4: 2, 9: 3 }
export const HAND = svg(hand)
