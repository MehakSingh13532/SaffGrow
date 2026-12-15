import React, { lazy, Suspense, useEffect } from 'react';
import { Routes, Route } from 'react-router-dom';
import { useAuth } from '@clerk/clerk-react';
import Home from './pages/Home';
import SignInPage from './pages/SignInPage';
import SignUpPage from './pages/SignUpPage';
import AuthCallback from './pages/AuthCallback';

// Loaded on demand so the agent does not slow the landing page.
const AgentPage = lazy(() => import('./agent/AgentPage'));

function App() {
  // Signing out of Clerk must also end the dashboard session cookie.
  const { isLoaded, isSignedIn } = useAuth();
  useEffect(() => {
    if (isLoaded && !isSignedIn) fetch('/api/logout', { method: 'POST' }).catch(() => {});
  }, [isLoaded, isSignedIn]);

  return (
    <div style={{ minHeight: '100vh' }}> 
      <Routes>
        {/* Home Landing Page */}
        <Route path="/" element={<Home />} />
        
        {/* AI incident agent (demo sandbox, no login) */}
        <Route path="/agent" element={<Suspense fallback={null}><AgentPage /></Suspense>} />

        {/* Login & Signup Routes */}
        <Route path="/signin/*" element={<SignInPage />} />
        <Route path="/signup/*" element={<SignUpPage />} />
        
        {/* Auth Callback - handles routing after authentication */}
        <Route path="/auth-callback" element={<AuthCallback />} />
      </Routes>
    </div>
  );
}

export default App;