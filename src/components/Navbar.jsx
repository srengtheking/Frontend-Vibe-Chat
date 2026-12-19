import {Link,NavLink} from 'react-router-dom'
import {Bell,MessageCircle,LogOut} from 'lucide-react'
import useAuthStore from '../store/useAuthStore'
import ThemeToggle from './ThemeToggle'
import Avatar from './Avatar'
import SearchBar from './SearchBar'

export default function Navbar({links}){
 const {guest,logout}=useAuthStore()
 return <header className="surface-card rounded-2xl flex items-center gap-1 sm:gap-4 px-2 py-2 mb-3">
 <Link to="/" className="flex items-center gap-2 font-extrabold text-xl text-[var(--accent-text)]"><MessageCircle/><span className="hidden lg:block">VibeChat</span></Link>
 <div className="min-w-0 flex-1 max-w-sm mx-auto"><SearchBar/></div>
 <nav className="hidden md:flex flex-1 justify-center">{links.map(l=><NavLink key={l.to} end={l.exact} aria-label={l.label} title={l.label} to={l.to} className="tool flex-1 aria-[current=page]:border-b-4 aria-[current=page]:border-indigo-600 aria-[current=page]:text-[var(--accent-text)]"><l.icon/></NavLink>)}</nav>
 <Link to="/chat" className="tool" aria-label="Messages"><MessageCircle/></Link>
 <Link to="/notifications" className="tool" aria-label="Notifications"><Bell/></Link>
 <details className="relative" onBlur={e=>{if(!e.currentTarget.contains(e.relatedTarget))e.currentTarget.open=false}}>
 <summary aria-label="Account" className="tool"><Avatar name={guest?.nickname} avatarUrl={guest?.avatar_url} size="sm"/></summary>
 <div className="popup"><Link to="/profile">Profile</Link><div className="flex items-center justify-between">Theme <ThemeToggle/></div><button onClick={logout}><LogOut size={16}/> Logout</button></div></details></header>
}
