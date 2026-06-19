import React, { useEffect, useState, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import Cookies from 'js-cookie';
import Navbar from '../components/Navbar';
import Footer from '../components/Footer';
import '../styles/DashboardPage.css';

const REFERRALS_URL =
  'https://v9fes04dwf.execute-api.eu-north-1.amazonaws.com/api/referrals';

const ROWS_PER_PAGE = 10;

function formatDate(dateStr) {
  if (!dateStr) return '';
  return dateStr.replace(/-/g, '/');
}

function formatProfit(profit) {
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
    maximumFractionDigits: 0,
  }).format(profit);
}

function DashboardPage() {
  const navigate = useNavigate();
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [metrics, setMetrics] = useState([]);
  const [serviceSummary, setServiceSummary] = useState(null);
  const [referral, setReferral] = useState(null);
  const [referrals, setReferrals] = useState([]);
  const [search, setSearch] = useState('');
  const [sort, setSort] = useState('desc');
  const [currentPage, setCurrentPage] = useState(1);
  const [copied, setCopied] = useState({ link: false, code: false });

  const token = Cookies.get('jwt_token');

  const fetchReferrals = useCallback(
    async ({ searchVal, sortVal, isInitial }) => {
      if (isInitial) setLoading(true);
      setError('');

      try {
        const params = new URLSearchParams();
        if (searchVal) params.set('search', searchVal);
        if (sortVal) params.set('sort', sortVal);

        const url = params.toString()
          ? `${REFERRALS_URL}?${params.toString()}`
          : REFERRALS_URL;

        const response = await fetch(url, {
          headers: { Authorization: `Bearer ${token}` },
        });

        if (!response.ok) {
          let msg = `Error ${response.status}`;
          try {
            const body = await response.json();
            if (body.message) msg = `${body.message} (${response.status})`;
          } catch (_) {}
          setError(msg);
          setLoading(false);
          return;
        }

        const json = await response.json();
        const data = json.data || json;

        if (isInitial) {
          setMetrics(data.metrics || []);
          setServiceSummary(data.serviceSummary || null);
          setReferral(data.referral || null);
        }
        setReferrals(data.referrals || []);
        setCurrentPage(1);
      } catch (err) {
        setError(err.message || 'Failed to load referrals.');
      } finally {
        setLoading(false);
      }
    },
    [token]
  );

  useEffect(() => {
    fetchReferrals({ searchVal: '', sortVal: 'desc', isInitial: true });
  }, [fetchReferrals]);

  const handleSearchChange = (e) => {
    const val = e.target.value;
    setSearch(val);
    fetchReferrals({ searchVal: val, sortVal: sort, isInitial: false });
  };

  const handleSortChange = (e) => {
    const val = e.target.value;
    setSort(val);
    fetchReferrals({ searchVal: search, sortVal: val, isInitial: false });
  };

  const handleCopy = (type) => {
    const text = type === 'link' ? referral?.link : referral?.code;
    if (text) {
      navigator.clipboard.writeText(text).catch(() => {});
      setCopied((prev) => ({ ...prev, [type]: true }));
      setTimeout(() => setCopied((prev) => ({ ...prev, [type]: false })), 2000);
    }
  };

  // Pagination
  const totalPages = Math.ceil(referrals.length / ROWS_PER_PAGE);
  const startIdx = (currentPage - 1) * ROWS_PER_PAGE;
  const endIdx = Math.min(startIdx + ROWS_PER_PAGE, referrals.length);
  const pageRows = referrals.slice(startIdx, endIdx);

  const from = referrals.length === 0 ? 0 : startIdx + 1;
  const to = endIdx;
  const total = referrals.length;

  const pageNumbers = Array.from({ length: totalPages }, (_, i) => i + 1);

  return (
    <div className="dashboard-wrapper">
      <Navbar />

      <main className="dashboard-main">
        <div className="dashboard-header">
          <h1>Referral Dashboard</h1>
          <p>Track your referrals, earnings, and partner activity in one place.</p>
        </div>

        {loading && <div className="loading-state">Loading…</div>}

        {!loading && error && (
          <div className="error-state" role="alert">
            {error}
          </div>
        )}

        {!loading && !error && (
          <>
            {/* Overview Section */}
            <section
              className="card"
              aria-label="Overview metrics"
            >
              <h2 className="section-title">Overview</h2>
              <div className="metrics-grid">
                {metrics.map((m) => (
                  <div key={m.id} className="metric-card">
                    <div className="metric-icon">
                      <span role="img" aria-hidden="true">📊</span>
                    </div>
                    <div className="metric-value">{m.value}</div>
                    <div className="metric-label">{m.label}</div>
                  </div>
                ))}
              </div>
            </section>

            {/* Service Summary */}
            {serviceSummary && (
              <section className="card" aria-label="Service summary">
                <h2 className="section-title">Service summary</h2>
                <div className="service-summary-grid">
                  <div className="summary-col">
                    <div className="summary-label">SERVICE</div>
                    <div className="summary-value service-name">
                      {serviceSummary.service}
                    </div>
                  </div>
                  <div className="summary-col">
                    <div className="summary-label">YOUR REFERRALS</div>
                    <div className="summary-value">{serviceSummary.yourReferrals}</div>
                  </div>
                  <div className="summary-col">
                    <div className="summary-label">ACTIVE REFERRALS</div>
                    <div className="summary-value">{serviceSummary.activeReferrals}</div>
                  </div>
                  <div className="summary-col">
                    <div className="summary-label">TOTAL REF. EARNINGS</div>
                    <div className="summary-value">{serviceSummary.totalRefEarnings}</div>
                  </div>
                </div>
              </section>
            )}

            {/* Share Referral */}
            {referral && (
              <section className="card" aria-label="Share referral">
                <h2 className="section-title">Refer friends and earn more</h2>
                <div className="referral-share-grid">
                  <div className="referral-field">
                    <label className="referral-field-label">YOUR REFERRAL LINK</label>
                    <div className="referral-input-row">
                      <input
                        type="text"
                        readOnly
                        value={referral.link}
                        className="referral-input"
                        aria-label="Your referral link"
                      />
                      <button
                        className="copy-btn"
                        onClick={() => handleCopy('link')}
                        aria-label="Copy referral link"
                      >
                        {copied.link ? 'Copied!' : 'Copy'}
                      </button>
                    </div>
                  </div>
                  <div className="referral-field">
                    <label className="referral-field-label">YOUR REFERRAL CODE</label>
                    <div className="referral-input-row">
                      <input
                        type="text"
                        readOnly
                        value={referral.code}
                        className="referral-input"
                        aria-label="Your referral code"
                      />
                      <button
                        className="copy-btn"
                        onClick={() => handleCopy('code')}
                        aria-label="Copy referral code"
                      >
                        {copied.code ? 'Copied!' : 'Copy'}
                      </button>
                    </div>
                  </div>
                </div>
              </section>
            )}

            {/* All Referrals Table */}
            <section className="card">
              <h2 className="section-title">All referrals</h2>
              <div className="table-controls">
                <div className="search-wrap">
                  <span className="search-label">Search</span>
                  <input
                    type="text"
                    placeholder="Name or service…"
                    value={search}
                    onChange={handleSearchChange}
                    className="search-input"
                    aria-label="Search referrals"
                  />
                </div>
                <label className="sort-label">
                  Sort by date
                  <select
                    value={sort}
                    onChange={handleSortChange}
                    className="sort-select"
                  >
                    <option value="desc">Newest first</option>
                    <option value="asc">Oldest first</option>
                  </select>
                </label>
              </div>

              <table className="referrals-table">
                <thead>
                  <tr>
                    <th>NAME</th>
                    <th>SERVICE</th>
                    <th>DATE</th>
                    <th>PROFIT</th>
                  </tr>
                </thead>
                <tbody>
                  {pageRows.length === 0 ? (
                    <tr>
                      <td colSpan="4" className="empty-row">
                        No matching entries
                      </td>
                    </tr>
                  ) : (
                    pageRows.map((row) => (
                      <tr
                        key={row.id}
                        className="referral-row"
                        onClick={() => navigate(`/referral/${row.id}`)}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter' || e.key === ' ') {
                            navigate(`/referral/${row.id}`);
                          }
                        }}
                        tabIndex={0}
                        role="button"
                        aria-label={`View referral for ${row.name}`}
                      >
                        <td>{row.name}</td>
                        <td>{row.serviceName}</td>
                        <td>{formatDate(row.date)}</td>
                        <td className="profit-cell">{formatProfit(row.profit)}</td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>

              {/* Pagination */}
              {referrals.length > 0 && (
                <div className="pagination-bar">
                  <span className="pagination-info">
                    Showing {from}–{to} of {total} entries
                  </span>
                  <div className="pagination-controls">
                    <button
                      className="page-btn"
                      onClick={() => setCurrentPage((p) => p - 1)}
                      disabled={currentPage === 1}
                    >
                      Previous
                    </button>
                    {pageNumbers.map((num) => (
                      <button
                        key={num}
                        className={`page-btn page-num${currentPage === num ? ' active' : ''}`}
                        onClick={() => setCurrentPage(num)}
                        aria-current={currentPage === num ? 'page' : undefined}
                      >
                        {num}
                      </button>
                    ))}
                    <button
                      className="page-btn"
                      onClick={() => setCurrentPage((p) => p + 1)}
                      disabled={currentPage === totalPages}
                    >
                      Next
                    </button>
                  </div>
                </div>
              )}
            </section>
          </>
        )}
      </main>

      <Footer />
    </div>
  );
}

export default DashboardPage;
