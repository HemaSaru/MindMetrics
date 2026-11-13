import { lazy, Suspense, useState } from 'react';
import { BrowserRouter, Link, Navigate, Route, Routes } from 'react-router-dom';
import { AuthProvider, useAuth } from './auth/AuthProvider';
import { ProtectedRoute, PublicOnlyRoute } from './auth/RouteGuards';
import AppShell from './components/AppShell';

const LoginPage = lazy(() => import('./pages/AuthPages').then((pages) => ({ default: pages.LoginPage })));
const SignupPage = lazy(() => import('./pages/AuthPages').then((pages) => ({ default: pages.SignupPage })));
const ForgotPasswordPage = lazy(() => import('./pages/AuthPages').then((pages) => ({ default: pages.ForgotPasswordPage })));
const ClientDashboardPage = lazy(() => import('./pages/WorkspacePages').then((pages) => ({ default: pages.ClientDashboardPage })));
const ClientHistoryPage = lazy(() => import('./pages/WorkspacePages').then((pages) => ({ default: pages.ClientHistoryPage })));
const ClientJournalPage = lazy(() => import('./pages/WorkspacePages').then((pages) => ({ default: pages.ClientJournalPage })));
const PractitionerClientDetailPage = lazy(() => import('./pages/WorkspacePages').then((pages) => ({ default: pages.PractitionerClientDetailPage })));
const PractitionerClientsPage = lazy(() => import('./pages/WorkspacePages').then((pages) => ({ default: pages.PractitionerClientsPage })));
const PractitionerOverviewPage = lazy(() => import('./pages/WorkspacePages').then((pages) => ({ default: pages.PractitionerOverviewPage })));

const Icon = ({ name, size = 22, ...props }) => {
  const common = {
    width: size,
    height: size,
    viewBox: '0 0 24 24',
    fill: 'none',
    stroke: 'currentColor',
    strokeWidth: 1.7,
    strokeLinecap: 'round',
    strokeLinejoin: 'round',
    'aria-hidden': true,
    ...props,
  };

  const paths = {
    arrow: <><path d="M5 12h14" /><path d="m13 6 6 6-6 6" /></>,
    lock: <><rect x="4" y="10" width="16" height="11" rx="2" /><path d="M8 10V7a4 4 0 1 1 8 0v3" /></>,
    heart: <path d="M20.8 8.6c0 4.2-8.8 10-8.8 10s-8.8-5.8-8.8-10A4.6 4.6 0 0 1 12 6.1a4.6 4.6 0 0 1 8.8 2.5Z" />,
    leaf: <><path d="M20 4c-8.5 0-14 3.7-14 9.2A5.8 5.8 0 0 0 12 19c5.3 0 8-6.2 8-15Z" /><path d="M4 21c2.4-5.5 6-8.6 11-11" /></>,
    chart: <><path d="M4 19V5" /><path d="M4 19h17" /><path d="m7 15 4-4 3 2 5-6" /><circle cx="19" cy="7" r="1" /></>,
    sparkle: <><path d="m12 3 1.8 5.2L19 10l-5.2 1.8L12 17l-1.8-5.2L5 10l5.2-1.8L12 3Z" /><path d="m19 14 .9 2.1L22 17l-2.1.9L19 20l-.9-2.1L16 17l2.1-.9L19 14Z" /></>,
    people: <><path d="M16 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2" /><circle cx="10" cy="7" r="4" /><path d="M20 21v-2a4 4 0 0 0-3-3.9M16 3.1a4 4 0 0 1 0 7.8" /></>,
    menu: <><path d="M4 7h16" /><path d="M4 12h16" /><path d="M4 17h16" /></>,
    close: <><path d="m18 6-12 12" /><path d="m6 6 12 12" /></>,
    check: <path d="m5 12 4 4L19 6" />,
    pen: <><path d="m15 5 4 4" /><path d="M4 20 5 16 16.5 4.5a2.1 2.1 0 0 1 3 3L8 19l-4 1Z" /></>,
  };

  return <svg {...common}>{paths[name]}</svg>;
};

const features = [
  {
    icon: 'heart',
    title: 'Understand your patterns',
    text: 'See the emotional shape of your days, without reducing your experience to a label.',
    tone: 'peach',
  },
  {
    icon: 'sparkle',
    title: 'Find a practice that fits',
    text: 'Get thoughtful, practical wellness suggestions based on how you are feeling.',
    tone: 'lavender',
  },
  {
    icon: 'chart',
    title: 'Notice your progress',
    text: 'Gentle visualizations help you reflect on changes over time, one day at a time.',
    tone: 'mint',
  },
  {
    icon: 'people',
    title: 'Feel supported',
    text: 'Choose to share your journey with a practitioner you trust.',
    tone: 'blue',
  },
];

