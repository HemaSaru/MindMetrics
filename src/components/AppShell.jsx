import { useState } from 'react';
import { NavLink, Outlet, useNavigate } from 'react-router-dom';
import { useAuth } from '../auth/AuthProvider';

const navigation = {
  client: [
    { to: '/app/home', label: 'Home', icon: '⌂' },
    { to: '/app/journal', label: 'My journal', icon: '✎' },
    { to: '/app/history', label: 'My history', icon: '⌁' },
  ],
  practitioner: [
    { to: '/app/overview', label: 'Overview', icon: '⌂' },
    { to: '/app/clients', label: 'My clients', icon: '♧' },
  ],
};

export default function AppShell() {
  const { user, role, signOut } = useAuth();
  const [menuOpen, setMenuOpen] = useState(false);
  const [signOutError, setSignOutError] = useState('');
  const navigate = useNavigate();
  const links = navigation[role] ?? [];
  const displayName = user?.user_metadata?.full_name || user?.email || 'Welcome';

  async function handleSignOut() {
    setSignOutError('');
    try {
      await signOut();
      navigate('/login', { replace: true });
    } catch (error) {
      setSignOutError(error.message);
    }
  }

  return (
    <div className="workspace">
      <aside className={`workspace-sidebar${menuOpen ? ' sidebar-open' : ''}`}>
        <a className="workspace-brand" href="/"><span className="brand-mark"><span /><span /><span /></span><span>mindmetrics</span></a>
        <div className="workspace-side-label">YOUR SPACE</div>
        <nav className="workspace-nav" aria-label="Application navigation">
          {links.map((link) => (
            <NavLink key={link.to} to={link.to} onClick={() => setMenuOpen(false)} className={({ isActive }) => `workspace-nav-link${isActive ? ' active' : ''}`}>
              <span className="workspace-nav-icon" aria-hidden="true">{link.icon}</span>{link.label}
            </NavLink>
          ))}
        </nav>
        <div className="sidebar-bottom">
          <span className="sidebar-privacy"><span aria-hidden="true">♧</span> Your wellbeing, at your pace.</span>
          <a href="/" className="sidebar-home">← Back to MindMetrics</a>
        </div>
      </aside>

      <div className="workspace-main">
        <header className="workspace-header">
          <button className="workspace-menu-toggle" type="button" aria-label="Toggle navigation" aria-expanded={menuOpen} onClick={() => setMenuOpen(!menuOpen)}>☰</button>
          <div className="workspace-header-note">A little space for how you feel.</div>
          <div className="workspace-account">
            <span className="account-avatar">{displayName.slice(0, 1).toUpperCase()}</span>
            <span className="account-info"><strong>{displayName}</strong><small>{role === 'practitioner' ? 'Practitioner' : 'Client'}</small></span>
            <button className="signout-button" type="button" onClick={handleSignOut}>Sign out</button>
          </div>
        </header>
        {signOutError && <div className="shell-error" role="alert">{signOutError}</div>}
        <main className="workspace-content"><Outlet /></main>
        <footer className="workspace-footer">MindMetrics is a wellness tool, not a medical service or a replacement for professional care.</footer>
      </div>
      {menuOpen && <button aria-label="Close navigation" className="sidebar-backdrop" onClick={() => setMenuOpen(false)} />}
    </div>
  );
}
