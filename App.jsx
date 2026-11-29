import { useEffect, useMemo, useState } from 'react'
import {
  ArrowRight, Search, MapPin, CalendarDays, Users, Menu, X, Compass,
  Home, Repeat2, MessageCircle, Heart, ShieldCheck, Sparkles, ChevronDown,
  LogIn, LogOut, Plus, LayoutDashboard, UserRound, SlidersHorizontal
} from 'lucide-react'
import { supabase, isSupabaseConfigured } from './supabase'

const money = (value) => value == null ? 'Consulte o valor' : new Intl.NumberFormat('pt-BR',{style:'currency',currency:'BRL'}).format(value)
const fallbackImages = [
  'https://images.unsplash.com/photo-1571896349842-33c89424de2d?auto=format&fit=crop&w=1200&q=85',
  'https://images.unsplash.com/photo-1566073771259-6a8506099945?auto=format&fit=crop&w=1200&q=85',
  'https://images.unsplash.com/photo-1582719508461-905c673771fd?auto=format&fit=crop&w=1200&q=85',
  'https://images.unsplash.com/photo-1540541338287-41700207dee6?auto=format&fit=crop&w=1200&q=85'
]

export default function App() {
  const [session,setSession] = useState(null)
  const [profile,setProfile] = useState(null)
  const [listings,setListings] = useState([])
  const [loading,setLoading] = useState(true)
  const [page,setPage] = useState('home')
  const [mobileOpen,setMobileOpen] = useState(false)
  const [search,setSearch] = useState('')
  const [kind,setKind] = useState('all')
  const [authOpen,setAuthOpen] = useState(false)
  const [authMode,setAuthMode] = useState('login')
  const [notice,setNotice] = useState('')
  const [busy,setBusy] = useState(false)

  useEffect(() => {
    if (!supabase) { setLoading(false); return }
    supabase.auth.getSession().then(({data}) => setSession(data.session))
    const {data:{subscription}} = supabase.auth.onAuthStateChange((_event,next) => setSession(next))
    return () => subscription.unsubscribe()
  },[])

  useEffect(() => {
    if (!supabase) return
    let active = true
    async function load() {
      setLoading(true)
      const {data,error} = await supabase
        .from('listings')
        .select('id,title,description,price,currency,status,listing_type,category,location,image_urls,price_period,available_from,available_to,max_guests,created_at,weeks!listings_week_id_fkey(start_date,end_date,ownerships!weeks_ownership_id_fkey(resorts!ownerships_resort_id_fkey(name,city,state,country)))')
        .eq('status','active').order('created_at',{ascending:false}).limit(30)
      if (active) {
        if (!error) setListings(data || [])
        else setNotice('Não foi possível carregar os anúncios. Verifique as políticas de acesso (RLS) no Supabase.')
        setLoading(false)
      }
    }
    load()
    return () => { active = false }
  },[])

  useEffect(() => {
    if (!supabase || !session?.user) { setProfile(null); return }
    supabase.from('profiles').select('*').eq('id',session.user.id).maybeSingle().then(({data})=>setProfile(data))
  },[session])

  const filtered = useMemo(() => listings.filter(item => {
    const place = [item.title,item.location,item.category,item.weeks?.ownerships?.resorts?.name,item.weeks?.ownerships?.resorts?.city].filter(Boolean).join(' ').toLowerCase()
    return place.includes(search.toLowerCase()) && (kind === 'all' || item.listing_type === kind)
  }),[listings,search,kind])

  async function authenticate(e) {
    e.preventDefault()
    if (!supabase) return
    const form = new FormData(e.currentTarget)
    const email = form.get('email'), password = form.get('password')
    setBusy(true); setNotice('')
    if (authMode === 'signup') {
      const full_name = form.get('name')
      const {data,error} = await supabase.auth.signUp({email,password,options:{data:{full_name}}})
      if (error) setNotice(error.message)
      else {
        if (data.user && data.session) await supabase.from('profiles').upsert({id:data.user.id,full_name})
        setNotice('Cadastro iniciado. Se a confirmação de e-mail estiver ativada, confira sua caixa de entrada.')
        if (data.session) setAuthOpen(false)
      }
    } else {
      const {error} = await supabase.auth.signInWithPassword({email,password})
      if (error) setNotice(error.message); else setAuthOpen(false)
    }
    setBusy(false)
  }

  async function signOut() {
    await supabase?.auth.signOut()
    setPage('home')
  }

  function openAuth(mode='login') { setAuthMode(mode); setAuthOpen(true); setMobileOpen(false) }
  function go(next) { setPage(next); setMobileOpen(false); window.scrollTo({top:0,behavior:'smooth'}) }

  return <div className="app-shell">
    <header className="topbar">
      <a className="brand" href="#" onClick={e=>{e.preventDefault();go('home')}}>
        <span className="brand-mark"><Repeat2 size={21}/></span>
        <span>rent<span className="brand-amp">&</span>share</span>
      </a>
      <nav className={mobileOpen?'nav nav-open':'nav'}>
        <button className={page==='explore'?'nav-link active':'nav-link'} onClick={()=>go('explore')}>Explorar</button>
        <button className={page==='how'?'nav-link active':'nav-link'} onClick={()=>go('how')}>Como funciona</button>
        <button className={page==='community'?'nav-link active':'nav-link'} onClick={()=>go('community')}>Comunidade</button>
      </nav>
      <div className="top-actions">
        {session ? <>
          <button className="icon-button" title="Painel" onClick={()=>go('dashboard')}><LayoutDashboard size={18}/></button>
          <button className="user-chip" onClick={()=>go('dashboard')}><span className="avatar">{(profile?.full_name||session.user.email||'U').slice(0,1).toUpperCase()}</span><span>{profile?.full_name?.split(' ')[0]||'Minha conta'}</span></button>
          <button className="icon-button" title="Sair" onClick={signOut}><LogOut size={18}/></button>
        </> : <><button className="login-link" onClick={()=>openAuth('login')}>Entrar</button><button className="btn btn-dark btn-small" onClick={()=>openAuth('signup')}>Criar conta <ArrowRight size={15}/></button></>}
      </div>
      <button className="mobile-toggle" onClick={()=>setMobileOpen(!mobileOpen)}>{mobileOpen?<X/>:<Menu/>}</button>
    </header>

    {notice && <div className="notice"><span>{notice}</span><button onClick={()=>setNotice('')}><X size={16}/></button></div>}

    {page==='home' && <main>
      <section className="hero">
        <div className="hero-copy">
          <div className="eyebrow"><span className="eyebrow-dot"></span> O jeito inteligente de viajar</div>
          <h1>Seu lugar no mundo.<br/><em>Mais possibilidades.</em></h1>
          <p className="hero-lead">Alugue, compartilhe ou troque semanas em resorts. Sua propriedade de férias pode abrir portas para experiências pelo mundo.</p>
          <div className="search-panel">
            <label className="search-field"><MapPin size={18}/><span><small>DESTINO</small><input value={search} onChange={e=>setSearch(e.target.value)} placeholder="Para onde você quer ir?"/></span></label>
            <div className="search-divider"></div>
            <label className="search-field"><CalendarDays size={18}/><span><small>EXPERIÊNCIA</small><select value={kind} onChange={e=>setKind(e.target.value)}><option value="all">Aluguel ou intercâmbio</option><option value="rental">Aluguel</option><option value="exchange">Intercâmbio</option></select></span></label>
            <button className="btn btn-green search-submit" onClick={()=>go('explore')}><Search size={18}/> Buscar</button>
          </div>
          <div className="hero-proof"><div className="proof-avatars"><span>R</span><span>M</span><span>A</span><span>+</span></div><p><strong>Uma nova forma de aproveitar.</strong><br/>Conectando proprietários e viajantes.</p></div>
        </div>
        <div className="hero-visual">
          <img className="hero-photo" src="https://images.unsplash.com/photo-1571896349842-33c89424de2d?auto=format&fit=crop&w=1400&q=90" alt="Resort tropical com piscina"/>
          <div className="floating-card float-top"><span className="float-icon"><Sparkles size={17}/></span><span><b>Viaje com liberdade</b><small>Novos destinos, novas histórias</small></span></div>
          <div className="floating-card float-bottom"><div className="mini-thumb"></div><span><b>Compartilhe seu espaço</b><small>Faça sua semana render</small></span><ArrowRight size={17}/></div>
          <div className="image-caption">Experiências que vão além da hospedagem <span>✳</span></div>
        </div>
      </section>

      <section className="trust-strip"><span>UMA REDE PARA QUEM AMA VIAJAR</span><div><ShieldCheck size={17}/> Conexões mais seguras</div><div><Repeat2 size={17}/> Aluguel e intercâmbio</div><div><Heart size={17}/> Comunidade de viajantes</div></section>

      <section className="section listings-section">
        <div className="section-heading"><div><div className="eyebrow">ESCOLHA SUA PRÓXIMA EXPERIÊNCIA</div><h2>Descubra lugares<br/><em>para chamar de seus.</em></h2></div><button className="text-link" onClick={()=>go('explore')}>Ver todos os anúncios <ArrowRight size={17}/></button></div>
        <ListingGrid items={filtered.slice(0,3)} loading={loading} onOpenAuth={()=>openAuth('signup')} onNotice={setNotice}/>
      </section>

      <section className="feature-band"><div className="feature-image"><img src="https://images.unsplash.com/photo-1530789253388-582c481c54b0?auto=format&fit=crop&w=1200&q=85" alt="Vista de viagem em destino tropical"/></div><div className="feature-copy"><div className="eyebrow light">PROPRIEDADE COMPARTILHADA, LIBERDADE AMPLIADA</div><h2>Você já tem o lugar.<br/><em>Agora multiplique os caminhos.</em></h2><p>O Rent & Share aproxima pessoas que desejam aproveitar melhor suas semanas de férias. Encontre oportunidades, anuncie sua disponibilidade e converse diretamente com outros membros.</p><button className="btn btn-cream" onClick={()=>go('how')}>Conheça a plataforma <ArrowRight size={16}/></button></div></section>
    </main>}

    {page==='explore' && <main className="page-wrap">
      <div className="page-intro"><div className="eyebrow">MARKETPLACE RENT & SHARE</div><h1>Encontre sua próxima <em>estadia.</em></h1><p>Explore semanas disponíveis para aluguel e intercâmbio.</p></div>
      <div className="explore-tools"><label className="explore-search"><Search size={18}/><input value={search} onChange={e=>setSearch(e.target.value)} placeholder="Busque por destino, resort ou experiência"/></label><select value={kind} onChange={e=>setKind(e.target.value)}><option value="all">Todas as oportunidades</option><option value="rental">Somente aluguel</option><option value="exchange">Somente intercâmbio</option></select><span className="result-count">{filtered.length} oportunidades</span></div>
      <ListingGrid items={filtered} loading={loading} onOpenAuth={()=>openAuth('signup')} onNotice={setNotice}/>
    </main>}

    {page==='how' && <main className="page-wrap"><div className="page-intro"><div className="eyebrow">SIMPLES E CONECTADO</div><h1>Viajar melhor pode ser <em>mais simples.</em></h1><p>Uma plataforma para aproximar proprietários e pessoas em busca de novas experiências.</p></div><div className="steps-grid"><Step n="01" icon={<Home/>} title="Encontre ou anuncie" text="Explore semanas disponíveis ou cadastre sua propriedade e períodos de uso."/><Step n="02" icon={<Repeat2/>} title="Conecte-se" text="Escolha aluguel ou intercâmbio e envie uma solicitação ao proprietário."/><Step n="03" icon={<MessageCircle/>} title="Combine os detalhes" text="Converse com a outra pessoa e acompanhe as solicitações pela sua conta."/></div><div className="how-cta"><div><h2>Pronto para começar?</h2><p>Crie sua conta e faça parte da comunidade.</p></div><button className="btn btn-green" onClick={()=>openAuth('signup')}>Criar minha conta <ArrowRight size={16}/></button></div></main>}

    {page==='community' && <main className="page-wrap"><div className="page-intro"><div className="eyebrow">COMUNIDADE</div><h1>Viajar também é <em>compartilhar.</em></h1><p>Conheça pessoas, acompanhe publicações e troque experiências com outros membros.</p></div><div className="community-card"><div className="community-icon"><Users size={30}/></div><h2>Uma comunidade em construção</h2><p>O banco do Rent & Share já possui estrutura para publicações, curtidas, comentários, seguidores e mensagens. Entre para acessar sua área de membro.</p><button className="btn btn-dark" onClick={()=>session?go('dashboard'):openAuth('signup')}>{session?'Ir para meu painel':'Fazer parte da comunidade'} <ArrowRight size={16}/></button></div></main>}

    {page==='dashboard' && <main className="page-wrap"><div className="page-intro"><div className="eyebrow">SUA ÁREA RENT & SHARE</div><h1>Olá, <em>{profile?.full_name?.split(' ')[0]||'viajante'}.</em></h1><p>Gerencie sua conta e acompanhe suas oportunidades.</p></div>{session?<Dashboard session={session} profile={profile} listings={listings.filter(x=>x.owner_id===session.user.id)} onNotice={setNotice} onRefresh={()=>location.reload()}/>:<div className="community-card"><h2>Entre na sua conta</h2><button className="btn btn-dark" onClick={()=>openAuth('login')}>Entrar <ArrowRight size={16}/></button></div>}</main>}

    <footer className="footer"><div className="footer-top"><a className="brand brand-footer" href="#" onClick={e=>{e.preventDefault();go('home')}}><span className="brand-mark"><Repeat2 size={21}/></span><span>rent<span className="brand-amp">&</span>share</span></a><p>Mais possibilidades para suas experiências de viagem.</p><button className="btn btn-cream" onClick={()=>openAuth('signup')}>Comece agora <ArrowRight size={15}/></button></div><div className="footer-bottom"><span>© {new Date().getFullYear()} Rent & Share. Todos os direitos reservados.</span><span>Feito para conectar pessoas e experiências.</span></div></footer>

    {authOpen && <div className="modal-backdrop" onMouseDown={e=>{if(e.target===e.currentTarget)setAuthOpen(false)}}><div className="auth-modal"><button className="modal-close" onClick={()=>setAuthOpen(false)}><X/></button><div className="eyebrow">BEM-VINDO AO RENT & SHARE</div><h2>{authMode==='login'?'Que bom ter você de volta.':'Sua próxima experiência começa aqui.'}</h2><p>{authMode==='login'?'Entre para acessar sua conta.':'Crie sua conta para explorar a comunidade.'}</p><form onSubmit={authenticate}>{authMode==='signup'&&<label>Nome completo<input name="name" required placeholder="Como podemos te chamar?"/></label>}<label>E-mail<input name="email" type="email" required placeholder="voce@email.com"/></label><label>Senha<input name="password" type="password" minLength="6" required placeholder="Mínimo de 6 caracteres"/></label><button className="btn btn-green full" disabled={busy}>{busy?'Aguarde...':authMode==='login'?'Entrar na plataforma':'Criar minha conta'} <ArrowRight size={16}/></button></form><div className="auth-switch">{authMode==='login'?'Ainda não tem conta?':'Já tem uma conta?'} <button onClick={()=>setAuthMode(authMode==='login'?'signup':'login')}>{authMode==='login'?'Cadastre-se':'Entrar'}</button></div></div></div>}
    {!isSupabaseConfigured && <div className="config-banner">Para conectar ao seu projeto, configure as duas variáveis do arquivo <b>.env</b> conforme o README.</div>}
  </div>
}