function Brand({ light = false }) {
  return (
    <a className={`brand${light ? ' brand-light' : ''}`} href="/" aria-label="MindMetrics home">
      <span className="brand-mark"><span /><span /><span /></span>
      <span>mindmetrics</span>
    </a>
  );
}

function DashboardPreview() {
  return (
    <div className="preview-wrap" aria-label="Preview of the MindMetrics client dashboard">
      <div className="preview-glow" />
      <div className="preview-card">
        <div className="preview-topbar">
          <div className="preview-brand"><span className="mini-mark">m</span><span>mindmetrics</span></div>
          <div className="preview-avatar">J</div>
        </div>
        <div className="preview-content">
          <div className="preview-greeting">
            <div><span className="eyebrow">MONDAY, OCTOBER 12</span><h3>A little space for you.</h3></div>
            <span className="greeting-sun">☼</span>
          </div>
          <div className="preview-stat-row">
            <div className="preview-stat">
              <span className="stat-label">YOUR WEEKLY MOOD</span>
              <strong>Finding balance</strong>
              <span className="stat-change"><span>↗</span> A little brighter this week</span>
            </div>
            <div className="mood-orbit"><span>☺</span></div>
          </div>
          <div className="chart-heading"><span>Your emotional landscape</span><span>Last 7 days⌄</span></div>
          <div className="chart-area">
            <div className="chart-grid"><i /><i /><i /><i /></div>
            <svg className="chart-line" viewBox="0 0 440 118" preserveAspectRatio="none" role="img" aria-label="A gentle upward mood trend over seven days">
              <defs><linearGradient id="areaFill" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stopColor="#7c8f70" stopOpacity=".2" /><stop offset="1" stopColor="#7c8f70" stopOpacity="0" /></linearGradient></defs>
              <path d="M0 87 C28 84 32 68 64 74 S103 96 130 69 S165 51 194 61 S226 87 260 56 S299 45 325 53 S361 71 390 37 S420 36 440 19 V118 H0Z" fill="url(#areaFill)" />
              <path d="M0 87 C28 84 32 68 64 74 S103 96 130 69 S165 51 194 61 S226 87 260 56 S299 45 325 53 S361 71 390 37 S420 36 440 19" fill="none" stroke="#72876a" strokeWidth="3" vectorEffect="non-scaling-stroke" />
              <circle cx="440" cy="19" r="5" fill="#72876a" />
            </svg>
            <div className="chart-days"><span>MON</span><span>TUE</span><span>WED</span><span>THU</span><span>FRI</span><span>SAT</span><span>SUN</span></div>
          </div>
          <div className="preview-prompt"><span className="prompt-icon"><Icon name="pen" size={17} /></span><span><strong>Check in with yourself</strong><small>Take a moment to write what's on your mind.</small></span><span className="prompt-arrow">↗</span></div>
        </div>
      </div>
      <div className="floating-note"><span className="floating-icon"><Icon name="leaf" size={18} /></span><span><strong>A moment of calm</strong><small>Try a 2-minute breathing pause</small></span></div>
      <div className="floating-dots"><i /><i /><i /></div>
    </div>
  );
}

