// Login (Supabase) e botão "Anexar pasta de save". Arquivo à parte: o app não foi alterado.
(() => {
  const URL_SB = 'https://hhdaqusyesfzyofrgeoz.supabase.co'
  const KEY = 'sb_publishable_FkcqUqDCiJNGGxOvF1haKg_zWImNcko' // chave pública
  const SESSION = 'diario-leonida:sessao'
  const PROGRESS = 'diario-leonida:progresso' // mesmo formato que o app grava

  // [id, ...nomes que o jogo grava no save], na ordem da história
  const MISSIONS = [["prologue","Prologue","Prólogo"],["gone-fishing","Gone Fishing","Tá nervoso? Vai pescar"],["gear-up","Gear Up","Preparar, apontar..."],["just-a-scratch","Just a Scratch","Só um arranhão"],["lab-fees","Lab Fees","Pendência química"],["unwanted-attention","Unwanted Attention","Atenção indesejada"],["pipework","Pipework","Vê se desencana"],["hey-arnold","Hey Arnold!","Ei, Arnold!"],["island-dreams","Island Dreams"],["feng-shui","Feng Shui"],["coming-home","Coming Home","De volta pra casa"],["buck-me","Buck Me"],["clean-up-after-donnie","Clean Up After Donnie","Pacote do Donnie"],["down-to-earth","Down to Earth","Caindo na real"],["clear-skies","Clear Skies","Tempo bom"],["day-release","Day Release","Curtindo a liberdade"],["swamped","Swamped","Foi pro brejo"],["don-gone","Don Gone","Don sumiu"],["recalibration","Recalibration","Recalibrando"],["tourist-trap","Tourist Trap","Armadilha de turista"],["home-sweet-home","Home Sweet Home","Nossa casa, nossa vida"],["discharge-time","Discharge Time","Paciente impaciente"],["whats-in-the-bag","What's in the Bag?","O que tem na bolsa?"],["ambulance-chaser","Ambulance Chaser","Caça-ambulância"],["just-moved-in","Just Moved In","Recém-chegados"],["girls-trip","Girls' Trip","Viagem das garotas"],["moses","Moses"],["daily-driver","Daily Driver","Motorista da rodada"],["slam-dunk","Slam Dunk","É Dunk que se recebe"],["breakfast-run","Breakfast Run","Café da manhã pra viagem"],["coffee-break","Coffee Break","Pausa para o café"],["afternoon-delight","Afternoon Delight","Delírios no Delights"],["thrillbillies","Thrillbillies","Caipiração"],["twist-wrist-smash-grab","Twist Wrist, Smash, Grab","Torce e retorce, esmaga e pega"],["checking-out","Checking Out","Pagando a conta"],["welcome-to-vice-city","Welcome to Vice City","Boas-vindas a Vice City"],["dealers-choice","Dealer's Choice","Farinha do mesmo saco"],["meet-the-heders","Meet the Heders","Uma saída com os Heders"],["dubious-provenance","Dubious Provenance","Procedência duvidosa"],["mami-knows-best","Mami Knows Best","Mami sempre tem razão"],["south-leonida-real-estate","South Leonida Real Estate","Imóveis do sul de Leonida"],["tyrone","Tyrone"],["here-kitty-kitty","Here, Kitty Kitty","Se ficar o gato pega, se correr o gato come"],["car-service","Car Service","Serviço de carro"],["top-billing","Top Billing","Hit na balada"],["boobie-time","Boobie Time","Hora do Boobie"],["first-impressions","First Impressions","Primeiras impressões"],["caught-slipping","Caught Slipping"],["crosstown-traffic","Crosstown Traffic","Tráfego em Transversal"],["credit-check","Credit Check","Análise de crédito"],["steal-the-zorrusso-for-randy","Steal the Zorrusso for Randy"],["sinfrontera-national-bank","Sinfrontera National Bank","Banco Nacional Sinfrontera"],["security-expert","Security Expert","Especialista em segurança"],["ride-or-die","Ride or Die","Vai ou racha"],["company-property","Company Property","Propriedade privada"],["the-missing-link","The Missing Link","Elo perdido"],["safe-word","Safe Word","Palavra de segurança"],["cooties","Cooties","Viralizando"],["hidden-charges","Hidden Charges","Cargas ocultas"],["bricked-up","Bricked Up","Tijolo por tijolo"],["the-cartel-heist","The Cartel Heist","Golpe do cartel"],["ocean-beach","Ocean Beach"],["another-life","Another Life","Em outra vida"],["company-cars","Company Cars","Carros da companhia"],["lawyer-up","Lawyer Up","Assistência jurídica"],["party-hard","Party Hard","Duro de festejar"],["heavy-lifting","Heavy Lifting","Carga pesada"],["photo-shoot","Photo/Shoot","Disparos fotográficos"],["making-gainz","Making Gainz","Ganhando massa"],["blood-sweat-and-gear","Blood Sweat and Gear"],["watch-it","Watch It","Da hora"],["cash-injections","Cash Injections","Injeção de grana"],["amateur-hour","Amateur Hour","Coisa de amador"],["too-much-baggage","Too Much Baggage","Mala sem alça"],["dirty-work","Dirty Work","Tá de sacanagem"],["adventures-in-babysitting","Adventures in Babysitting","Babá de marmanjo"],["fresh-evidence","Fresh Evidence","À prova de frescuras"],["childs-play","Child's Play","Brincadeira de criança"],["power-play","Power Play","Cabo de guerra"],["close-surveillance","Close Surveillance","Circuito fechado"],["delivery-method","Delivery Method","Opção de entrega"],["team-building","Team Building","Formação de quadril"],["fully-catered","Fully Catered","Catering completo"],["headliners","Headliners","Atrações principais"],["vcia-takedown","VCIA Takedown","Turbulência no Aeroporto de Vice City"],["sunset","Sunset","Tarde"],["starting-from-zero","Starting From Zero","Estaca zero"],["bird-in-the-hand","Bird in the Hand","Mais vale um na mão"],["taking-liberties","Taking Liberties","O preço da liberdade"],["doggie-bag","Doggie Bag","Dogado"],["vc-baby","VC Baby","Vice City, baby"],["operation-savage-glory","Operation Savage Glory","Operação glória brutal"],["protective-custody","Protective Custody","Sob custódia"],["the-end-of-the-road","The End of the Road","Fim da estrada"]]

  const read = (k) => {
    try {
      return JSON.parse(localStorage.getItem(k))
    } catch {
      return null
    }
  }
  const el = (tag, props = {}, ...children) => {
    const node = Object.assign(document.createElement(tag), props)
    node.append(...children)
    return node
  }

  document.head.append(
    el('style', {
      textContent: `
.entrar{position:fixed;inset:0;z-index:5000;display:grid;place-items:center;padding:1.5rem;background:var(--bg,#16121f);color:var(--text,#f3eef8);overflow:auto}
.entrar form{display:grid;gap:.8rem;width:min(360px,100%);text-align:center}
.entrar input{font:inherit;color:inherit;background:var(--surface,#1e1829);border:1px solid var(--line,#3a2f4d);border-radius:10px;padding:.8rem}
.anexar{margin-top:1rem;border-top:1px solid var(--line,#3a2f4d);padding-top:.75rem}
`,
    }),
  )

  // ---------- Login ----------
  async function auth(path, body, token) {
    const res = await fetch(URL_SB + '/auth/v1/' + path, {
      method: 'POST',
      headers: { apikey: KEY, 'Content-Type': 'application/json', ...(token && { Authorization: 'Bearer ' + token }) },
      body: JSON.stringify(body),
    })
    const data = await res.json().catch(() => ({}))
    if (!res.ok) throw Object.assign(new Error(data.msg || data.error_description || 'erro'), { status: res.status })
    return data
  }
  const keep = (d) =>
    localStorage.setItem(
      SESSION,
      JSON.stringify({
        access_token: d.access_token,
        refresh_token: d.refresh_token,
        expires_at: d.expires_at ?? Math.floor(Date.now() / 1000) + d.expires_in,
      }),
    )

  function showLogin() {
    if (document.querySelector('.entrar')) return
    const root = document.getElementById('root')
    root.inert = true
    let signup = false
    const email = el('input', { type: 'email', required: true, placeholder: 'Seu e-mail', autocomplete: 'email', ariaLabel: 'E-mail' })
    const password = el('input', { type: 'password', required: true, minLength: 6, placeholder: 'Sua senha', autocomplete: 'current-password', ariaLabel: 'Senha' })
    const submit = el('button', { className: 'btn btn--primary' }, 'Entrar')
    const swap = el('button', { type: 'button', className: 'link' }, 'Criar conta')
    const msg = el('p', { className: 'error', role: 'alert' })
    const form = el('form', {}, el('h1', {}, 'Diário de Leonida'), email, password, submit, swap, msg)
    const screen = el('div', { className: 'entrar' }, form)
    swap.onclick = () => {
      signup = !signup
      submit.textContent = signup ? 'Criar conta' : 'Entrar'
      swap.textContent = signup ? 'Já tenho conta' : 'Criar conta'
      password.autocomplete = signup ? 'new-password' : 'current-password'
      msg.textContent = ''
    }
    form.onsubmit = async (e) => {
      e.preventDefault()
      submit.disabled = true
      msg.textContent = ''
      try {
        const body = { email: email.value.trim(), password: password.value }
        const data = await auth(signup ? 'signup' : 'token?grant_type=password', body)
        if (!data.access_token) msg.textContent = 'Conta criada, mas o Supabase pede confirmação por e-mail.'
        else {
          keep(data)
          root.inert = false
          screen.remove()
          decorate()
        }
      } catch (err) {
        msg.textContent = !err.status
          ? 'Sem conexão com o servidor.'
          : signup
            ? 'Não foi possível criar a conta.'
            : 'E-mail ou senha incorretos.'
      } finally {
        submit.disabled = false
      }
    }
    document.body.append(screen)
  }

  async function logout() {
    await auth('logout?scope=local', {}, read(SESSION)?.access_token).catch(() => {})
    localStorage.removeItem(SESSION)
    location.reload()
  }

  async function start() {
    const s = read(SESSION)
    if (!s?.refresh_token) return showLogin()
    if (s.expires_at * 1000 > Date.now() + 60_000) return
    try {
      keep(await auth('token?grant_type=refresh_token', { refresh_token: s.refresh_token }))
    } catch (err) {
      // Sem internet o app continua aberto; sessão recusada volta para o login.
      if (err.status >= 400 && err.status < 500) {
        localStorage.removeItem(SESSION)
        showLogin()
      }
    }
  }

  // ---------- Pasta de save ----------
  // Cada save tem um cabeçalho (arquivo "1", 296 bytes): versão 6, data no byte 24
  // e o nome da missão em UTF-16 a partir do byte 36.
  const HEADER = 296
  const plain = (t) =>
    t
      .replace(/^\([^)]*\)\s*/, '') // "(Salvamento automático) "
      .normalize('NFD')
      .replace(/\p{M}/gu, '')
      .trim()
      .toLowerCase()

  async function readHeader(file) {
    if (file.name !== '1' || file.size !== HEADER) return null
    const buf = await file.arrayBuffer()
    const view = new DataView(buf)
    if (view.getUint32(0, true) !== 6) return null
    const title = new TextDecoder('utf-16le').decode(buf.slice(36)).split('\0')[0]
    return { title, time: view.getUint32(24, true) * 1000 }
  }

  async function attach(files) {
    const saves = (await Promise.all([...files].map((f) => readHeader(f).catch(() => null)))).filter(Boolean)
    saves.sort((a, b) => b.time - a.time)
    for (const save of saves) {
      const index = MISSIONS.findIndex(([, ...names]) => names.some((n) => plain(n) === plain(save.title)))
      if (index >= 0) return apply(index, save)
    }
    return saves.length
      ? 'Saves lidos, mas nenhum nome de missão reconhecido: ' + saves.map((s) => s.title).join(', ')
      : 'Nenhum save encontrado nessa pasta. Escolha a pasta "saves" do jogo.'
  }

  function apply(index, save) {
    const [id] = MISSIONS[index]
    const state = { lastMissionId: null, collected: [], activity: [], ...read(PROGRESS) }
    const found = 'Save de ' + new Date(save.time).toLocaleString('pt-BR') + ': ' + save.title + '.'
    if (state.lastMissionId === id) return found + ' O progresso já está em dia.'
    const forward = index > MISSIONS.findIndex(([m]) => m === state.lastMissionId)
    state.activity = [
      { id: Date.now(), kind: forward ? 'mission_done' : 'mission_undone', refId: forward ? id : state.lastMissionId, source: 'save', at: new Date().toISOString() },
      ...state.activity,
    ].slice(0, 15)
    Object.assign(state, { lastMissionId: id, source: 'save', saveLabel: save.title, updatedAt: new Date().toISOString() })
    localStorage.setItem(PROGRESS, JSON.stringify(state))
    document.dispatchEvent(new Event('visibilitychange')) // o app relê o progresso
    return found + ' Progresso atualizado.'
  }

  // O input fica fora do React, para a escolha não se perder se a tela redesenhar.
  let status = ''
  const input = el('input', { type: 'file', webkitdirectory: true, hidden: true, id: 'anexar-save' })
  input.onchange = async () => {
    const files = [...input.files]
    input.value = ''
    if (!files.length) return
    status = 'Lendo…'
    decorate()
    status = await attach(files).catch(() => 'Não foi possível ler a pasta.')
    decorate()
  }
  document.body.append(input)

  // ---------- Encaixe na tela do app ----------
  function decorate() {
    const header = document.querySelector('.header__right')
    if (header && !header.querySelector('.sair')) header.append(el('button', { className: 'btn btn--small btn--ghost sair', onclick: logout }, 'Sair'))

    const card = [...document.querySelectorAll('.progress-grid section')].find((s) => s.querySelector('h2')?.textContent === 'Pasta dos saves')
    if (!card) return
    let box = card.querySelector('.anexar')
    if (!box) {
      box = el(
        'div',
        { className: 'anexar' },
        el('button', { className: 'btn btn--primary', onclick: () => input.click() }, 'Anexar pasta de save'),
        el('p', { className: 'muted small' }, 'Funciona também com pastas dentro do AppData. Lê uma vez: anexe de novo depois de jogar. Nada é enviado.'),
        el('p', { className: 'small', role: 'status' }),
      )
      card.append(box)
    }
    const line = box.querySelector('[role=status]')
    if (line.textContent !== status) line.textContent = status
  }
  new MutationObserver(decorate).observe(document.getElementById('root'), { childList: true, subtree: true })

  start()
})()
