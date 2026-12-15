import React, { Suspense } from 'react';
import { SignIn } from "@clerk/clerk-react";
import { Link } from 'react-router-dom';

export default function SignInPage() {
  return (
    <div style={{ 
      display: 'flex', justifyContent: 'center', alignItems: 'center', 
      minHeight: '100vh', background: '#020617', padding: '20px', flexDirection: 'column' 
    }}>
      {/* FORCE OVERRIDE: Ensure Clerk User Login is White */}
      <style>{`
        /* Force White Background on the Clerk Card */
        .cl-card, .cl-signIn-start, .cl-rootBox {
          background-color: #ffffff !important;
          color: #0f172a !important;
          box-shadow: none !important;
          border: none !important;
        }
        .cl-headerTitle, .cl-headerSubtitle { color: #0f172a !important; }
        .cl-formFieldLabel { color: #475569 !important; }
        .cl-formFieldInput {
          background-color: #f8fafc !important;
          border: 1px solid #cbd5e1 !important;
          color: #0f172a !important;
        }
        .cl-socialButtonsBlockButton {
          background-color: #ffffff !important;
          border: 1px solid #cbd5e1 !important;
          color: #334155 !important;
        }
        .cl-footerActionLink { color: #ca8a04 !important; }
      `}</style>

      <div style={{ width: '100%', maxWidth: '400px', display: 'flex', justifyContent: 'space-between', marginBottom: '20px' }}>
        <Link to="/" style={{ color: '#facc15', textDecoration: 'none', fontWeight: 'bold' }}>← Back</Link>
        <Link to="/" style={{ color: 'white', textDecoration: 'none', fontWeight: 'bold', opacity: 0.7 }}>Home</Link>
      </div>

      <div style={{ 
        background: '#ffffff', 
        padding: '30px', 
        borderRadius: '24px', 
        width: '100%', 
        maxWidth: '450px', 
        border: '1px solid #e2e8f0',
        boxShadow: '0 20px 60px -15px rgba(0,0,0,0.5)'
      }}>
        
        <h2 style={{ color: '#0f172a', textAlign: 'center', marginBottom: '20px', fontWeight: '800' }}>
          Sign In
        </h2>

          <Suspense fallback={<div style={{color:'#64748b', textAlign:'center'}}>Loading...</div>}>
            <SignIn 
              routing="path" 
              path="/signin" 
              forceRedirectUrl="/auth-callback"
              fallbackRedirectUrl="/auth-callback"
              signUpUrl="/signup"
              appearance={{
                variables: {
                  colorPrimary: '#facc15',
                  colorBackground: '#ffffff',
                  colorText: '#0f172a',
                  colorInputBackground: '#f8fafc',
                  colorInputText: '#0f172a',
                  borderRadius: '12px'
                },
                elements: {
                  card: { boxShadow: 'none', padding: 0 }, 
                  socialButtonsBlockButton: { 
                    backgroundColor: 'white', 
                    borderColor: '#cbd5e1',
                    color: '#334155'
                  },
                  formButtonPrimary: {
                    backgroundColor: '#facc15',
                    color: '#020617',
                    fontWeight: 'bold'
                  },
                  footerActionLink: { color: '#ca8a04' }
                }
              }}
            />
          </Suspense>
      </div>
    </div>
  );
}