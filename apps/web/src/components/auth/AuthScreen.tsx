import type { FormEvent } from 'react';
import { Brand } from '../Brand';
import type { AuthInput } from '../../repositories/authRepository';

interface AuthScreenProps {
  error: string;
  loading: boolean;
  mode: 'login' | 'register';
  onSubmit: (input: AuthInput, mode: 'login' | 'register') => Promise<void>;
  onClearError: () => void;
  onModeChange: (mode: 'login' | 'register') => void;
}

export function AuthScreen({
  error,
  loading,
  mode,
  onSubmit,
  onClearError,
  onModeChange,
}: AuthScreenProps) {
  // Keep form values local; the store receives only the submitted credentials.
  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const input: AuthInput = {
      email: String(form.get('email') || ''),
      password: String(form.get('password') || ''),
    };
    if (mode === 'register') {
      input.full_name = String(form.get('full_name') || '');
      input.org_name = String(form.get('org_name') || '');
    }
    void onSubmit(input, mode);
  }

  return (
    <main className="auth-page">
      <section className="auth-story">
        <Brand className="auth-brand" />
        <div className="story-copy">
          <div className="eyebrow"><span className="eyebrow-line" /> YOUR DATA, IN CONVERSATION</div>
          <h1>Make better decisions with the data you already have.</h1>
          <p>Bring a CSV. Ask a question. Get an answer grounded in the records—powered by local models.</p>
        </div>
        <div className="story-visual" aria-hidden="true">
          <div className="visual-orbit orbit-one" />
          <div className="visual-orbit orbit-two" />
          <div className="visual-core">N</div>
          <div className="floating-chip chip-one">CSV → RAG</div>
          <div className="floating-chip chip-two">Private by design</div>
        </div>
        <div className="story-footnote">
          <span className="online-indicator"><i /> Local AI</span>
          <span>Ollama · pgvector</span>
        </div>
      </section>

      <section className="auth-panel">
        <div className="auth-card">
          <div className="auth-heading">
            <span className="eyebrow">WELCOME TO NODETALK</span>
            <h2>{mode === 'login' ? 'Sign in to your workspace' : 'Create your workspace'}</h2>
            <p>
              {mode === 'login'
                ? 'Continue where your data left off.'
                : 'Set up a workspace to start exploring your data.'}
            </p>
          </div>

          <div className="auth-tabs" role="tablist" aria-label="Account options">
            <button
              aria-selected={mode === 'login'}
              className={mode === 'login' ? 'is-active' : ''}
              onClick={() => {
                onClearError();
                onModeChange('login');
              }}
              role="tab"
              type="button"
            >
              Sign in
            </button>
            <button
              aria-selected={mode === 'register'}
              className={mode === 'register' ? 'is-active' : ''}
              onClick={() => {
                onClearError();
                onModeChange('register');
              }}
              role="tab"
              type="button"
            >
              Create account
            </button>
          </div>

          <form className="auth-form" onSubmit={handleSubmit}>
            {mode === 'register' && (
              <>
                <label>
                  Full name
                  <input autoComplete="name" minLength={2} name="full_name" placeholder="Alex Morgan" required />
                </label>
                <label>
                  Organization
                  <input autoComplete="organization" minLength={2} name="org_name" placeholder="Acme Analytics" required />
                </label>
              </>
            )}
            <label>
              Email address
              <input autoComplete="email" name="email" placeholder="you@company.com" required type="email" />
            </label>
            <label>
              Password
              <input
                autoComplete={mode === 'login' ? 'current-password' : 'new-password'}
                minLength={mode === 'register' ? 8 : undefined}
                name="password"
                placeholder={mode === 'login' ? 'Enter your password' : 'At least 8 characters'}
                required
                type="password"
              />
            </label>
            {error && <div className="auth-error" role="alert">{error}</div>}
            <button className="auth-submit" disabled={loading} type="submit">
              {loading ? 'Please wait…' : mode === 'login' ? 'Sign in' : 'Create workspace'}
              {!loading && <span aria-hidden="true">→</span>}
            </button>
          </form>
          <p className="auth-local-note"><span /> Your files and AI inference stay on this machine.</p>
        </div>
        <div className="auth-footer">© 2026 NodeTalk · Local-first data intelligence</div>
      </section>
    </main>
  );
}