function ListingGrid({items,loading,onOpenAuth,onNotice}) {
  if (loading) return <div className="empty-state">Carregando oportunidades...</div>
  if (!items.length) return <div className="empty-state"><div className="empty-icon"><Compass size={27}/></div><h3>As primeiras oportunidades estão chegando.</h3><p>Ainda não há anúncios publicados. Você pode ser uma das primeiras pessoas a anunciar.</p><button className="btn btn-dark" onClick={onOpenAuth}>Quero anunciar <ArrowRight size={15}/></button></div>
  return <div className="listing-grid">{items.map((item,i)=>{
    const resort=item.weeks?.ownerships?.resorts
    const image=item.image_urls?.[0]||fallbackImages[i%fallbackImages.length]
    return <article className="listing-card" key={item.id}><div className="listing-image"><img src={image} alt={item.title}/><span className="listing-type">{item.listing_type==='exchange'?'Intercâmbio':'Para alugar'}</span><button className="save-btn" title="Salvar anúncio" onClick={()=>onNotice('Entre na sua conta para salvar oportunidades.')}><Heart size={17}/></button></div><div className="listing-body"><div className="listing-location"><MapPin size={14}/>{item.location||[resort?.city,resort?.state].filter(Boolean).join(', ')||'Destino não informado'}</div><h3>{item.title}</h3><p>{item.description||resort?.name||'Uma oportunidade para sua próxima viagem.'}</p><div className="listing-meta"><span><CalendarDays size={14}/>{item.weeks?.start_date?new Date(item.weeks.start_date+'T12:00:00').toLocaleDateString('pt-BR'):'Datas a combinar'}</span><span><Users size={14}/>{item.max_guests||'—'} hóspedes</span></div><div className="listing-price"><div><strong>{money(item.price)}</strong><small>{item.price_period==='per_night'?'por noite':'valor anunciado'}</small></div><button onClick={onOpenAuth} aria-label="Ver oportunidade"><ArrowRight size={18}/></button></div></div></article>
  })}</div>
}

