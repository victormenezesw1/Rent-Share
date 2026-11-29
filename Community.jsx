import { useEffect, useMemo, useState } from 'react'
import { Heart, MessageCircle, Send, UserPlus, Bookmark, Plus, Image, LoaderCircle, ArrowLeft, Users } from 'lucide-react'
import { supabase } from './supabase'

const time = (v) => new Date(v).toLocaleString('pt-BR',{dateStyle:'short',timeStyle:'short'})
export default function Community({session,onNotice,onMessage}) {
  const [posts,setPosts]=useState([])
  const [profiles,setProfiles]=useState({})
  const [liked,setLiked]=useState(new Set())
  const [followed,setFollowed]=useState(new Set())
  const [saved,setSaved]=useState(new Set())
  const [comments,setComments]=useState({})
  const [commentText,setCommentText]=useState({})
  const [draft,setDraft]=useState('')
  const [media,setMedia]=useState(null)
  const [busy,setBusy]=useState(false)
  const [tab,setTab]=useState('feed')
  const [members,setMembers]=useState([])
  const [messages,setMessages]=useState([])
  const [activeConversation,setActiveConversation]=useState(null)
  const [messageText,setMessageText]=useState('')
  const [conversations,setConversations]=useState([])
  const [loading,setLoading]=useState(true)

  async function loadFeed(){
    setLoading(true)
    const {data,error}=await supabase.from('posts').select('id,author_id,content,media_url,created_at,hashtags').eq('visibility','public').order('created_at',{ascending:false}).limit(50)
    if(error){onNotice(error.message);setLoading(false);return}
    const rows=data||[];setPosts(rows)
    const ids=[...new Set(rows.map(x=>x.author_id))]
    if(ids.length){const p=await supabase.from('profiles').select('id,full_name').in('id',ids);setProfiles(Object.fromEntries((p.data||[]).map(x=>[x.id,x])))}
    const [l,f,s]=await Promise.all([
      supabase.from('post_likes').select('post_id').eq('user_id',session.user.id),
      supabase.from('follows').select('following_id').eq('follower_id',session.user.id),
      supabase.from('saved_posts').select('post_id').eq('user_id',session.user.id)
    ])
    setLiked(new Set((l.data||[]).map(x=>x.post_id)));setFollowed(new Set((f.data||[]).map(x=>x.following_id)));setSaved(new Set((s.data||[]).map(x=>x.post_id)))
    setLoading(false)
  }
  async function loadMembers(){
    const p=await supabase.from('profiles').select('id,full_name').neq('id',session.user.id).limit(50)
    setMembers(p.data||[])
  }
  async function loadConversations(){
    const m=await supabase.from('conversation_members').select('conversation_id').eq('user_id',session.user.id)
    const ids=(m.data||[]).map(x=>x.conversation_id)
    if(!ids.length){setConversations([]);return}
    const c=await supabase.from('conversations').select('id,updated_at').in('id',ids).order('updated_at',{ascending:false})
    setConversations(c.data||[])
  }
  useEffect(()=>{loadFeed();loadMembers();loadConversations()},[session.user.id])
  async function publish(e){
    e.preventDefault();if(!draft.trim()&&!media)return
    setBusy(true)
    try{
      let mediaUrl=null
      if(media){
        if(!['image/jpeg','image/png','image/webp'].includes(media.type)||media.size>8*1024*1024)throw new Error('Envie JPG, PNG ou WEBP de até 8 MB.')
        const path=`${session.user.id}/posts/${crypto.randomUUID()}-${media.name.replace(/[^a-zA-Z0-9._-]/g,'')}`
        const up=await supabase.storage.from('listing-images').upload(path,media,{contentType:media.type})
        if(up.error)throw up.error
        mediaUrl=supabase.storage.from('listing-images').getPublicUrl(path).data.publicUrl
      }
      const r=await supabase.from('posts').insert({author_id:session.user.id,content:draft.trim()||null,media_url:mediaUrl,visibility:'public'});if(r.error)throw r.error
      setDraft('');setMedia(null);await loadFeed();onNotice('Publicação compartilhada!')
    }catch(e){onNotice('Não foi possível publicar: '+e.message)}finally{setBusy(false)}
  }
  async function toggleLike(id){
    const has=liked.has(id);const r=has?await supabase.from('post_likes').delete().eq('post_id',id).eq('user_id',session.user.id):await supabase.from('post_likes').insert({post_id:id,user_id:session.user.id})
    if(r.error)onNotice(r.error.message);else setLiked(prev=>{const n=new Set(prev);has?n.delete(id):n.add(id);return n})
  }
  async function toggleFollow(id){
    const has=followed.has(id);const r=has?await supabase.from('follows').delete().eq('follower_id',session.user.id).eq('following_id',id):await supabase.from('follows').insert({follower_id:session.user.id,following_id:id})
    if(r.error)onNotice(r.error.message);else setFollowed(prev=>{const n=new Set(prev);has?n.delete(id):n.add(id);return n})
  }
  async function toggleSave(id){
    const has=saved.has(id);const r=has?await supabase.from('saved_posts').delete().eq('user_id',session.user.id).eq('post_id',id):await supabase.from('saved_posts').insert({user_id:session.user.id,post_id:id})
    if(r.error)onNotice(r.error.message);else setSaved(prev=>{const n=new Set(prev);has?n.delete(id):n.add(id);return n})
  }
  async function showComments(id){
    const r=await supabase.from('comments').select('id,author_id,content,created_at').eq('post_id',id).order('created_at')
    if(r.error){onNotice(r.error.message);return}
    const ids=[...new Set((r.data||[]).map(x=>x.author_id))]
    let names={}
    if(ids.length){const p=await supabase.from('profiles').select('id,full_name').in('id',ids);names=Object.fromEntries((p.data||[]).map(x=>[x.id,x.full_name]))}
    setProfiles(p=>({...p,...Object.fromEntries(Object.entries(names).map(([id,full_name])=>[id,{...(p[id]||{}),full_name}]))}))
    setComments(p=>({...p,[id]:r.data||[]}))
  }
  async function addComment(id){
    const content=(commentText[id]||'').trim();if(!content)return
    const r=await supabase.from('comments').insert({post_id:id,author_id:session.user.id,content})
    if(r.error)onNotice(r.error.message);else{setCommentText(p=>({...p,[id]:''}));await showComments(id)}
  }
  async function startChat(userId){
    setBusy(true)
    try{
      const c=await supabase.from('conversations').insert({created_by:session.user.id}).select('id').single()
      if(c.error)throw c.error
      const m=await supabase.from('conversation_members').insert([{conversation_id:c.data.id,user_id:session.user.id},{conversation_id:c.data.id,user_id:userId}])
      if(m.error)throw m.error
      await loadConversations();setActiveConversation(c.data.id);setTab('messages');await loadMessages(c.data.id)
    }catch(e){onNotice('Não foi possível iniciar conversa: '+e.message)}finally{setBusy(false)}
  }
  async function loadMessages(id){
    const r=await supabase.from('messages').select('id,sender_id,content,created_at').eq('conversation_id',id).order('created_at')
    if(r.error)onNotice(r.error.message);else setMessages(r.data||[])
  }
  async function sendMessage(e){
    e.preventDefault();if(!messageText.trim()||!activeConversation)return
    const r=await supabase.from('messages').insert({conversation_id:activeConversation,sender_id:session.user.id,content:messageText.trim()})
    if(r.error)onNotice(r.error.message);else{setMessageText('');await loadMessages(activeConversation)}
  }
  const mine=useMemo(()=>posts.filter(x=>x.author_id===session.user.id),[posts,session.user.id])
  return <section className="social-wrap">
    <div className="social-tabs">
      <button className={tab==='feed'?'selected':''} onClick={()=>setTab('feed')}>Feed</button>
      <button className={tab==='members'?'selected':''} onClick={()=>setTab('members')}>Membros</button>
      <button className={tab==='messages'?'selected':''} onClick={()=>{setTab('messages');loadConversations()}}>Mensagens</button>
      <button className={tab==='saved'?'selected':''} onClick={()=>setTab('saved')}>Salvos ({saved.size})</button>
    </div>
    {tab==='feed'&&<>
      <form className="social-compose" onSubmit={publish}><strong>Compartilhe uma experiência</strong><textarea value={draft} onChange={e=>setDraft(e.target.value)} placeholder="Conte sobre sua última viagem, resort ou dica..." rows="3"/><div className="compose-actions"><label className="social-upload"><Image size={17}/> Foto <input type="file" accept="image/jpeg,image/png,image/webp" onChange={e=>setMedia(e.target.files?.[0]||null)}/></label><span>{media?.name||'Sua publicação ficará visível para a comunidade'}</span><button className="btn btn-blue" disabled={busy}>{busy?'Publicando...':<><Plus size={16}/> Publicar</>}</button></div></form>
      {loading?<div className="social-empty"><LoaderCircle className="spin"/> Carregando feed...</div>:posts.filter(p=>p.visibility==='public').map(post=><article className="post-card" key={post.id}><div className="post-head"><div className="member-avatar">{(profiles[post.author_id]?.full_name||'M').slice(0,1).toUpperCase()}</div><div><b>{profiles[post.author_id]?.full_name||'Membro Rent & Share'}</b><small>{time(post.created_at)}</small></div>{post.author_id!==session.user.id&&<button className="follow-btn" onClick={()=>toggleFollow(post.author_id)}>{followed.has(post.author_id)?'Seguindo':'Seguir'}</button>}</div>{post.content&&<p className="post-content">{post.content}</p>}{post.media_url&&<img className="post-media" src={post.media_url} alt="Imagem da publicação"/>}<div className="post-actions"><button onClick={()=>toggleLike(post.id)} className={liked.has(post.id)?'liked':''}><Heart size={17} fill={liked.has(post.id)?'currentColor':'none'}/> {liked.has(post.id)?'Curtido':'Curtir'}</button><button onClick={()=>comments[post.id]?setComments(p=>{const n={...p};delete n[post.id];return n}):showComments(post.id)}><MessageCircle size={17}/> Comentar</button><button onClick={()=>toggleSave(post.id)}><Bookmark size={17} fill={saved.has(post.id)?'currentColor':'none'}/> {saved.has(post.id)?'Salvo':'Salvar'}</button></div>{comments[post.id]&&<div className="comments-area">{comments[post.id].map(c=><p key={c.id}><b>{profiles[c.author_id]?.full_name||'Membro'}:</b> {c.content}</p>)}<form onSubmit={e=>{e.preventDefault();addComment(post.id)}}><input value={commentText[post.id]||''} onChange={e=>setCommentText(p=>({...p,[post.id]:e.target.value}))} placeholder="Escreva um comentário..."/><button aria-label="Enviar comentário"><Send size={17}/></button></form></div>}</article>)}
      {!loading&&!posts.length&&<div className="social-empty">Ainda não há publicações. Seja o primeiro a compartilhar uma experiência!</div>}
    </>}
    {tab==='members'&&<div className="members-list">{members.map(m=><article key={m.id}><div className="member-avatar">{(m.full_name||'M').slice(0,1).toUpperCase()}</div><div><b>{m.full_name||'Membro Rent & Share'}</b><small>Comunidade Rent & Share</small></div><button className="btn btn-blue btn-small" disabled={busy} onClick={()=>startChat(m.id)}><MessageCircle size={15}/> Conversar</button></article>)}</div>}
    {tab==='messages'&&<div className="messages-panel">{activeConversation?<><button className="text-link" onClick={()=>setActiveConversation(null)}><ArrowLeft size={16}/> Voltar às conversas</button><div className="messages-list">{messages.map(m=><div className={m.sender_id===session.user.id?'message mine':'message'} key={m.id}><p>{m.content}</p><small>{time(m.created_at)}</small></div>)}</div><form onSubmit={sendMessage} className="send-message"><input value={messageText} onChange={e=>setMessageText(e.target.value)} placeholder="Digite sua mensagem..."/><button className="btn btn-blue"><Send size={16}/></button></form></>:<div className="members-list">{conversations.map(c=><article key={c.id}><div className="member-avatar"><MessageCircle/></div><div><b>Conversa</b><small>{time(c.updated_at)}</small></div><button className="btn btn-blue btn-small" onClick={()=>{setActiveConversation(c.id);loadMessages(c.id)}}>Abrir</button></article>)}{!conversations.length&&<p className="social-empty">Você ainda não tem conversas. Acesse Membros para iniciar uma.</p>}</div>}</div>}
    {tab==='saved'&&<div className="members-list">{posts.filter(p=>saved.has(p.id)).map(p=><article key={p.id}><div><b>{profiles[p.author_id]?.full_name||'Membro'}</b><small>{p.content||'Publicação com imagem'}</small></div><button className="text-link" onClick={()=>toggleSave(p.id)}>Remover salvo</button></article>)}{!saved.size&&<p className="social-empty">Suas publicações salvas aparecerão aqui.</p>}</div>}
    <div className="social-footnote"><Users size={16}/> Comunidade exclusiva para membros conectados ao Rent & Share.</div>
  </section>
}
