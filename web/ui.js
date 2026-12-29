// Everything drawn over the game: HUD, cards, speech bubbles, title and end screens.
import { ABILITIES, LEVEL_TEXT, PARTNER, HAND } from './icons.js'
import { sound } from './audio.js'

const $ = s => document.querySelector(s)
const SAY = {
  1: ['My friend, this way!', 'I am not a guide, my friend!', 'The square? It is closed today!', 'Follow me, no money!', 'My cousin has a shop!', 'Shortcut! Very shortcut!'],
  2: ['Just to look!', 'Good price, for you only!', 'Hand made! By hands!', 'Free delivery!', 'It flies, almost!'],
  3: ['One photo, one snake!', 'He is very gentle!', 'Say hello to Fatima!', 'He never bites. Often.'],
  4: ['Mine!', 'Thank you!', 'Finders keepers!'],
  5: ['Psst, my friend...', 'Psst! Something special?', 'My friend, you look tired...', 'Good for the back!'],
  6: ['No brakes!', 'Meter is broken!', 'Shortcut!', 'Hold on!'],
  7: ['Come closer...', 'Look at me...', 'Do not look at my feet.'],
}
const LUCK = [
  ['Inchallah...', 'Later. Maybe tomorrow.'], ['Grandma prayed for you', 'Full health'], ['Everything comes to you', 'All the gems'],
  ['Baraka blast!', 'The street is suddenly quiet'], ['Extra harissa!', 'Double damage for 15 seconds'], ['The donkey is late!', 'Great speed for 12 seconds'],
  ['It rains gems!', 'Collect them'], ['Somebody opened the sardines...', 'All the cats are coming'],
]
const once = (el, cls) => { el.classList.remove(cls); void el.offsetWidth; el.classList.add(cls) }

