import React, { useEffect } from 'react'
import { Routes, Route, Navigate } from 'react-router-dom'
import { AuthProvider }  from './context/AuthContext'
import { MediaProvider } from './context/MediaContext'
import { initOfflineSync } from './offline'
import Navbar    from './components/Navbar'
import BottomNav from './components/BottomNav'
import InstallPrompt from './components/InstallPrompt'
import WhatsAppButton from './components/WhatsAppButton'
import { Toaster } from 'sonner'
import Home      from './pages/Home'
import Explore   from './pages/Explore'
import Login     from './pages/Login'
import Register  from './pages/Register'
import Profile   from './pages/Profile'
import Upload    from './pages/Upload'
import Search    from './pages/Search'
import Subscribe from './pages/Subscribe'
import Admin     from './pages/Admin'
import ChangePassword from './pages/ChangePassword'
import Watch     from './pages/Watch'
import Track     from './pages/Track'
import Collabs   from './pages/Collabs'
import Downloads from './pages/Downloads'
import Playlists      from './pages/Playlists'
import PlaylistDetail from './pages/PlaylistDetail'
import ClaimAccount   from './pages/ClaimAccount'
import Royalties      from './pages/Royalties'

export default function App() {
  // Push any offline plays to the server on startup and when back online.
  useEffect(() => { initOfflineSync() }, [])

  return (
    <AuthProvider>
      <MediaProvider>
        <div style={{ display:'flex', flexDirection:'column', height:'100vh', background:'var(--bg)' }}>
          <div className="flag-bar" />
          <Navbar />
          <div style={{ flex:1, overflowY:'auto', overflowX:'hidden', paddingBottom:'calc(var(--player-h) + var(--bottomnav-h))' }}>
            <Routes>
              <Route path="/"          element={<Home />} />
              <Route path="/explore"   element={<Explore />} />
              <Route path="/login"     element={<Login />} />
              <Route path="/register"  element={<Register />} />
              <Route path="/search"    element={<Search />} />
              <Route path="/upload"    element={<Upload />} />
              <Route path="/subscribe" element={<Subscribe />} />
              <Route path="/password"  element={<ChangePassword />} />
              <Route path="/admin"     element={<Admin />} />
              <Route path="/user/:id"  element={<Profile />} />
              <Route path="/watch/:id" element={<Watch />} />
              <Route path="/track/:id" element={<Track />} />
              <Route path="/colaboraciones" element={<Collabs />} />
              <Route path="/downloads" element={<Downloads />} />
              <Route path="/playlists"     element={<Playlists />} />
              <Route path="/playlist/:id"  element={<PlaylistDetail />} />
              <Route path="/reclamar"      element={<ClaimAccount />} />
              <Route path="/regalias"      element={<Royalties />} />
              <Route path="*"          element={<Navigate to="/" />} />
            </Routes>
            <a href="https://alfanube.mercadosemu.com/?ref=egmusic" target="_blank" rel="noopener"
              className="alfa-firma"
              style={{ display:'flex', width:'fit-content', alignItems:'center', gap:8, margin:'40px auto 24px',
                       fontSize:12, lineHeight:1, color:'inherit', opacity:.55, textDecoration:'none' }}>
              Desarrollado por
              <img src="/alfanube.svg" alt="Alfa Nube" width={94} height={16} style={{ display:'block', height:16, width:'auto' }} />
            </a>
          </div>
        </div>
        <BottomNav />
        <InstallPrompt />
        <WhatsAppButton />
        {/* Toasts sit just above the mini player and the phone tab bar. */}
        <Toaster theme="dark" position="bottom-center"
          offset={{ bottom: 'calc(var(--player-h) + var(--bottomnav-h) + 12px)' }}
          mobileOffset={{ bottom: 'calc(var(--player-h) + var(--bottomnav-h) + 12px)' }}
          toastOptions={{ style: { background:'var(--bg3)', color:'var(--text)', border:'1px solid var(--border)' } }} />
      </MediaProvider>
    </AuthProvider>
  )
}
