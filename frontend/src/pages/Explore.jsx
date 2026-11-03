import React, { useEffect, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { getFeed, getArtists, getGenres, getTopTracks } from '../api'
import { useIsMobile } from '../hooks'
import { useMedia } from '../context/MediaContext'
import { Avatar } from '../components/Navbar'
import { PLAN_BADGE } from '../plans'
import TrackCard from '../components/TrackCard'

// Listas destacadas a las que llevan las tarjetas del inicio (?list=…).
// Cada una muestra justo lo que anuncia su tarjeta.
const LISTS = {
  top: {
    title: 'Top 50 del país',
    chip: 'Nacional',
    sub: 'Las 50 canciones más escuchadas de Guinea Ecuatorial.',
    load: () => getTopTracks(50),
  },
  nuevos: {
    title: 'Nuevos lanzamientos',
    chip: 'Nuevo',
    sub: 'Los últimos estrenos, de lo más reciente a lo más antiguo.',
    load: () => getFeed(0, 100, 'recent'),
  },
  tendencias: {
    title: 'Tendencias',
    chip: 'En tendencia',
    sub: 'Lo que más suena ahora mismo entre los estrenos.',
    // Estrenos recientes ordenados por reproducciones: lo nuevo que está pegando.
    load: () => getFeed(0, 100, 'recent').then(ts =>
      [...ts].sort((a, b) => (b.play_count || 0) - (a.play_count || 0))),
  },
}

export default function Explore() {
  const isMobile = useIsMobile()
  const [params] = useSearchParams()
  const [tab, setTab] = useState('tracks')

  const listKey = params.get('list')
  const list = listKey && LISTS[listKey]

  return (
    <div style={{padding: isMobile ? '16px 14px' : '24px 28px'}}>
      {list ? (
        <CuratedList config={list} />
      ) : (
        <>
          <h1 style={{fontSize:22,fontWeight:700,marginBottom:16}}>Explorar</h1>
          <div style={s.tabs}>
            <TabBtn label="Canciones" val="tracks"  current={tab} set={setTab} />
            <TabBtn label="Artistas"  val="artists" current={tab} set={setTab} />
            <TabBtn label="Géneros"   val="genres"  current={tab} set={setTab} />
          </div>

          {tab === 'tracks'  && <TracksTab />}
          {tab === 'artists' && <ArtistsTab />}
          {tab === 'genres'  && <GenresTab />}
        </>
      )}
    </div>
  )
}

// Una lista destacada con título, un botón de "Reproducir todo" y la rejilla de canciones.
function CuratedList({ config }) {
  const { play } = useMedia()
  const [tracks, setTracks] = useState(null)

  useEffect(() => {
    let alive = true
    setTracks(null)
    config.load().then(t => { if (alive) setTracks(t) }).catch(() => { if (alive) setTracks([]) })
    return () => { alive = false }
  }, [config])

  return (
    <div>
      <Link to="/explore" className="eg-press eg-link" style={s.backLink}>‹ Explorar todo</Link>
      <div style={s.curHead}>
        <div style={{minWidth:0}}>
          <div style={s.curChip}><span style={s.curDot} />{config.chip}</div>
          <h1 style={s.curTitle}>{config.title}</h1>
          <p style={s.curSub}>{config.sub}</p>
        </div>
        {tracks && tracks.length > 0 && (
          <button className="eg-press" style={s.playAll} onClick={() => play(tracks[0], tracks)}>
            <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor"><path d="M8 5v14l11-7z"/></svg>
            Reproducir todo
          </button>
        )}
      </div>

      {tracks === null ? <Loading />
        : tracks.length === 0 ? <Empty text="Aún no hay canciones aquí." />
        : <div style={s.grid}>{tracks.map(t => <TrackCard key={t.id} track={t} queue={tracks} />)}</div>}
    </div>
  )
}

function TracksTab() {
  const [tracks, setTracks] = useState(null)
  useEffect(() => { getFeed(0, 100, 'random').then(setTracks).catch(() => setTracks([])) }, [])
  if (tracks === null) return <Loading />
  if (tracks.length === 0) return <Empty text="Aún no hay canciones." />
  return (
    <div style={s.grid}>
      {tracks.map(t => <TrackCard key={t.id} track={t} queue={tracks} />)}
    </div>
  )
}

function ArtistsTab() {
  const [artists, setArtists] = useState(null)
  useEffect(() => { getArtists().then(setArtists).catch(() => setArtists([])) }, [])
  if (artists === null) return <Loading />
  if (artists.length === 0) return <Empty text="Aún no hay artistas." />
  return (
    <div style={s.artistGrid}>
      {artists.map(u => (
        <Link key={u.id} to={`/user/${u.id}`} style={s.artistCard}>
          <div style={s.avatarRing}><Avatar user={u} size={120} /></div>
          <div style={s.artistName}>
            <span style={{overflow:'hidden',textOverflow:'ellipsis',whiteSpace:'nowrap',maxWidth:'100%'}}>{u.display_name || u.username}</span>
            {PLAN_BADGE[u.plan] && <span className={PLAN_BADGE[u.plan].cls}>{PLAN_BADGE[u.plan].text}</span>}
          </div>
          <div style={s.artistHandle}>@{u.username}</div>
          <div style={s.artistStats}>
            {u.track_count} {u.track_count === 1 ? 'canción' : 'canciones'} · {u.total_plays} ▶
          </div>
          {u.bio && <div style={s.artistBio}>{u.bio}</div>}
          <span style={s.artistViewBtn}>Ver perfil</span>
        </Link>
      ))}
    </div>
  )
}

function GenresTab() {
  const [genres, setGenres]   = useState(null)
  const [active, setActive]   = useState(null)
  const [tracks, setTracks]   = useState(null)

  useEffect(() => { getGenres().then(setGenres).catch(() => setGenres([])) }, [])

  function pick(g) {
    setActive(g)
    setTracks(null)
    getFeed(0, 100, 'recent', g).then(setTracks).catch(() => setTracks([]))
  }

  if (genres === null) return <Loading />
  if (genres.length === 0) return <Empty text="Aún no hay géneros." />

  return (
    <div>
      <div style={s.chips}>
        {genres.map(g => (
          <button key={g.genre} onClick={() => pick(g.genre)} style={{
            ...s.chip,
            background: active === g.genre ? 'var(--accent)' : 'var(--bg3)',
            color:      active === g.genre ? '#fff' : 'var(--text2)',
          }}>
            {g.genre} <span style={{opacity:.7}}>({g.count})</span>
          </button>
        ))}
      </div>

      {active && (
        <section style={{marginTop:8}}>
          <h2 style={s.sectionTitle}>{active}</h2>
          {tracks === null ? <Loading />
            : tracks.length === 0 ? <Empty text="Sin canciones en este género." />
            : <div style={s.grid}>{tracks.map(t => <TrackCard key={t.id} track={t} queue={tracks} />)}</div>}
        </section>
      )}
    </div>
  )
}

function TabBtn({ label, val, current, set }) {
  return (
    <button onClick={() => set(val)} style={{
      padding:'7px 16px', borderRadius:20, fontSize:13, fontWeight:600,
      background: current === val ? 'var(--accent)' : 'var(--bg3)',
      color: current === val ? '#fff' : 'var(--text2)',
      border: '1px solid var(--border)', transition:'all .15s',
    }}>
      {label}
    </button>
  )
}

const Loading = () => <p style={{color:'var(--text3)',marginTop:30,textAlign:'center'}}>Cargando...</p>
const Empty   = ({ text }) => <p style={{color:'var(--text3)',marginTop:30,textAlign:'center'}}>{text}</p>

const s = {
  tabs: {display:'flex', gap:8, marginBottom:22, flexWrap:'wrap'},

  backLink: { display:'inline-block', fontSize:13, fontWeight:700, color:'var(--accent)', marginBottom:12 },
  curHead: { display:'flex', alignItems:'flex-end', justifyContent:'space-between', gap:16, flexWrap:'wrap', marginBottom:22 },
  curChip: {
    display:'inline-flex', alignItems:'center', gap:6, fontSize:10.5, fontWeight:700,
    letterSpacing:'.06em', textTransform:'uppercase', color:'var(--text2)',
    background:'var(--bg3)', border:'1px solid var(--border)', padding:'4px 10px', borderRadius:20,
  },
  curDot: { width:6, height:6, borderRadius:'50%', background:'var(--accent)', boxShadow:'0 0 8px rgba(236,28,43,.9)' },
  curTitle: { fontFamily:'"Archivo Black", var(--font-display)', fontSize:'clamp(24px,5vw,34px)', letterSpacing:'-.02em', margin:'10px 0 0' },
  curSub: { fontSize:14, color:'var(--text2)', marginTop:6, maxWidth:520, lineHeight:1.4 },
  playAll: {
    display:'inline-flex', alignItems:'center', gap:8, background:'var(--accent)', color:'#fff',
    fontWeight:700, fontSize:14, padding:'11px 20px', borderRadius:999, border:'none', cursor:'pointer',
    flexShrink:0, boxShadow:'0 10px 24px -8px rgba(236,28,43,.7)',
  },
  grid: {
    display:'grid',
    gridTemplateColumns:'repeat(auto-fill, minmax(240px, 1fr))',
    gap:'20px 16px',
  },
  userRow: {
    display:'flex',alignItems:'center',gap:12,padding:'10px 14px',
    background:'var(--bg2)',border:'1px solid var(--border)',borderRadius:10,
    color:'var(--text)',
  },
  artistGrid: {
    display:'grid',
    gridTemplateColumns:'repeat(auto-fill, minmax(200px, 1fr))',
    gap:16,
  },
  artistCard: {
    display:'flex', flexDirection:'column', alignItems:'center', textAlign:'center', gap:3,
    padding:'24px 14px 18px', background:'var(--bg2)', border:'1px solid var(--border)',
    borderRadius:16, color:'var(--text)', transition:'border-color .15s',
  },
  avatarRing: {
    padding:4, borderRadius:'50%', background:'var(--bg)',
    border:'3px solid rgba(var(--accent-rgb),.55)', marginBottom:8,
  },
  artistName: {
    display:'flex', alignItems:'center', gap:6, flexWrap:'wrap', justifyContent:'center',
    fontWeight:700, fontSize:15, maxWidth:'100%',
  },
  artistHandle: { fontSize:11, color:'var(--text3)' },
  artistStats: { fontSize:10.5, color:'var(--text3)', marginTop:1 },
  artistBio: {
    fontSize:11, color:'var(--text3)', marginTop:4, lineHeight:1.3,
    display:'-webkit-box', WebkitLineClamp:2, WebkitBoxOrient:'vertical', overflow:'hidden',
  },
  artistViewBtn: {
    marginTop:12, fontSize:12, fontWeight:700, color:'#fff', background:'var(--accent)',
    padding:'7px 20px', borderRadius:20,
  },
  chips: {display:'flex', flexWrap:'wrap', gap:10, marginBottom:24},
  chip: {
    padding:'8px 14px', borderRadius:20, fontSize:13, fontWeight:600,
    border:'1px solid var(--border)', cursor:'pointer', transition:'all .15s',
  },
  sectionTitle: {
    fontSize:17, fontWeight:700, marginBottom:14,
    borderLeft:'3px solid var(--accent)', paddingLeft:10,
  },
}
