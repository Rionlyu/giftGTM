const get = s => document.querySelector(s)
const show = (s,yes) => get(s).toggleAttribute('hidden',!yes)
const write = (s,t) => {get(s).textContent = t}
const token = location.hash.slice(1)
let selection, busy = false, lookup = 0

async function api(path, body) {
  const r = await fetch('/api/' + path,{
    method:body ? 'POST' : 'GET', headers:{'x-gift-token':token,'content-type':'application/json'},
    body:JSON.stringify(body), redirect:'error'
  })
  const data = await r.json()
  if (!r.ok) throw Error(data.error)
  return data
}

function pointCard(p,active=false) {
  const item = document.createElement(active ? 'button' : 'div')
  item.className = 'point'
  item.innerHTML = '<svg aria-hidden="true"><use href="#pin"/></svg><span><strong></strong><small></small></span>'
  item.querySelector('strong').textContent = p.name
  item.querySelector('small').textContent = p.address
  if (active) {
    item.setAttribute('aria-pressed','false')
    item.onclick = () => {
      if (busy) return
      document.querySelectorAll('.point[aria-pressed]').forEach(x => x.setAttribute('aria-pressed',String(x === item)))
      select(p)
    }
  }
  return item
}
function select(point) {
  selection = point
  get('#confirm').disabled = !point
  write('#confirm',point ? 'Potwierdzam wybór · ' + point.name : 'Potwierdzam wybór')
  write('#error','')
}
function mapView(on) {
  lookup++
  show('iframe',on)
  if (on && !get('iframe').src) get('iframe').src = '/map'
  show('#list',!on)
  show('#chosen',false)
  for (const id of ['#mapTab','#listTab']) get(id).setAttribute('aria-pressed',String((id === '#mapTab') === on))
  get('#results').replaceChildren()
  write('#notice','Wypróbuj np. Warszawa, Poznań lub Kraków.')
  select(null)
}

async function find(q, page=1, map=false) {
  const seq = ++lookup
  const root = get('#results')
  if (page === 1) {
    root.replaceChildren()
    show('#chosen',false)
    select(null)
  }
  write('#notice','Szukamy punktów…')
  try {
    const {list,count,cached} = await api('points?q=' + encodeURIComponent(q) + '&page=' + page)
    if (seq !== lookup) return
    if (map) {
      const match = list.find(p => p.name === q)
      if (!match) throw Error('Wybierz czynny Paczkomat z opcją odbioru przesyłek.')
      get('#chosen').replaceChildren(pointCard(match))
      show('#chosen',true)
      select(match)
      get('#confirm').focus()
      return
    }
    write('#notice',cached ? (list.length ? 'Lista z kopii testowego katalogu InPost.' :
      'Brak punktu w kopii katalogu. Wypróbuj np. Warszawa, Kraków lub Poznań.') :
      list.length ? 'Wybierz punkt odbioru z listy.' : 'Brak punktów. Sprawdź pisownię i polskie znaki lub wpisz kod Paczkomatu.')
    root.querySelector('.more')?.remove()
    list.forEach(p => root.append(pointCard(p,true)))
    if (list.length && count > 50*page && page < 100) {
      const more = document.createElement('button')
      more.className = 'more'
      more.textContent = 'Pokaż więcej punktów'
      more.onclick = () => find(q,page+1)
      root.append(more)
    }
  } catch (e) {
    if (seq === lookup) {
      write('#notice','')
      write('#error',e.message)
    }
  }
}

function render(gift) {
  write('#product',gift.name)
  if (gift.image) {
    get('img').src = gift.image
    show('img',true)
    show('.hero-icon',false)
  }
  write('#valid','Link ważny do ' + new Date(gift.expires).toLocaleString('pl-PL',{
    day:'numeric', month:'long', hour:'2-digit', minute:'2-digit',timeZone:'Europe/Warsaw'
  }))
  const c = gift.choice
  show('#picker',!c)
  show('#refuse',false)
  show('#resume',c?.resume)
  if (!c) {
    write('h1','Wybierz Paczkomat')
    write('#lead','Mamy dla Ciebie prezent! Wskaż punkt odbioru. Nie musisz podawać swojego adresu ani telefonu.')
    show('nav',gift.map)
    mapView(gift.map)
    return
  }
  if (c.stage === 'declined') {
    write('h1','Dziękujemy za odpowiedź')
    write('#lead','Rezygnacja zapisana. Nie utworzymy zamówienia ani przesyłki.')
    return
  }
  write('h1','Paczkomat wybrany!')
  write('#lead','Zapisaliśmy Twój wybór. W tym teście paczka nie zostanie wysłana.')
  get('#finalPoint').replaceChildren(pointCard({name:c.point,address:c.address}))
  const states = {
    selected:[!c.setup.goodyReady ? 'oczekuje na konfigurację' :
      !c.setup.mapped ? 'brak przypisanego produktu' : 'gotowe do testu',
      c.setup.shipxReady ? 'oczekuje na Goody' : 'oczekuje na konfigurację'],
    goody:['trwa tworzenie zamówienia','oczekuje na Goody'],
    goody_check:['wymaga sprawdzenia','wstrzymano'],
    pending:['zamówienie w toku','oczekuje na Goody'],
    ordered:['zamówienie utworzone','oczekuje na rozpoczęcie'],
    shipx:['zamówienie utworzone','trwa tworzenie przesyłki'],
    shipx_check:['zamówienie utworzone','wymaga sprawdzenia'],
    recorded:['zamówienie utworzone','status przesyłki · ' + c.shipx]
  }
  get('#status').replaceChildren(...states[c.stage].map((t,index) => {
    const p = document.createElement('p')
    p.textContent = (index ? 'ShipX' : 'Goody') + ' Sandbox · ' + t
    return p
  }))
}

async function submit(path,body) {
  if (busy) return
  busy = true
  lookup++
  write('#error','')
  get('section').inert = true
  write('#lead','Sprawdzamy status…')
  try {
    render(await api(path,body))
  } catch (e) {
    write('#lead','Nie udało się potwierdzić wyniku. Sprawdź zaproszenie ponownie.')
    write('#error',e.message)
  } finally {
    busy = false
    get('section').inert = false
  }
}

get('form').onsubmit = e => {e.preventDefault(); find(get('input').value.trim())}
get('input').oninput = () => {lookup++; select(null); get('#results').replaceChildren(); write('#notice','')}
get('#mapTab').onclick = () => mapView(true)
get('#listTab').onclick = () => mapView(false)
window.addEventListener('message',e => {
  if (!busy && !get('iframe').hidden && e.origin === location.origin && e.source === get('iframe').contentWindow &&
      typeof e.data?.locker === 'string') find(e.data.locker,1,true)
})
get('#confirm').onclick = () => selection && submit('choice',{action:'accept',point:selection.name})
get('#resume').onclick = () => submit('resume',{})
get('#decline').onclick = () => {show('#picker',false); show('#refuse',true); get('#back').focus()}
get('#back').onclick = () => {show('#refuse',false); show('#picker',true); get('#decline').focus()}
get('#cancel').onclick = () => submit('choice',{action:'decline'})
async function start() {
  if (!/^[\w-]{43}$/.test(token)) {
    write('h1','Otwórz link z zaproszenia')
    write('#lead','Po zalogowaniu do ChatGPT wróć do wiadomości i kliknij „Wybieram Paczkomat”.')
    return
  }
  try {render(await api('gift'))}
  catch (e) {
    write('h1','Nie udało się otworzyć zaproszenia')
    write('#lead',e.message)
  }
}
window.addEventListener('hashchange',()=>location.reload())
start()
