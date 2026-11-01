import React, { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { uploadTrack } from '../api'
import { useAuth } from '../context/AuthContext'
import CollaboratorPicker from '../components/CollaboratorPicker'

export default function Upload() {
  const { user, refreshUser } = useAuth()
  const navigate = useNavigate()
  const [form, setForm] = useState({ title:'', artist: user?.display_name || '', album:'', genre:'', description:'' })
  const [mediaFile, setMediaFile] = useState(null)
  const [collabs, setCollabs] = useState([])
  const [scheduled, setScheduled] = useState(false)
  const [publishAt, setPublishAt] = useState('')
  const isVideo = mediaFile && /\.(mp4|webm|mov)$/i.test(mediaFile.name)
  const [coverFile, setCoverFile] = useState(null)
  const [coverPreview, setCoverPreview] = useState(null)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  if (!user) return <div style={s.center}><p>Inicia sesión primero.</p></div>
  if (!user.can_upload) {
    const waMsg = `Hola EG Music, quiero subir mi música a la plataforma. Mi nombre de artista es: ${user.display_name || user.username}`
    const waHref = `https://wa.me/240555901453?text=${encodeURIComponent(waMsg)}`
    return (
      <div style={s.center}>
        <div style={s.gate}>
          <div style={{fontSize:40,marginBottom:12}}>🎵</div>
          <h2 style={{marginBottom:8}}>Sube tu música con nosotros</h2>
          <p style={{color:'var(--text2)',marginBottom:20,textAlign:'center',maxWidth:360}}>
            Escríbenos por WhatsApp y publicamos tu música en EG Music por ti.
            Te pediremos el archivo, la portada y los datos de la canción.
          </p>
          <a href={waHref} target="_blank" rel="noopener noreferrer" className="eg-press" style={s.waBtn}>
            <svg viewBox="0 0 32 32" width="20" height="20" aria-hidden="true" fill="#fff" style={{flexShrink:0}}>
              <path d="M16.04 3C8.86 3 3.03 8.82 3.03 16c0 2.3.6 4.54 1.74 6.52L3 29l6.65-1.74A12.94 12.94 0 0 0 16.04 29C23.2 29 29 23.18 29 16S23.2 3 16.04 3zm0 23.62c-2 0-3.95-.54-5.65-1.55l-.4-.24-3.95 1.03 1.05-3.85-.26-.4a10.58 10.58 0 0 1-1.63-5.6c0-5.86 4.78-10.63 10.66-10.63 5.86 0 10.62 4.77 10.62 10.63 0 5.85-4.77 10.61-10.44 10.61zm5.83-7.95c-.32-.16-1.9-.94-2.19-1.04-.3-.11-.5-.16-.72.16-.21.32-.83 1.04-1.01 1.25-.19.21-.37.24-.69.08-.32-.16-1.35-.5-2.57-1.59-.95-.85-1.59-1.9-1.78-2.22-.19-.32-.02-.5.14-.66.15-.14.32-.37.48-.56.16-.19.21-.32.32-.53.11-.21.05-.4-.03-.56-.08-.16-.72-1.73-.98-2.37-.26-.62-.52-.54-.72-.55h-.61c-.21 0-.56.08-.85.4-.3.32-1.12 1.09-1.12 2.66s1.15 3.09 1.31 3.3c.16.21 2.26 3.45 5.47 4.84.76.33 1.36.53 1.83.68.77.24 1.47.21 2.02.13.62-.09 1.9-.78 2.17-1.53.27-.75.27-1.39.19-1.53-.08-.13-.29-.21-.61-.37z"/>
            </svg>
            Contáctanos por WhatsApp
          </a>
        </div>
      </div>
    )
  }
  const limitReached = !user.is_admin && user.upload_limit != null && user.upload_count >= user.upload_limit
  if (limitReached) {
    return (
      <div style={s.center}>
        <div style={s.gate}>
          <div style={{fontSize:40,marginBottom:12}}>🏆</div>
          <h2 style={{marginBottom:8}}>Límite mensual alcanzado</h2>
          <p style={{color:'var(--text2)',marginBottom:20,textAlign:'center',maxWidth:340}}>
            Tu plan {user.plan === 'pro' ? 'Pro' : 'Premium'} permite {user.upload_limit} subidas al mes.
            {user.plan === 'pro' ? ' Mejora a Premium para subir más.' : ' El límite se reinicia el mes que viene.'}
          </p>
          {user.plan === 'pro' && (
            <button className="btn-primary" onClick={() => navigate('/subscribe')}>Mejorar a Premium</button>
          )}
        </div>
      </div>
    )
  }

  function handleCover(e) {
    const f = e.target.files[0]
    if (!f) return
    setCoverFile(f)
    const url = URL.createObjectURL(f)
    setCoverPreview(url)
  }

  async function submit(e) {
    e.preventDefault()
    if (!mediaFile) { setError('Selecciona un archivo de audio o video'); return }
    if (!form.title.trim()) { setError('El título es obligatorio'); return }
    // Validate the split before uploading the file — the upload is slow here.
    const bad = collabs.find(c => !(Number(c.percent) >= 1 && Number(c.percent) <= 99))
    if (bad) { setError(`Pon un porcentaje entre 1 y 99 para ${bad.display_name || bad.username}`); return }
    const used = collabs.reduce((n, c) => n + Number(c.percent), 0)
    if (used >= 100) { setError('Los porcentajes de los colaboradores deben sumar menos de 100%'); return }
    if (scheduled && !publishAt) { setError('Elige la fecha y hora de publicación'); return }
    if (scheduled && new Date(publishAt) <= new Date()) { setError('La fecha de publicación debe ser en el futuro'); return }
    setLoading(true); setError('')
    try {
      const fd = new FormData()
      fd.append('title',       form.title.trim())
      fd.append('artist',      form.artist.trim() || user.display_name || user.username)
      fd.append('album',       form.album)
      fd.append('genre',       form.genre)
      fd.append('description', form.description)
      fd.append('collaborators', JSON.stringify(
        collabs.map(c => ({ user_id: c.user_id, percent: Number(c.percent), role: c.role || '' }))
      ))
      fd.append('audio',       mediaFile)
      if (coverFile) fd.append('cover', coverFile)
      if (scheduled && publishAt) fd.append('publish_at', new Date(publishAt).toISOString())
      const track = await uploadTrack(fd)
      await refreshUser()
      navigate(`/user/${user.id}`)
    } catch (err) {
      setError(err.message)
    } finally {
      setLoading(false)
    }
  }

  const f = (k, v) => setForm({ ...form, [k]: v })

  return (
    <div style={{padding:'32px 28px',maxWidth:680,margin:'0 auto'}}>
      <h1 style={{fontSize:22,fontWeight:700,marginBottom:user.upload_limit!=null?4:24}}>Subir canción o video</h1>
      {user.upload_limit != null && (
        <p style={{color:'var(--text3)',fontSize:12,marginBottom:20}}>
          {user.upload_count}/{user.upload_limit} subidas usadas este mes
        </p>
      )}
      {error && <div style={s.error}>{error}</div>}

      <form onSubmit={submit} style={s.form}>
        <div style={s.row}>
          {/* Cover picker */}
          <label style={s.coverLabel}>
            {coverPreview ? (
              <img src={coverPreview} style={s.coverPreview} alt="portada" />
            ) : (
              <div style={s.coverPlaceholder}>
                <svg width="32" height="32" viewBox="0 0 24 24" fill="var(--text3)">
                  <path d="M12 3v10.55c-.59-.34-1.27-.55-2-.55-2.21 0-4 1.79-4 4s1.79 4 4 4 4-1.79 4-4V7h4V3h-6z"/>
                </svg>
                <span style={{fontSize:12,color:'var(--text3)',marginTop:6}}>Portada</span>
              </div>
            )}
            <input type="file" accept="image/*" onChange={handleCover} style={{display:'none'}} />
          </label>

          {/* Fields */}
          <div style={s.fields}>
            <input className="input" placeholder="Título de la canción *" required
              value={form.title} onChange={e => f('title', e.target.value)} />
            <input className="input" placeholder="Artista"
              value={form.artist} onChange={e => f('artist', e.target.value)} />
            <input className="input" placeholder="Álbum (opcional)"
              value={form.album} onChange={e => f('album', e.target.value)} />
            <input className="input" placeholder="Género (ej. Afrobeat, Gospel, Salsa...)"
              value={form.genre} onChange={e => f('genre', e.target.value)} />
          </div>
        </div>

        <textarea className="input" placeholder="Descripción (opcional)" rows={3}
          value={form.description} onChange={e => f('description', e.target.value)}
          style={{resize:'vertical'}} />

        <CollaboratorPicker
          value={collabs}
          onChange={setCollabs}
          ownerName={user.display_name || user.username}
        />

        {/* Programar publicación */}
        <div style={s.schedBox}>
          <label style={s.schedToggle}>
            <input type="checkbox" checked={scheduled}
              onChange={e => setScheduled(e.target.checked)} />
            <span style={{fontWeight:600,fontSize:14}}>⏳ Programar publicación para más tarde</span>
          </label>
          {scheduled && (
            <div style={{marginTop:12}}>
              <input className="input" type="datetime-local" value={publishAt}
                min={new Date(Date.now() + 60000).toISOString().slice(0,16)}
                onChange={e => setPublishAt(e.target.value)} style={{maxWidth:280}} />
              <p style={{fontSize:12,color:'var(--text3)',marginTop:8}}>
                Quedará oculta al público hasta esa fecha. Tú la verás en tu perfil como “Programada”,
                y podrás publicarla antes cuando quieras.
              </p>
            </div>
          )}
        </div>

        {/* Audio or video file */}
        <div style={s.fileBox}>
          <label style={s.fileLabel}>
            <svg width="24" height="24" viewBox="0 0 24 24" fill="var(--accent)">
              <path d="M9 16h6v-6h4l-7-7-7 7h4zm-4 2h14v2H5z"/>
            </svg>
            <div>
              <div style={{fontWeight:600,fontSize:14}}>
                {mediaFile ? mediaFile.name : 'Seleccionar archivo de audio o video'}
              </div>
              <div style={{fontSize:12,color:'var(--text3)'}}>MP3, FLAC, WAV, OGG, M4A · MP4, WEBM, MOV</div>
            </div>
            <input type="file" accept=".mp3,.flac,.wav,.ogg,.m4a,.aac,.mp4,.webm,.mov"
              onChange={e => setMediaFile(e.target.files[0])} style={{display:'none'}} required />
          </label>
        </div>

        <button className="btn-primary" type="submit" disabled={loading} style={{alignSelf:'flex-start',padding:'11px 28px'}}>
          {loading ? 'Subiendo...' : scheduled ? 'Programar publicación' : isVideo ? 'Publicar video' : 'Publicar canción'}
        </button>
      </form>
    </div>
  )
}

const s = {
  center: {display:'flex',alignItems:'center',justifyContent:'center',minHeight:'60vh'},
  gate:   {display:'flex',flexDirection:'column',alignItems:'center',padding:32,background:'var(--bg2)',borderRadius:12,border:'1px solid var(--border)'},
  waBtn:  {display:'inline-flex',alignItems:'center',gap:10,background:'#25D366',color:'#fff',fontWeight:700,padding:'12px 24px',borderRadius:10,fontSize:15,textDecoration:'none'},
  error:  {background:'rgba(var(--danger-rgb),.15)',color:'var(--danger)',padding:'10px 14px',borderRadius:8,marginBottom:16,fontSize:13},
  form:   {display:'flex',flexDirection:'column',gap:14},
  row:    {display:'flex',gap:16,alignItems:'flex-start'},
  fields: {flex:1,display:'flex',flexDirection:'column',gap:12},
  coverLabel: {
    width:140,height:140,flexShrink:0,borderRadius:8,overflow:'hidden',
    cursor:'pointer',display:'block',border:'2px dashed var(--border)',
    transition:'border-color .15s',
  },
  coverPreview:    {width:'100%',height:'100%',objectFit:'cover',display:'block'},
  coverPlaceholder:{width:'100%',height:'100%',display:'flex',flexDirection:'column',alignItems:'center',justifyContent:'center'},
  fileBox: {background:'var(--bg3)',border:'1px solid var(--border)',borderRadius:8,overflow:'hidden'},
  fileLabel:{display:'flex',alignItems:'center',gap:14,padding:'16px 20px',cursor:'pointer'},
  schedBox: {background:'var(--bg2)',border:'1px solid var(--border)',borderRadius:8,padding:'14px 16px'},
  schedToggle: {display:'flex',alignItems:'center',gap:10,cursor:'pointer'},
}
