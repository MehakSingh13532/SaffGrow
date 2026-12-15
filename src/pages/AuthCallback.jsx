import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth, useUser } from '@clerk/clerk-react';
import { api, DASHBOARD } from '../lib/session';

export default function AuthCallback() {
  const navigate = useNavigate();
  const { getToken } = useAuth();
  const { isLoaded, isSignedIn, user } = useUser();
  const [error, setError] = useState('');

  useEffect(() => {
    if (!isLoaded) return;
    if (!isSignedIn) {
      navigate('/signin');
      return;
    }
    // Used only to draw the avatar initial on the dashboard, never for access.
    localStorage.setItem('currentUserEmail', user.primaryEmailAddress?.emailAddress?.toLowerCase() || '');
    localStorage.setItem('currentUserName', user.fullName || '');

    api('/api/session', getToken)
      .then(async () => {
        const access = await fetch('/api/access', { cache: 'no-store' }).then((r) => r.json());
        if (!access.entitled) throw new Error('Your browser blocked the session cookie. Allow cookies and retry.');
        window.location.assign(DASHBOARD);
      })
      .catch((e) => setError(e.message));
  }, [isLoaded, isSignedIn, user, getToken, navigate]);

  return (
    <div style={{ height: '100vh', background: '#020617', display: 'flex', flexDirection: 'column', justifyContent: 'center', alignItems: 'center', color: 'white' }}>
      <p>{error || 'Verifying Account Status...'}</p>
      {error && <a href="/auth-callback" style={{ color: '#facc15' }}>Retry</a>}
    </div>
  );
}