function LandingPage() {
  const [menuOpen, setMenuOpen] = useState(false);

  const closeMenu = () => setMenuOpen(false);

  return (
    <>
      <header className="site-header">
        <nav className="nav container" aria-label="Main navigation">
          <Brand />
          <button
            className="menu-toggle"
            type="button"
            aria-label={menuOpen ? 'Close navigation menu' : 'Open navigation menu'}
            aria-expanded={menuOpen}
            onClick={() => setMenuOpen(!menuOpen)}
          >
            <Icon name={menuOpen ? 'close' : 'menu'} />
          </button>
          <div className={`nav-content${menuOpen ? ' nav-open' : ''}`}>
            <div className="nav-links">
              <a href="#how-it-works" onClick={closeMenu}>How it works</a>
              <a href="#features" onClick={closeMenu}>Why MindMetrics</a>
              <a href="#practitioners" onClick={closeMenu}>For practitioners</a>
            </div>
            <div className="nav-actions">
              <a className="login-link" href="/login" onClick={closeMenu}>Log in</a>
              <a className="button button-small" href="/signup" onClick={closeMenu}>Get started <Icon name="arrow" size={16} /></a>
            </div>
          </div>
        </nav>
      </header>

      <main>
        <section className="hero">
          <div className="container hero-grid">
            <div className="hero-copy">
              <div className="hero-kicker"><span className="kicker-dot" /> A gentler way to check in</div>
              <h1>Make space for<br />how you <span className="serif-accent">feel.</span></h1>
              <p className="hero-description">A private place to reflect, understand your emotional patterns, and find small practices that help you feel more like you.</p>
              <div className="hero-actions">
                <a className="button" href="/signup">Begin your journey <Icon name="arrow" size={18} /></a>
                <a className="text-link" href="#how-it-works">See how it works <span>↓</span></a>
              </div>
              <div className="hero-reassurance"><span className="reassurance-icon"><Icon name="lock" size={15} /></span><span>Your reflections are personal and private.</span></div>
            </div>
            <DashboardPreview />
          </div>
          <div className="hero-bottom container">
            <span>WELLNESS, AT YOUR OWN PACE</span>
            <span className="hero-bottom-line" />
            <span>NO PRESSURE. JUST A PLACE TO BEGIN.</span>
          </div>
        </section>

        <section className="how-section section-pad" id="how-it-works">
          <div className="container">
            <div className="section-intro centered">
              <span className="eyebrow">A SMALL MOMENT, FOR YOU</span>
              <h2>Wellbeing starts with <span className="serif-accent">noticing.</span></h2>
              <p>No big changes required. Just a few minutes to check in with where you are today.</p>
            </div>
            <div className="steps-grid">
              <article className="step-card">
                <span className="step-number">01</span>
                <span className="step-icon step-icon-peach"><Icon name="pen" size={23} /></span>
                <h3>Put it into words</h3>
                <p>Write freely about your day. This is your space, and there is no right way to do it.</p>
              </article>
              <div className="step-connector" aria-hidden="true">··········›</div>
              <article className="step-card">
                <span className="step-number">02</span>
                <span className="step-icon step-icon-lavender"><Icon name="sparkle" size={23} /></span>
                <h3>See what comes up</h3>
                <p>Get a gentle reflection on the emotional tone of your entry and your patterns over time.</p>
              </article>
              <div className="step-connector" aria-hidden="true">··········›</div>
              <article className="step-card">
                <span className="step-number">03</span>
                <span className="step-icon step-icon-mint"><Icon name="leaf" size={23} /></span>
                <h3>Choose a next step</h3>
                <p>Explore a simple wellness practice, or share your progress with a practitioner you trust.</p>
              </article>
            </div>
          </div>
        </section>

        <section className="features-section section-pad" id="features">
          <div className="container">
            <div className="features-layout">
              <div className="section-intro features-intro">
                <span className="eyebrow">A TOOL THAT MEETS YOU WHERE YOU ARE</span>
                <h2>Less judgment.<br />More <span className="serif-accent">understanding.</span></h2>
                <p>Your feelings are not a problem to solve. MindMetrics helps you make sense of them with care, curiosity, and support that stays in your hands.</p>
                <a className="text-link" href="/signup">Explore your space <Icon name="arrow" size={17} /></a>
              </div>
              <div className="feature-grid">
                {features.map((feature) => (
                  <article className="feature-card" key={feature.title}>
                    <span className={`feature-icon ${feature.tone}`}><Icon name={feature.icon} size={21} /></span>
                    <h3>{feature.title}</h3>
                    <p>{feature.text}</p>
                  </article>
                ))}
              </div>
            </div>
          </div>
        </section>

        <section className="practitioner-section section-pad" id="practitioners">
          <div className="container practitioner-card">
            <div className="practitioner-art" aria-hidden="true">
              <div className="art-circle art-circle-one" />
              <div className="art-circle art-circle-two" />
              <div className="art-leaf"><Icon name="leaf" size={78} /></div>
              <div className="art-stem" />
              <div className="art-caption">A little more<br />room to grow.</div>
            </div>
            <div className="practitioner-copy">
              <span className="eyebrow">FOR PRACTITIONERS</span>
              <h2>Support the whole<br /><span className="serif-accent">person.</span></h2>
              <p>Make space for more thoughtful conversations. With a client's permission, see their reflections and emotional trends between sessions, all in one considered space.</p>
              <ul>
                <li><span><Icon name="check" size={15} /></span>Client-led sharing and assignment</li>
                <li><span><Icon name="check" size={15} /></span>Trends that bring context to each session</li>
                <li><span><Icon name="check" size={15} /></span>A private place for notes and feedback</li>
              </ul>
              <a className="button button-light" href="/login?role=practitioner">Practitioner sign in <Icon name="arrow" size={17} /></a>
            </div>
          </div>
        </section>

        <section className="trust-section">
          <div className="container trust-inner">
            <div className="trust-mark"><Icon name="lock" size={22} /></div>
            <div><span className="eyebrow">YOUR STORY IS YOURS</span><h2>Private by design.<br /><span className="serif-accent">Shared by choice.</span></h2></div>
            <p>Your journal belongs to you. Only a practitioner you choose to connect with can see the reflections you share. You stay in control of your wellbeing journey.</p>
            <a href="#privacy-note" className="trust-link">A note on your wellbeing <Icon name="arrow" size={16} /></a>
          </div>
        </section>

        <section className="closing-section" id="privacy-note">
          <div className="container closing-inner">
            <span className="closing-flower" aria-hidden="true">✳</span>
            <span className="eyebrow">YOU CAN START SMALL</span>
            <h2>Take a breath.<br /><span className="serif-accent">Start where you are.</span></h2>
            <p>There is no perfect time to begin. Just this moment, and whatever you bring to it.</p>
            <a className="button" href="/signup">Make space for yourself <Icon name="arrow" size={18} /></a>
            <p className="disclaimer">MindMetrics is a wellness tool, not a medical service or a replacement for professional care.<br />If you need support, please reach out to a qualified professional or local helpline.</p>
          </div>
        </section>
      </main>

      <footer className="site-footer">
        <div className="container footer-main">
          <div className="footer-brand-block"><Brand light /><p>A little more understanding,<br />one check-in at a time.</p></div>
          <div className="footer-links">
            <div><span>EXPLORE</span><a href="#how-it-works">How it works</a><a href="#features">Why MindMetrics</a></div>
            <div><span>GET STARTED</span><a href="/login">Log in</a><a href="/signup">Create an account</a></div>
            <div><span>FOR PRACTITIONERS</span><a href="#practitioners">How it works</a><a href="/login?role=practitioner">Practitioner sign in</a></div>
          </div>
        </div>
        <div className="container footer-bottom"><span>© 2026 MindMetrics. Made with care.</span><span>Wellbeing is personal. Your journey is, too.</span></div>
      </footer>
    </>
  );
}

