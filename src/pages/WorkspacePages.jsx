import { useCallback, useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { CartesianGrid, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { api } from '../lib/api';

function PageHeading({ eyebrow, title, description, children }) {
  return (
    <div className="workspace-page-heading">
      <div><span className="eyebrow">{eyebrow}</span><h1>{title}</h1><p>{description}</p></div>
      {children}
    </div>
  );
}

function RequestState({ loading, error, onRetry, empty, children }) {
  if (loading) return <div className="data-state" role="status"><span className="loading-spinner" />Loading your space…</div>;
  if (error) return <div className="data-state data-error" role="alert"><strong>We couldn't load this right now.</strong><span>{error}</span><button className="outline-button" onClick={onRetry}>Try again</button></div>;
  if (empty) return <div className="data-state data-empty">{empty}</div>;
  return children;
}

function formatDate(date) {
  if (!date) return 'Date unavailable';
  return new Intl.DateTimeFormat(undefined, { month: 'short', day: 'numeric', year: 'numeric' }).format(new Date(date));
}

function ScoreBadge({ score }) {
  if (typeof score !== 'number') return <span className="score-badge score-neutral">Score pending</span>;
  const sentiment = score < -0.15 ? 'Negative' : score > 0.15 ? 'Positive' : 'Neutral';
  const tone = sentiment.toLowerCase();
  return <span className={`score-badge score-${tone}`}>{sentiment} · {score.toFixed(2)}</span>;
}

function TrendChart({ data }) {
  if (!data.length) return <div className="chart-empty">Your trend will appear here as entries are recorded.</div>;
  return (
    <div className="workspace-chart" role="img" aria-label="Journal sentiment scores over time">
      <ResponsiveContainer width="100%" height={250}>
        <LineChart data={data} margin={{ top: 12, right: 12, left: 0, bottom: 4 }}>
          <CartesianGrid stroke="#e9ece5" strokeDasharray="4 4" vertical={false} />
          <XAxis dataKey="date" tickFormatter={(date) => new Date(date).toLocaleDateString(undefined, { month: 'short', day: 'numeric' })} tick={{ fill: '#7b8378', fontSize: 10 }} axisLine={false} tickLine={false} />
          <YAxis domain={[-1, 1]} ticks={[-1, -0.5, 0, 0.5, 1]} tick={{ fill: '#7b8378', fontSize: 10 }} axisLine={false} tickLine={false} />
          <Tooltip labelFormatter={(date) => formatDate(date)} formatter={(value) => [Number(value).toFixed(2), 'Score']} />
          <Line type="monotone" dataKey="score" stroke="#718568" strokeWidth={2.5} dot={{ r: 3, fill: '#718568' }} activeDot={{ r: 5 }} />
        </LineChart>
      </ResponsiveContainer>
      <div className="chart-axis-caption">Sentiment score (−1 to +1)</div>
    </div>
  );
}

function sentimentLabel(score) {
  if (typeof score !== 'number') return 'No entries yet';
  if (score < -0.15) return 'Negative';
  if (score > 0.15) return 'Positive';
  return 'Neutral';
}

async function fetchAllJournalEntries() {
  const pageSize = 100;
  const entries = [];
  const seen = new Set();

  for (let page = 1; page <= 50; page += 1) {
    const batch = await api(`/api/journal?page=${page}&pageSize=${pageSize}`);
    const list = Array.isArray(batch) ? batch : [];
    const fresh = list.filter((entry, index) => {
      const id = entry.entryId ?? entry.id ?? `page-${page}-${index}`;
      if (seen.has(id)) return false;
      seen.add(id);
      return true;
    });
    if (!fresh.length) break;
    entries.push(...fresh);
    if (list.length < pageSize) break;
  }

  return entries;
}

function assignmentPractitionerId(assignment) {
  return assignment?.practitionerId ?? assignment?.practitioner_id ?? '';
}

function activeAssignment(assignments) {
  const inactive = new Set(['inactive', 'cancelled', 'canceled', 'ended', 'revoked']);
  const list = Array.isArray(assignments) ? assignments : [];
  return [...list].reverse().find((assignment) => {
    const practitionerId = assignmentPractitionerId(assignment);
    const status = String(assignment.status ?? 'active').toLowerCase();
    return practitionerId && !inactive.has(status);
  }) ?? null;
}

export function ClientDashboardPage() {
  const [entries, setEntries] = useState([]);
  const [practitioners, setPractitioners] = useState([]);
  const [assignment, setAssignment] = useState(null);
  const [selectedId, setSelectedId] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [formError, setFormError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [linkedNotice, setLinkedNotice] = useState('');

  const loadDashboard = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const [journalEntries, practitionerList, assignments] = await Promise.all([
        fetchAllJournalEntries(),
        api('/api/practitioners'),
        api('/api/assignments/mine'),
      ]);
      const current = activeAssignment(assignments);
      setEntries(journalEntries);
      setPractitioners(Array.isArray(practitionerList) ? practitionerList : []);
      setAssignment(current);
      setSelectedId(assignmentPractitionerId(current));
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { loadDashboard(); }, [loadDashboard]);

  const scores = entries.map((entry) => entry.score).filter((score) => typeof score === 'number');
  const average = scores.length ? scores.reduce((total, score) => total + score, 0) / scores.length : null;
  const linkedId = assignmentPractitionerId(assignment);
  const linkedPractitioner = practitioners.find((practitioner) => (practitioner.userId ?? practitioner.id) === linkedId);

  async function establishConnection(event) {
    event.preventDefault();
    if (!selectedId || selectedId === linkedId) return;
    setFormError('');
    setLinkedNotice('');
    setSubmitting(true);
    try {
      const created = await api('/api/assignments', {
        method: 'POST',
        body: JSON.stringify({ practitionerId: selectedId }),
      });
      setAssignment(created?.practitionerId || created?.practitioner_id ? created : { practitionerId: selectedId, status: 'active' });
      setLinkedNotice('Your practitioner is now linked to your account.');
    } catch (requestError) {
      setFormError(requestError.message);
    } finally {
      setSubmitting(false);
    }
  }

  const alreadyLinked = Boolean(linkedId) && selectedId === linkedId;

  return (
    <>
      <PageHeading eyebrow="YOUR SPACE" title="A snapshot of your journey." description="See how your reflections are adding up, and connect with a practitioner when you are ready." />
      <RequestState loading={loading} error={error} onRetry={loadDashboard}>
        <div className="client-dashboard-stats">
          <article className="workspace-card practitioner-stat-card">
            <span className="eyebrow">TOTAL ENTRIES LOGGED</span>
            <strong>{entries.length}</strong>
            <span>{entries.length === 1 ? 'Journal reflection saved' : 'Journal reflections saved'}</span>
          </article>
          <article className="workspace-card practitioner-stat-card">
            <span className="eyebrow">AVG SENTIMENT</span>
            <strong>{average == null ? '—' : average.toFixed(2)}</strong>
            <span>{sentimentLabel(average)}</span>
          </article>
        </div>

        <section className="consultation-card" aria-labelledby="consultation-title">
          <div className="consultation-head">
            <span className="consultation-shield" aria-hidden="true">
              <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                <path d="M12 3 5 6v6c0 4.2 2.8 7.2 7 9 4.2-1.8 7-4.8 7-9V6l-7-3Z" />
                <path d="m9 12 2 2 4-4" />
              </svg>
            </span>
            <h2 id="consultation-title">Professional Consultation</h2>
          </div>

          <div className="consultation-message">
            {linkedId ? (
              <p>You are connected with {linkedPractitioner?.fullName ?? linkedPractitioner?.full_name ?? 'your practitioner'}. They can review the reflections you choose to share.</p>
            ) : (
              <p>You do not have any active clinical practitioners assigned to review your mental health.</p>
            )}
          </div>

          <form onSubmit={establishConnection}>
            <label className="consultation-label" htmlFor="practitioner-select">Link a wellness practitioner</label>
            <select
              id="practitioner-select"
              value={selectedId}
              onChange={(event) => { setSelectedId(event.target.value); setLinkedNotice(''); }}
              disabled={!practitioners.length || submitting}
            >
              <option value="">-- Choose practitioner --</option>
              {practitioners.map((practitioner) => {
                const id = practitioner.userId ?? practitioner.id;
                const name = practitioner.fullName ?? practitioner.full_name ?? 'Practitioner';
                const method = practitioner.healingMethodology ?? practitioner.healing_methodology;
                return (
                  <option key={id} value={id}>
                    {name}{method ? ` — ${method}` : ''}
                  </option>
                );
              })}
            </select>
            {!practitioners.length && <p className="consultation-hint">No practitioners are available to link yet.</p>}
            {formError && <p className="inline-error" role="alert">{formError}</p>}
            {linkedNotice && <p className="consultation-success" role="status">{linkedNotice}</p>}
            <button className="consultation-submit" type="submit" disabled={!selectedId || alreadyLinked || submitting}>
              <span aria-hidden="true">
                <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
                  <circle cx="9" cy="8" r="3" />
                  <path d="M3.5 19a5.5 5.5 0 0 1 11 0" />
                  <path d="M19 8v6M16 11h6" />
                </svg>
              </span>
              {submitting ? 'Linking…' : alreadyLinked ? 'Connection established' : 'Establish Connection'}
            </button>
          </form>
        </section>
      </RequestState>
    </>
  );
}

export function ClientJournalPage() {
  const [content, setContent] = useState('');
  const [result, setResult] = useState(null);
  const [recent, setRecent] = useState([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const loadRecent = useCallback(async () => {
    setLoading(true);
    setLoadError('');
    try {
      const entries = await api('/api/journal');
      setRecent(entries.slice(0, 3));
    } catch (requestError) {
      setLoadError(requestError.message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { loadRecent(); }, [loadRecent]);

  async function submitEntry(event) {
    event.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      const journalResult = await api('/api/journal', { method: 'POST', body: JSON.stringify({ content: content.trim() }) });
      setResult(journalResult);
      setContent('');
      await loadRecent();
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <>
      <PageHeading eyebrow="YOUR JOURNAL" title="How are you feeling today?" description="Take a moment to write whatever is on your mind. This space is yours." />
      <div className="journal-layout">
        <section className="workspace-card journal-compose">
          <div className="card-heading"><span className="card-icon">✎</span><div><h2>Check in with yourself</h2><p>Write freely. There is no right or wrong way.</p></div></div>
          <form onSubmit={submitEntry}>
            <label className="visually-hidden" htmlFor="journal-content">Journal entry</label>
            <textarea id="journal-content" maxLength={5000} value={content} onChange={(event) => setContent(event.target.value)} placeholder="What has been on your mind lately?" required />
            <div className="journal-form-footer"><span>{content.length} / 5000</span><button className="button" type="submit" disabled={!content.trim() || submitting}>{submitting ? 'Saving your entry…' : 'Analyze and save'} <span aria-hidden="true">→</span></button></div>
          </form>
          {error && <p className="inline-error" role="alert">{error}</p>}
          {result && (
            <div className="journal-result" role="status">
              <div className="result-head"><div><span className="eyebrow">YOUR REFLECTION</span><h3>Thank you for checking in.</h3></div><ScoreBadge score={result.score} /></div>
              {result.recommendation && <div className="recommendation"><span aria-hidden="true">✳</span><div><strong>{result.recommendation.name ?? result.recommendation.title ?? 'A practice for you'}</strong><p>{result.recommendation.description}</p></div></div>}
              {result.showCrisisNotice && <p className="crisis-notice">You don't have to navigate difficult moments alone. Consider reaching out to a trusted person, qualified professional, or local helpline.</p>}
            </div>
          )}
        </section>
        <aside className="workspace-card journal-side-note"><span className="side-note-flower">✳</span><span className="eyebrow">A GENTLE REMINDER</span><h2>Small steps<br /><em>still count.</em></h2><p>You get to move at your own pace. Showing up for yourself is enough for today.</p><div className="side-note-rule" /><span className="side-note-foot">Your journal is just for you.</span></aside>
      </div>
      <section className="recent-section">
        <div className="subsection-heading"><div><span className="eyebrow">A LOOK BACK</span><h2>Your recent reflections</h2></div><Link to="/app/history" className="subtle-link">See all <span>→</span></Link></div>
        <RequestState loading={loading} error={loadError} onRetry={loadRecent} empty={recent.length === 0 ? 'No reflections yet. When you are ready, your first journal entry will be here.' : null}>
          <div className="recent-list">{recent.map((entry) => <article className="journal-row" key={entry.id}><div className="journal-row-date">{formatDate(entry.createdAt ?? entry.created_at)}</div><p>{entry.content}</p><ScoreBadge score={entry.score} /></article>)}</div>
        </RequestState>
      </section>
    </>
  );
}

export function ClientHistoryPage() {
  const [entries, setEntries] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadEntries = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const result = await api('/api/journal');
      setEntries(result);
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { loadEntries(); }, [loadEntries]);
  const chartData = [...entries].reverse().map((entry) => ({ date: entry.createdAt ?? entry.created_at, score: entry.score })).filter((entry) => entry.date && typeof entry.score === 'number');

  return (
    <>
      <PageHeading eyebrow="YOUR JOURNEY" title="Your reflections, over time." description="A gentle look back at the thoughts and feelings you have chosen to record." />
      <RequestState loading={loading} error={error} onRetry={loadEntries} empty={entries.length === 0 ? 'Your history will appear here after you save your first journal entry.' : null}>
        <section className="workspace-card history-chart-card"><div className="subsection-heading"><div><span className="eyebrow">YOUR EMOTIONAL LANDSCAPE</span><h2>Sentiment over time</h2></div></div><TrendChart data={chartData} /></section>
        <section className="history-list-section"><div className="subsection-heading"><div><span className="eyebrow">YOUR JOURNAL</span><h2>Past entries</h2></div><span className="entry-count">{entries.length} {entries.length === 1 ? 'reflection' : 'reflections'}</span></div>
          <div className="history-list">{entries.map((entry) => <article className="history-entry workspace-card" key={entry.id}><div className="history-entry-top"><span className="history-date">{formatDate(entry.createdAt ?? entry.created_at)}</span><ScoreBadge score={entry.score} /></div><p className="history-content">{entry.content}</p>{entry.recommendation && <div className="history-recommendation"><span>Suggested practice</span><strong>{entry.recommendation.name ?? entry.recommendation.title}</strong></div>}</article>)}</div>
        </section>
      </RequestState>
    </>
  );
}

export function PractitionerOverviewPage() {
  const [clients, setClients] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadClients = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      setClients(await api('/api/practitioner/clients'));
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { loadClients(); }, [loadClients]);

  return (
    <>
      <PageHeading eyebrow="PRACTITIONER SPACE" title="A thoughtful overview." description="A little context to help you make more room for each conversation." />
      <RequestState loading={loading} error={error} onRetry={loadClients} empty={null}>
        <div className="practitioner-stats">
          <article className="workspace-card practitioner-stat-card"><span className="eyebrow">YOUR CLIENTS</span><strong>{clients.length}</strong><span>Assigned to your care</span></article>
          <article className="workspace-card practitioner-stat-card"><span className="eyebrow">RECENT ENTRIES</span><strong>{clients.filter((client) => client.lastEntryAt ?? client.last_entry_at).length}</strong><span>Clients with a recent check-in</span></article>
          <article className="workspace-card practitioner-stat-card"><span className="eyebrow">YOUR APPROACH</span><strong className="stat-word">Client-led</strong><span>Progress shared with permission</span></article>
        </div>
        <section className="recent-section practitioner-client-section">
          <div className="subsection-heading"><div><span className="eyebrow">YOUR PRACTICE</span><h2>Clients</h2></div><Link to="/app/clients" className="subtle-link">View all <span>→</span></Link></div>
          {clients.length ? <ClientList clients={clients.slice(0, 5)} /> : <div className="data-state data-empty">Clients assigned to you will appear here.</div>}
        </section>
      </RequestState>
    </>
  );
}

function ClientList({ clients }) {
  return <div className="client-list">{clients.map((client) => <Link className="client-row" to={`/app/clients/${client.id}`} key={client.id}><span className="client-avatar">{(client.fullName ?? client.full_name ?? client.name ?? 'C').slice(0, 1).toUpperCase()}</span><span className="client-row-info"><strong>{client.fullName ?? client.full_name ?? client.name ?? 'Client'}</strong><small>Last check-in: {formatDate(client.lastEntryAt ?? client.last_entry_at)}</small></span><ScoreBadge score={client.latestScore ?? client.latest_score} /><span className="client-row-arrow">→</span></Link>)}</div>;
}

export function PractitionerClientsPage() {
  const [clients, setClients] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [search, setSearch] = useState('');
  const loadClients = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      setClients(await api('/api/practitioner/clients'));
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setLoading(false);
    }
  }, []);
  useEffect(() => { loadClients(); }, [loadClients]);
  const filteredClients = clients.filter((client) => (client.fullName ?? client.full_name ?? client.name ?? '').toLowerCase().includes(search.toLowerCase()));

  return (
    <>
      <PageHeading eyebrow="YOUR PRACTICE" title="The people you support." description="Clients who have chosen to share their journey with you." />
      <div className="client-search"><label htmlFor="client-search">Find a client</label><input id="client-search" type="search" placeholder="Search by name…" value={search} onChange={(event) => setSearch(event.target.value)} /></div>
      <RequestState loading={loading} error={error} onRetry={loadClients} empty={!clients.length ? 'Clients assigned to you will appear here.' : null}>
        {filteredClients.length ? <ClientList clients={filteredClients} /> : <div className="data-state data-empty">No clients match “{search}”.</div>}
      </RequestState>
    </>
  );
}

export function PractitionerClientDetailPage() {
  const { id } = useParams();
  const [trend, setTrend] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const loadTrend = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      setTrend(await api(`/api/practitioner/clients/${encodeURIComponent(id)}/trends`));
    } catch (requestError) {
      setError(requestError.status === 403 || requestError.status === 404 ? "You don't have access to this client." : requestError.message);
    } finally {
      setLoading(false);
    }
  }, [id]);
  useEffect(() => { loadTrend(); }, [loadTrend]);

  return (
    <>
      <Link className="back-link" to="/app/clients">← All clients</Link>
      <PageHeading eyebrow="CLIENT OVERVIEW" title="A space for progress." description="A view of the trends this client has chosen to share with you." />
      <section className="workspace-card history-chart-card">
        <div className="subsection-heading"><div><span className="eyebrow">SHARED PROGRESS</span><h2>Emotional trends</h2></div></div>
        <RequestState loading={loading} error={error} onRetry={loadTrend} empty={trend.length === 0 ? 'Trend information will appear when this client has shared journal entries.' : null}>
          <TrendChart data={trend.map((point) => ({ date: point.date, score: point.averageScore ?? point.average_score ?? point.score }))} />
        </RequestState>
      </section>
      <p className="detail-privacy-note">This information is shared by the client to support your work together. Treat it with care and respect their privacy.</p>
    </>
  );
}
