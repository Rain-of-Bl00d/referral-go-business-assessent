import React, { useEffect, useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import Cookies from 'js-cookie';
import Navbar from '../components/Navbar';
import '../styles/ReferralDetailPage.css';

const REFERRALS_URL =
  'https://v9fes04dwf.execute-api.eu-north-1.amazonaws.com/api/referrals';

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

function ReferralDetailPage() {
  const { id } = useParams();
  const [loading, setLoading] = useState(true);
  const [referralData, setReferralData] = useState(null);
  const [notFound, setNotFound] = useState(false);

  const token = Cookies.get('jwt_token');

  useEffect(() => {
    const fetchDetail = async () => {
      setLoading(true);
      try {
        const response = await fetch(`${REFERRALS_URL}?id=${id}`, {
          headers: { Authorization: `Bearer ${token}` },
        });

        if (!response.ok) {
          setNotFound(true);
          setLoading(false);
          return;
        }

        const json = await response.json();
        const data = json.data || json;

        // API may return the row directly as data, or inside data.referrals array
        let row = null;

        if (data && data.id !== undefined) {
          // Row is the data object itself
          if (String(data.id) === String(id)) {
            row = data;
          }
        } else if (data && Array.isArray(data.referrals)) {
          row = data.referrals.find((r) => String(r.id) === String(id)) || null;
        } else if (Array.isArray(data)) {
          row = data.find((r) => String(r.id) === String(id)) || null;
        }

        if (row) {
          setReferralData(row);
        } else {
          setNotFound(true);
        }
      } catch (err) {
        setNotFound(true);
      } finally {
        setLoading(false);
      }
    };

    fetchDetail();
  }, [id, token]);

  if (loading) {
    return (
      <div className="detail-wrapper">
        <Navbar />
        <main className="detail-main">
          <div className="loading-state">Loading…</div>
        </main>
      </div>
    );
  }

  if (notFound || !referralData) {
    return (
      <div className="detail-wrapper">
        <Navbar />
        <main className="detail-main">
          <Link to="/" className="back-link">
            ← Back to dashboard
          </Link>
          <h1 className="detail-heading">Referral not found</h1>
        </main>
      </div>
    );
  }

  return (
    <div className="detail-wrapper">
      <Navbar />
      <main className="detail-main">
        <Link to="/" className="back-link">
          ← Back to dashboard
        </Link>

        <h1 className="detail-heading">Referral Details</h1>
        <p className="detail-subtitle">Full information for this referral partner.</p>

        <div className="detail-card">
          <div className="detail-card-header">
            <h2 className="partner-name">{referralData.name}</h2>
            <span className="service-badge">{referralData.serviceName}</span>
          </div>

          <dl className="detail-dl">
            <div className="dl-row">
              <dt>REFERRAL ID</dt>
              <dd>{referralData.id}</dd>
            </div>
            <div className="dl-row">
              <dt>NAME</dt>
              <dd>{referralData.name}</dd>
            </div>
            <div className="dl-row">
              <dt>SERVICE NAME</dt>
              <dd>{referralData.serviceName}</dd>
            </div>
            <div className="dl-row">
              <dt>DATE</dt>
              <dd>{formatDate(referralData.date)}</dd>
            </div>
            <div className="dl-row">
              <dt>PROFIT</dt>
              <dd>{formatProfit(referralData.profit)}</dd>
            </div>
          </dl>
        </div>
      </main>
    </div>
  );
}

export default ReferralDetailPage;