function NotFoundPage() {
  return <main className="not-found"><span className="eyebrow">A LITTLE OFF COURSE</span><h1>This page isn't here.</h1><p>Let's get you back to a familiar place.</p><Link className="button" to="/">Back to MindMetrics <Icon name="arrow" size={17} /></Link></main>;
}

function RoleRedirect() {
  const { role } = useAuth();
  return <Navigate to={role === 'practitioner' ? '/app/overview' : '/app/home'} replace />;
}

export default function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <Suspense fallback={<div className="auth-loading" role="status"><span className="loading-spinner" />Opening your space…</div>}>
          <Routes>
            <Route path="/" element={<LandingPage />} />
            <Route element={<PublicOnlyRoute />}>
              <Route path="/login" element={<LoginPage />} />
              <Route path="/signup" element={<SignupPage />} />
              <Route path="/forgot-password" element={<ForgotPasswordPage />} />
            </Route>
            <Route element={<ProtectedRoute />}>
              <Route path="/app" element={<AppShell />}>
                <Route index element={<RoleRedirect />} />
                <Route element={<ProtectedRoute roles={['client']} />}>
                  <Route path="home" element={<ClientDashboardPage />} />
                  <Route path="journal" element={<ClientJournalPage />} />
                  <Route path="history" element={<ClientHistoryPage />} />
                </Route>
                <Route element={<ProtectedRoute roles={['practitioner']} />}>
                  <Route path="overview" element={<PractitionerOverviewPage />} />
                  <Route path="clients" element={<PractitionerClientsPage />} />
                  <Route path="clients/:id" element={<PractitionerClientDetailPage />} />
                </Route>
              </Route>
            </Route>
            <Route path="*" element={<NotFoundPage />} />
          </Routes>
        </Suspense>
      </AuthProvider>
    </BrowserRouter>
  );
}