function Step({n,icon,title,text}) { return <article className="step-card"><div className="step-top"><span>{n}</span><div>{icon}</div></div><h3>{title}</h3><p>{text}</p></article> }

function Dashboard({session,profile,listings,onNotice,onRefresh}) {
  const [myListings,setMyListings]=useState([])
  const [showForm,setShowForm]=useState(false)
  const [saving,setSaving]=useState(false)
  const [myName,setMyName]=useState(profile?.full_name||'')
  const [form,setForm]=useState({resort:'',city:'',state:'',title:'',description:'',price:'',type:'rental',start:'',end:'',guests:'2',imageFile:null})
  useEffect(()=>{
    if(!supabase)return
    supabase.from('listings').select('id,title,price,status,listing_type,location,created_at').eq('owner_id',session.user.id).order('created_at',{ascending:false}).then(({data})=>setMyListings(data||[]))
  },[session])
  async function saveProfile(e){e.preventDefault();const {error}=await supabase.from('profiles').upsert({id:session.user.id,full_name:myName});onNotice(error?error.message:'Perfil atualizado.');}
  async function createListing(e){
    e.preventDefault()
    if (form.end <= form.start) { onNotice('A data final precisa ser posterior à data inicial.'); return }
    if (form.imageFile && !['image/jpeg','image/png','image/webp'].includes(form.imageFile.type)) { onNotice('Use uma imagem JPG, PNG ou WEBP.'); return }
    if (form.imageFile && form.imageFile.size > 8 * 1024 * 1024) { onNotice('A imagem deve ter no máximo 8 MB.'); return }
    setSaving(true)
    try {
      let {data:resort,error}=await supabase.from('resorts').select('id').eq('name',form.resort).eq('city',form.city).maybeSingle()
      if(error) throw error
      if(!resort){const result=await supabase.from('resorts').insert({name:form.resort,city:form.city,state:form.state||null,country:'BR'}).select('id').single();if(result.error)throw result.error;resort=result.data}
      const own=await supabase.from('ownerships').insert({owner_id:session.user.id,resort_id:resort.id,ownership_type:'other'}).select('id').single()
      if(own.error)throw own.error
      const week=await supabase.from('weeks').insert({ownership_id:own.data.id,start_date:form.start,end_date:form.end,status:'available'}).select('id').single()
      if(week.error)throw week.error
      let imageUrl = null
      if (form.imageFile) {
        const extension = form.imageFile.name.split('.').pop()?.toLowerCase() || 'jpg'
        const path = `${session.user.id}/${crypto.randomUUID()}.${extension}`
        const uploaded = await supabase.storage.from('listing-images').upload(path, form.imageFile, { upsert: false, contentType: form.imageFile.type })
        if (uploaded.error) throw uploaded.error
        imageUrl = supabase.storage.from('listing-images').getPublicUrl(path).data.publicUrl
      }
      const listing=await supabase.from('listings').insert({week_id:week.data.id,owner_id:session.user.id,listing_type:form.type,title:form.title,description:form.description,price:form.price?Number(form.price):null,location:[form.city,form.state].filter(Boolean).join(', '),category:form.type==='rental'?'Hospedagem':'Intercâmbio',image_urls:imageUrl?[imageUrl]:[],price_period:'per_night',available_from:form.start,available_to:form.end,max_guests:Number(form.guests),status:'active'}).select('id').single()
      if(listing.error)throw listing.error
      onNotice('Anúncio criado com sucesso!');setShowForm(false);onRefresh()
    } catch(err) { onNotice('Não foi possível publicar: '+(err.message||'verifique as permissões RLS e os campos obrigatórios.')) }
    setSaving(false)
  }
  return <div className="dashboard-layout"><aside className="dash-sidebar"><div className="dash-user"><div className="avatar avatar-large">{(profile?.full_name||session.user.email||'U').slice(0,1).toUpperCase()}</div><div><b>{profile?.full_name||'Membro Rent & Share'}</b><small>{session.user.email}</small></div></div><div className="dash-nav"><span className="dash-nav-active"><LayoutDashboard size={17}/> Visão geral</span><span><Home size={17}/> Meus anúncios</span><span><MessageCircle size={17}/> Mensagens</span><span><UserRound size={17}/> Meu perfil</span></div><div className="verified-note"><ShieldCheck size={18}/><span>Complete seu perfil e solicite verificação para gerar mais confiança na comunidade.</span></div></aside><div className="dash-content"><div className="dash-heading"><div><div className="eyebrow">PAINEL DO MEMBRO</div><h2>Seu espaço, suas viagens.</h2></div><button className="btn btn-green" onClick={()=>setShowForm(!showForm)}><Plus size={17}/> Novo anúncio</button></div><div className="stat-grid"><div className="stat-card"><span>Anúncios ativos</span><b>{myListings.filter(x=>x.status==='active').length}</b><small>Suas oportunidades</small></div><div className="stat-card"><span>Solicitações</span><b>—</b><small>Consulte em breve</small></div><div className="stat-card"><span>Verificação</span><b>{profile?.is_verified?'Verificado':'Pendente'}</b><small>Identidade do membro</small></div></div>
    {showForm&&<form className="publish-form" onSubmit={createListing}><div className="form-title"><div><h3>Publicar oportunidade</h3><p>Cadastre a semana que deseja disponibilizar.</p></div><button type="button" className="icon-button" onClick={()=>setShowForm(false)}><X/></button></div><div className="form-grid"><label>Nome do resort<input required value={form.resort} onChange={e=>setForm({...form,resort:e.target.value})} placeholder="Ex.: Resort das Dunas"/></label><label>Cidade<input required value={form.city} onChange={e=>setForm({...form,city:e.target.value})} placeholder="Cidade"/></label><label>Estado<input value={form.state} onChange={e=>setForm({...form,state:e.target.value})} placeholder="UF"/></label><label>Tipo<select value={form.type} onChange={e=>setForm({...form,type:e.target.value})}><option value="rental">Aluguel</option><option value="exchange">Intercâmbio</option></select></label><label className="span-2">Título do anúncio<input required value={form.title} onChange={e=>setForm({...form,title:e.target.value})} placeholder="Ex.: Semana de férias em resort à beira-mar"/></label><label className="span-2">Descrição<textarea value={form.description} onChange={e=>setForm({...form,description:e.target.value})} placeholder="Conte detalhes da acomodação e da experiência."/></label><label>Início da semana<input required type="date" value={form.start} onChange={e=>setForm({...form,start:e.target.value})}/></label><label>Fim da semana<input required type="date" value={form.end} onChange={e=>setForm({...form,end:e.target.value})}/></label><label>Preço total (R$)<input type="number" min="0" step="0.01" value={form.price} onChange={e=>setForm({...form,price:e.target.value})} placeholder="Ex.: 2500"/></label><label>Hóspedes<input type="number" min="1" value={form.guests} onChange={e=>setForm({...form,guests:e.target.value})}/></label><label className="span-2">Foto do anúncio (JPG, PNG ou WEBP · até 8 MB)<input type="file" accept="image/jpeg,image/png,image/webp" onChange={e=>setForm({...form,imageFile:e.target.files?.[0]||null})}/>{form.imageFile&&<small>{form.imageFile.name}</small>}</label></div><button className="btn btn-green" disabled={saving}>{saving?'Publicando...':'Publicar anúncio'} <ArrowRight size={16}/></button></form>}
    <div className="panel-card"><div className="panel-heading"><h3>Meus anúncios</h3><span>{myListings.length} cadastrados</span></div>{myListings.length?<div className="my-listings">{myListings.map(x=><div key={x.id}><div><b>{x.title}</b><small>{x.location||'Local não informado'} · {x.listing_type==='exchange'?'Intercâmbio':'Aluguel'}</small></div><strong>{money(x.price)}</strong><span className={'status '+x.status}>{x.status==='active'?'Ativo':x.status}</span></div>)}</div>:<div className="empty-inline"><Home size={22}/><p>Você ainda não publicou oportunidades.</p><button className="text-link" onClick={()=>setShowForm(true)}>Criar primeiro anúncio <ArrowRight size={15}/></button></div>}</div>
    <form className="panel-card profile-form" onSubmit={saveProfile}><h3>Meu perfil</h3><label>Nome completo<input value={myName} onChange={e=>setMyName(e.target.value)} placeholder="Seu nome"/></label><button className="btn btn-dark btn-small">Salvar perfil</button></form>
  </div></div>
}
