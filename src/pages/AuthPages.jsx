import { useState } from 'react';
import { Link, useLocation, useNavigate, useSearchParams } from 'react-router-dom';
import { supabase } from '../lib/supabase';
import { useAuth } from '../auth/AuthProvider';

function AuthFrame({ children, heading, description }) {
  return (
    <main className="auth-page">
      <section className="auth-card">
        <Link className="auth-brand" to="/" aria-label="MindMetrics home"><span className="brand-mark"><span /><span /><span /></span><span>mindmetrics</span></Link>
        <span className="eyebrow">A GENTLER WAY TO CHECK IN</span>
        <h1>{heading}</h1>
        <p className="auth-description">{description}</p>
        {children}
      </section>
      <aside className="auth-aside">
        <span className="auth-aside-mark">✳</span>
        <p>“You don't have to have it all figured out to begin.”</p>
        <span>A little space for how you feel.</span>
      </aside>
    </main>
  );
}

function SetupNotice() {
  const { configured } = useAuth();
  return configured ? null : (
    <div className="form-notice" role="alert">
      Sign-in is not configured yet. Copy <code>.env.example</code> to <code>.env</code> and add your Supabase project URL and anon key.
    </div>
  );
}

export function LoginPage() {
  const { configured } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [searchParams] = useSearchParams();
  const practitionerSignIn = searchParams.get('role') === 'practitioner';
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  async function handleSubmit(event) {
    event.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      const { error: loginError } = await supabase.auth.signInWithPassword({ email, password });
      if (loginError) {
        setError(loginError.message);
        return;
      }
      navigate(location.state?.from?.pathname ?? '/app', { replace: true });
    } catch (loginError) {
      setError(loginError.message);
    } finally {
      setSubmitting(false);
    }
  }

  

  return (
   
    <AuthFrame heading="Welcome back." description={practitionerSignIn ? 'Sign in with your practitioner account to continue to your practice.' : 'Sign in to return to your personal space.'}>
      <SetupNotice />
      <form className="auth-form" onSubmit={handleSubmit}>
        <label htmlFor="login-email">Email address</label>
        <input id="login-email" type="email" autoComplete="email" required value={email} onChange={(event) => setEmail(event.target.value)} />
        <div className="password-label"><label htmlFor="login-password">Password</label><Link to="/forgot-password">Forgot password?</Link></div>
        <input id="login-password" type="password" autoComplete="current-password" required value={password} onChange={(event) => setPassword(event.target.value)} />
        {error && <p className="form-error" role="alert">{error}</p>}
        <button className="button auth-submit" type="submit" disabled={!configured || submitting}>{submitting ? 'Signing in…' : 'Sign in'}</button>
      </form>
      <p className="auth-switch">New to MindMetrics? <Link to={practitionerSignIn ? '/signup?role=practitioner' : '/signup'}>Create an account</Link></p>
      <p className="auth-footnote"><span>♧</span> Your reflections are personal and private.</p>
    </AuthFrame>
  );
}

export function SignupPage() {
  const { configured } = useAuth();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const practitionerSignUp = searchParams.get('role') === 'practitioner';
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');
  const [submitting, setSubmitting] = useState(false);

  async function handleSubmit(event) {
    event.preventDefault();
    setError('');
    setMessage('');
    if (password.length < 8) {
      setError('Use a password with at least 8 characters.');
      return;
    }
    if (password !== confirmPassword) {
      setError('The passwords do not match.');
      return;
    }
    setSubmitting(true);
    try {
      const { data, error: signupError } = await supabase.auth.signUp({
        email,
        password,
        options: {
          data: {
            full_name: fullName.trim(),
            role: practitionerSignUp ? 'practitioner' : 'client',
          },
        },
      });
      if (signupError) {
        setError(signupError.message);
        return;
      }
      if (data.session) navigate('/app', { replace: true });
      else setMessage('Check your email to confirm your account. Your account will be ready after confirmation.');
    } catch (signupError) {
      setError(signupError.message);
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <AuthFrame heading={practitionerSignUp ? 'Your practice starts here.' : 'A space to begin.'} description={practitionerSignUp ? 'Create your MindMetrics practitioner account.' : 'Create your private MindMetrics client account.'}>
      <SetupNotice />
      {message ? <div className="form-success" role="status">{message}</div> : (
        <form className="auth-form" onSubmit={handleSubmit}>
          <label htmlFor="signup-name">Full name</label>
          <input id="signup-name" autoComplete="name" required value={fullName} onChange={(event) => setFullName(event.target.value)} />
          <label htmlFor="signup-email">Email address</label>
          <input id="signup-email" type="email" autoComplete="email" required value={email} onChange={(event) => setEmail(event.target.value)} />
          <label htmlFor="signup-password">Password</label>
          <input id="signup-password" type="password" autoComplete="new-password" minLength={8} required value={password} onChange={(event) => setPassword(event.target.value)} />
          <label htmlFor="signup-confirm">Confirm password</label>
          <input id="signup-confirm" type="password" autoComplete="new-password" required value={confirmPassword} onChange={(event) => setConfirmPassword(event.target.value)} />
          {error && <p className="form-error" role="alert">{error}</p>}
          <button className="button auth-submit" type="submit" disabled={!configured || submitting}>{submitting ? 'Creating account…' : 'Create account'}</button>
        </form>
      )}
      <p className="auth-switch">Already have an account? <Link to={practitionerSignUp ? '/login?role=practitioner' : '/login'}>Sign in</Link></p>
    </AuthFrame>
  );
}

export function ForgotPasswordPage() {
  const { configured } = useAuth();
  const [email, setEmail] = useState('');
  const [error, setError] = useState('');
  const [sent, setSent] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  async function handleSubmit(event) {
    event.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      const { error: resetError } = await supabase.auth.resetPasswordForEmail(email);
      if (resetError) setError(resetError.message);
      else setSent(true);
    } catch (resetError) {
      setError(resetError.message);
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <AuthFrame heading="A fresh start." description="We’ll send you a link to reset your password.">
      <SetupNotice />
      {sent ? <div className="form-success" role="status">If an account exists for {email}, a password reset link is on its way.</div> : (
        <form className="auth-form" onSubmit={handleSubmit}>
          <label htmlFor="reset-email">Email address</label>
          <input id="reset-email" type="email" autoComplete="email" required value={email} onChange={(event) => setEmail(event.target.value)} />
          {error && <p className="form-error" role="alert">{error}</p>}
          <button className="button auth-submit" type="submit" disabled={!configured || submitting}>{submitting ? 'Sending…' : 'Send reset link'}</button>
        </form>
      )}
      <p className="auth-switch"><Link to="/login">Back to sign in</Link></p>
    </AuthFrame>
  );
}