export function createUi() {
  const el = Object.fromEntries(['hud', 'xp', 'level', 'clock', 'kills', 'boss', 'health', 'hands', 'bag', 'toast', 'cards', 'title', 'pause', 'end', 'bubbles'].map(id => [id, $(`#${id}`)]))
  const q = {
    xpBar: $('#xp i'), xpLate: $('#xp b'), clock: $('#clock span'), run: $('#clock .run'), orb: $('#clock .orb'), kills: $('#kills span'),
    hp: $('#health i'), hpLate: $('#health u'), hpText: $('#health span'), bossName: $('#boss em'), bossBar: $('#boss i'), bossLate: $('#boss u'),
    row: $('#cards .row'), cardTitle: $('#cards h2 span'),
  }
  const seen = {}
  /** Touches the page only when the value changed. */
  const set = (key, value, apply) => { if (seen[key] !== value) { seen[key] = value; apply(value) } }
  let bubbles = [], picked = 0, choose = null

  const cardHtml = (id, i, text, hint, dots) => `<div class="card ${id >= 14 ? 'evo' : ''}" style="--i:${i}"><div class="icon">${ABILITIES[id].icon}</div><h3>${ABILITIES[id].name}</h3><p>${text}${hint}</p><div class="tag">${dots}</div></div>`

  const ui = {
    el,
    /** Paints cards and big text once during the title. */
    warm() {
      q.cardTitle.textContent = 'Level up!'
      q.row.innerHTML = [0, 1, 14].map((id, i) => cardHtml(id, i, ABILITIES[id].text, '', '<i class="on"></i><i></i>')).join('')
      q.row.children[1].classList.add('sel')
      el.cards.classList.add('warm')
      el.bubbles.innerHTML = '<div style="transform: translate(300px, 300px)"><p>...</p></div>'
      el.toast.innerHTML = '<div><strong>A</strong><span>a</span></div><div class="bad"><strong>A</strong></div>'
      el.bubbles.style.opacity = el.toast.style.opacity = 0.004
    },
    hud(sim) {
      const xp = Math.min(1, sim.getU('xp') / sim.getU('xp_next')), t = sim.getF('time'), dawn = 360
      set('xp', Math.round(xp * 400) / 400, v => { q.xpBar.style.transform = q.xpLate.style.transform = `scaleX(${v})` })
      set('level', sim.getU('level'), v => { el.level.textContent = v; once(el.level, 'pop') })
      set('clock', Math.floor(t), v => {
        q.clock.textContent = `${Math.floor(v / 60)}:${String(v % 60).padStart(2, '0')}`
        const k = Math.min(1, v / dawn), a = Math.PI * (1 - k)
        q.run.style.strokeDasharray = `${k * 100} 100`
        q.orb.setAttribute('transform', `translate(${100 + Math.cos(a) * 86} ${66 - Math.sin(a) * 58})`)
        el.clock.classList.toggle('dawn', k > 0.86)
        el.clock.classList.toggle('beat', dawn - v <= 15)
      })
      set('kills', sim.getU('kills'), v => { q.kills.textContent = v })
      const hp = sim.heroF('hp'), max = sim.heroF('max_hp')
      set('hp', `${Math.ceil(hp)} / ${Math.round(max)}`, v => {
        q.hpText.textContent = v
        q.hp.style.transform = q.hpLate.style.transform = `scaleX(${hp / max})`
        el.health.classList.toggle('low', hp / max < 0.3)
      })
      set('hands', sim.heroU('khamsa'), v => { el.hands.innerHTML = HAND.repeat(v) })
      const boss = sim.getF('boss_hp') > 0
      set('boss', boss, v => el.boss.classList.toggle('on', v))
      if (boss) {
        set('bossKind', sim.getU('boss_kind'), v => { q.bossName.textContent = v === 7 ? 'Aicha Kandicha' : 'Petit Taxi, no brakes' })
        set('bossHp', Math.round(sim.getF('boss_hp') / sim.getF('boss_max') * 300) / 300, v => { q.bossBar.style.transform = q.bossLate.style.transform = `scaleX(${v})` })
      }
      const bag = ABILITIES.map((_, i) => sim.level(i)).map((v, i) => (i < 4 && sim.level(i + 14) ? 0 : v))
      set('bag', bag.join(), () => {
        el.bag.innerHTML = [...bag.keys()].filter(i => bag[i] && i !== 13).sort((a, b) => (b >= 14) - (a >= 14)).map(i => `<div class="${i >= 14 ? 'evo' : ''}">${ABILITIES[i].icon}${i >= 14 ? '' : `<b>${bag[i]}</b>`}</div>`).join('')
      })
    },
    reset() {
      for (const k in seen) delete seen[k]
      for (const b of bubbles) b.el.remove()
      bubbles = []
      el.toast.innerHTML = el.bubbles.innerHTML = ''
      el.bubbles.style.opacity = el.toast.style.opacity = ''
      el.cards.classList.remove('warm')
      for (const s of ['cards', 'pause', 'end']) el[s].classList.remove('on')
    },
    gem() { once(el.xp, 'pop') },
    kill() { once(el.kills, 'pop') },
    hurt() { once(el.health, 'hit') },
    toast(big, small = '', cls = '') {
      const d = document.createElement('div')
      d.className = cls
      d.innerHTML = `<strong>${big}</strong><span>${small}</span>`
      el.toast.replaceChildren(d)
      setTimeout(() => d.remove(), 2400)
    },
    luck(kind) { ui.toast(...LUCK[kind], kind === 7 ? 'bad' : '') },
    say(kind, uid) {
      const lines = SAY[kind]
      if (!lines || bubbles.length > 4 || bubbles.some(b => b.uid === uid) || bubbles.filter(b => b.kind === kind).length > 1) return
      const d = document.createElement('div')
      d.innerHTML = `<p>${lines[Math.floor(Math.random() * lines.length)]}</p>`
      d.style.transform = 'translate(-999px, 0)'
      el.bubbles.append(d)
      bubbles.push({ el: d, uid, kind, t: 0, tall: kind === 7 ? 4 : kind === 4 ? 1.6 : 2.6 })
    },
    /** find(uid) gives the place of an enemy, project gives the pixel. */
    moveBubbles(dt, find, project) {
      bubbles = bubbles.filter(b => {
        b.t += dt
        const p = find(b.uid)
        if (b.t > 2.1 || !p) { b.el.remove(); return false }
        const [x, y] = project(p[0], b.tall, p[1])
        const off = x < -20 || x > innerWidth + 20 || y < 20 || y > innerHeight + 60
        b.el.style.opacity = off ? 0 : 1
        b.el.style.transform = `translate(${Math.max(Math.min(130, innerWidth / 2), Math.min(innerWidth - Math.min(130, innerWidth / 2), x))}px, ${Math.max(70, y)}px)`
        return true
      })
    },
    /** Shows the cards; calls back once with the chosen index. */
    cards(sim, done) {
      const ids = sim.choices(), evo = ids.some(i => i >= 14)
      q.cardTitle.textContent = evo ? 'Something is brewing!' : 'Level up!'
      q.row.innerHTML = ids.map((id, i) => {
        const a = ABILITIES[id], lv = sim.level(id), max = id === 4 || id === 12 ? 3 : 5, mate = PARTNER[id]
        const dots = id >= 14 ? 'Evolution' : id === 13 ? 'Who knows?' : Array.from({ length: max }, (_, k) => `<i class="${k <= lv ? 'on' : ''}"></i>`).join('')
        const text = lv && LEVEL_TEXT[id]?.[lv] || a.text
        const hint = id < 13 && mate !== undefined && sim.level(mate) && !lv ? `<br><span style="color:#ffc23d">Goes well with ${ABILITIES[mate].name}</span>` : ''
        return cardHtml(id, i, text, hint, dots)
      }).join('')
      const cards = [...q.row.children]
      picked = Math.min(1, cards.length - 1)
      const mark = i => { picked = i; cards.forEach((c, k) => c.classList.toggle('sel', k === i)) }
      const ready = performance.now() + 260
      let over = false
      choose = {
        move(d) { mark((picked + d + cards.length) % cards.length); sound('hover') },
        take(i = picked) {
          // A key still held from the fight must not pick a card.
          if (over || i >= cards.length || performance.now() < ready) return
          over = true
          mark(i)
          cards.forEach((c, k) => { c.style.animationDelay = '0s'; c.classList.add(k === i ? 'go' : 'no') })
          sound(ids[i] >= 14 ? 'evolve' : 'pick')
          setTimeout(() => { el.cards.classList.remove('on'); choose = null; done(i, ids[i]) }, 230)
        },
      }
      cards.forEach((c, i) => {
        c.onpointerenter = () => { if (!over && picked !== i) { mark(i); sound('hover') } }
        c.onclick = () => choose?.take(i)
      })
      mark(picked)
      el.cards.classList.add('on')
    },
    get choosing() { return choose },
    pause(on) { el.pause.classList.toggle('on', on) },
    end(sim, won) {
      const t = Math.floor(sim.getF('time'))
      el.end.className = won ? 'won on' : 'on'
      $('#end h2').textContent = won ? 'Cock-a-doodle-doo!' : 'Lost in the medina'
      $('#end p').textContent = won ? 'The sun is up, the cats are asleep, and breakfast is served.' : 'You wake up in a carpet shop. You have bought three.'
      $('#end .stats').innerHTML = [[`${Math.floor(t / 60)}:${String(t % 60).padStart(2, '0')}`, 'survived'], [sim.getU('kills'), 'sent home'], [sim.getU('level'), 'level']].map(([a, b]) => `<div><b>${a}</b>${b}</div>`).join('')
      $('#end .loot').innerHTML = ABILITIES.map((a, i) => (sim.level(i) && i !== 13 ? a.icon : '')).join('')
      $('#end button').textContent = won ? 'Another night' : 'One more night'
    },
  }
  return ui
}
