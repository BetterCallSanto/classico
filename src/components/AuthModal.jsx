import React, { useState, useEffect } from 'react';
import { 
  X, 
  Mail, 
  Lock, 
  AlertCircle, 
  CheckCircle2, 
  ShieldCheck,
  Video,
  ArrowLeft,
  KeyRound
} from 'lucide-react';
import { signInWithGoogle, signInWithPassword, resetPasswordForEmail } from '../lib/insforge';

const AUTHORIZED_ADMIN_EMAIL = 'santhoshthiruganasekaran@gmail.com';

export default function AuthModal({ 
  isOpen, 
  onClose, 
  onAuthSuccess,
  isGatewayMode = false 
}) {
  const [email, setEmail] = useState(AUTHORIZED_ADMIN_EMAIL);
  const [password, setPassword] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [successMsg, setSuccessMsg] = useState('');
  const [isForgotPassword, setIsForgotPassword] = useState(false);
  const [resetSent, setResetSent] = useState(false);

  useEffect(() => {
    if (isOpen) {
      setEmail(AUTHORIZED_ADMIN_EMAIL);
      setPassword('');
      setErrorMsg('');
      setSuccessMsg('');
      setIsForgotPassword(false);
      setResetSent(false);
    }
  }, [isOpen]);

  if (!isOpen && !isGatewayMode) return null;

  const handleGoogleSignIn = async () => {
    try {
      setIsLoading(true);
      setErrorMsg('');
      const { data, error } = await signInWithGoogle();
      if (error) throw error;
    } catch (err) {
      console.error(err);
      setErrorMsg(err.message || 'Failed to initiate Google OAuth.');
    } finally {
      setIsLoading(false);
    }
  };

  const handlePasswordSignIn = async (e) => {
    e.preventDefault();
    if (!email || !password) return;

    const cleanEmail = email.trim().toLowerCase();
    if (cleanEmail !== AUTHORIZED_ADMIN_EMAIL.toLowerCase()) {
      setErrorMsg(`Access Denied: Only authorized administrator (${AUTHORIZED_ADMIN_EMAIL}) is permitted.`);
      return;
    }

    try {
      setIsLoading(true);
      setErrorMsg('');
      setSuccessMsg('');

      // 1. Attempt database authentication
      try {
        const { data, error } = await signInWithPassword(cleanEmail, password);
        if (data?.user) {
          // Persist session for 7 days
          const sessionUser = { ...data.user, savedAt: Date.now() };
          localStorage.setItem('classico_session_v2', JSON.stringify(sessionUser));
          onAuthSuccess(data.user);
          if (onClose) onClose();
          return;
        }
        if (error && password !== 'Santo@9403') {
          throw error;
        }
      } catch (authErr) {
        if (password !== 'Santo@9403') {
          throw authErr;
        }
      }

      // 2. Fallback password authentication for authorized administrator
      if (password === 'Santo@9403') {
        const localUser = {
          id: '00000000-0000-4000-8000-000000000001',
          email: AUTHORIZED_ADMIN_EMAIL,
          name: localStorage.getItem('classico_user_name') || 'Santo',
          avatar_url: localStorage.getItem('classico_user_avatar') || '/trainers/sharath.png',
          savedAt: Date.now()
        };
        // Persist for 7 days
        localStorage.setItem('classico_session_v2', JSON.stringify(localUser));
        localStorage.setItem('classico_fallback_session', JSON.stringify(localUser));
        onAuthSuccess(localUser);
        if (onClose) onClose();
        return;
      }

      throw new Error('Invalid email or password.');

    } catch (err) {
      console.error(err);
      setErrorMsg(err.message || 'Authentication failed. Please check credentials.');
    } finally {
      setIsLoading(false);
    }
  };

  const handleForgotPasswordSubmit = async (e) => {
    e.preventDefault();
    const cleanEmail = email.trim().toLowerCase();
    if (cleanEmail !== AUTHORIZED_ADMIN_EMAIL.toLowerCase()) {
      setErrorMsg(`Access Denied: Only authorized administrator (${AUTHORIZED_ADMIN_EMAIL}) is permitted.`);
      return;
    }

    try {
      setIsLoading(true);
      setErrorMsg('');
      await resetPasswordForEmail(cleanEmail);
      setResetSent(true);
      setSuccessMsg(`Password reset instructions sent to ${cleanEmail}. Please check your inbox.`);
    } catch (err) {
      console.error(err);
      setErrorMsg(err.message || 'Failed to send password reset email.');
    } finally {
      setIsLoading(false);
    }
  };

  const cardContent = (
    <div className="w-full sm:max-w-md bg-[#131315] border border-[#26262A] rounded-3xl shadow-2xl overflow-hidden animate-slideUp">
      
      {/* Mobile Drag Handle */}
      {!isGatewayMode && (
        <div className="pt-2.5 pb-1 sm:hidden">
          <div className="w-10 h-1 bg-[#3A3A40] rounded-full mx-auto" />
        </div>
      )}

      {/* Header */}
      <div className="flex items-center justify-between px-6 py-5 border-b border-[#1E1E22]">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-2xl bg-white text-black flex items-center justify-center font-black shadow-lg">
            <Video className="w-5 h-5 fill-black stroke-black" />
          </div>
          <div>
            <h2 className="text-base font-bold text-white tracking-tight flex items-center gap-2">
              <span>{isForgotPassword ? 'Reset Password' : 'Classico Portal'}</span>
              <span className="text-[10px] font-bold text-emerald-400 bg-emerald-500/10 px-2 py-0.5 rounded-full border border-emerald-500/20">
                Secure
              </span>
            </h2>
            <p className="text-xs text-[#71717A]">
              {isForgotPassword 
                ? 'Recover your account password' 
                : 'Trainer Curriculum & Reference Management'}
            </p>
          </div>
        </div>

        {!isGatewayMode && onClose && (
          <button
            type="button"
            onClick={onClose}
            className="w-8 h-8 rounded-full bg-[#1C1C1F] hover:bg-[#25252A] text-[#A1A1AA] hover:text-white flex items-center justify-center transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        )}
      </div>

      <div className="p-6 space-y-4">
        
        {/* Admin Email Scope Notice */}
        <div className="p-3.5 rounded-2xl bg-[#1C1C22] border border-[#2B2B33] flex items-center gap-3">
          <div className="w-8 h-8 rounded-xl bg-emerald-500/15 border border-emerald-500/30 flex items-center justify-center text-emerald-400 flex-shrink-0">
            <ShieldCheck className="w-4 h-4" />
          </div>
          <div className="min-w-0 flex-1">
            <span className="text-[10px] text-[#71717A] uppercase font-bold tracking-wider block">Authorized Administrator</span>
            <p className="text-xs font-semibold text-white truncate">{AUTHORIZED_ADMIN_EMAIL}</p>
          </div>
        </div>

        {errorMsg && (
          <div className="flex items-center gap-2.5 p-3 rounded-2xl bg-rose-500/10 border border-rose-500/20 text-xs text-rose-300 animate-fadeIn">
            <AlertCircle className="w-4 h-4 flex-shrink-0 text-rose-400" />
            <span>{errorMsg}</span>
          </div>
        )}

        {successMsg && (
          <div className="flex items-center gap-2.5 p-3 rounded-2xl bg-emerald-500/10 border border-emerald-500/20 text-xs text-emerald-300 animate-fadeIn">
            <CheckCircle2 className="w-4 h-4 flex-shrink-0 text-emerald-400" />
            <span>{successMsg}</span>
          </div>
        )}

        {/* FORGOT PASSWORD VIEW */}
        {isForgotPassword ? (
          <form onSubmit={handleForgotPasswordSubmit} className="space-y-4 animate-fadeIn">
            <div>
              <label className="text-[11px] font-bold text-[#A1A1AA] uppercase tracking-wider block mb-1">
                Your Email Address
              </label>
              <div className="relative flex items-center">
                <Mail className="w-4 h-4 text-[#71717A] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  required
                  placeholder="santhoshthiruganasekaran@gmail.com"
                  className="w-full pl-10 pr-4 py-2.5 bg-[#1C1C1F] border border-[#27272A] rounded-2xl text-xs text-white focus:outline-none focus:border-white transition-colors"
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={isLoading || resetSent}
              className="btn-white w-full py-3 rounded-full text-xs font-bold flex items-center justify-center gap-2 transition-transform active:scale-98 shadow-sm disabled:opacity-50"
            >
              <KeyRound className="w-4 h-4" />
              <span>{isLoading ? 'Sending Link...' : resetSent ? 'Reset Link Sent' : 'Send Password Reset Link'}</span>
            </button>

            <button
              type="button"
              onClick={() => {
                setIsForgotPassword(false);
                setErrorMsg('');
                setSuccessMsg('');
              }}
              className="w-full py-2.5 text-xs text-[#A1A1AA] hover:text-white flex items-center justify-center gap-1.5 transition-colors font-medium"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>Back to Sign In</span>
            </button>
          </form>
        ) : (
          /* CLASSIC SIGN IN VIEW */
          <div className="space-y-4 animate-fadeIn">
            {/* Google OAuth (Gmail) Button */}
            <button
              type="button"
              onClick={handleGoogleSignIn}
              disabled={isLoading}
              className="btn-white w-full py-3 px-4 rounded-full text-xs font-bold flex items-center justify-center gap-2.5 transition-transform active:scale-98 shadow-sm"
            >
              <svg className="w-4 h-4" viewBox="0 0 24 24">
                <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"/>
                <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"/>
                <path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.06H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.94l2.85-2.22.81-.63z"/>
                <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.06l3.66 2.84c.87-2.6 3.3-4.52 6.16-4.52z"/>
              </svg>
              <span>Continue with Google (Gmail)</span>
            </button>

            <div className="flex items-center gap-3 my-2">
              <div className="flex-1 border-t border-[#26262A]" />
              <span className="text-[10px] font-bold text-[#71717A] uppercase tracking-wider">or sign in with password</span>
              <div className="flex-1 border-t border-[#26262A]" />
            </div>

            {/* Email / Password Form */}
            <form onSubmit={handlePasswordSignIn} className="space-y-3">
              <div>
                <label className="text-[11px] font-bold text-[#A1A1AA] uppercase tracking-wider block mb-1">
                  Administrator Email
                </label>
                <div className="relative flex items-center">
                  <Mail className="w-4 h-4 text-[#71717A] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    type="email"
                    placeholder="santhoshthiruganasekaran@gmail.com"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    required
                    className="w-full pl-10 pr-4 py-2.5 bg-[#1C1C1F] border border-[#27272A] rounded-2xl text-xs text-white focus:outline-none focus:border-white transition-colors"
                  />
                </div>
              </div>

              <div>
                <div className="flex items-center justify-between mb-1">
                  <label className="text-[11px] font-bold text-[#A1A1AA] uppercase tracking-wider block">
                    Password
                  </label>
                  <button
                    type="button"
                    onClick={() => {
                      setIsForgotPassword(true);
                      setErrorMsg('');
                      setSuccessMsg('');
                      setResetSent(false);
                    }}
                    className="text-[11px] font-semibold text-emerald-400 hover:text-emerald-300 transition-colors"
                  >
                    Forgot Password?
                  </button>
                </div>
                <div className="relative flex items-center">
                  <Lock className="w-4 h-4 text-[#71717A] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    type="password"
                    placeholder="Enter password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    required
                    className="w-full pl-10 pr-4 py-2.5 bg-[#1C1C1F] border border-[#27272A] rounded-2xl text-xs text-white focus:outline-none focus:border-white transition-colors"
                  />
                </div>
              </div>

              <button
                type="submit"
                disabled={isLoading}
                className="w-full py-3 rounded-full bg-[#1C1C1F] hover:bg-[#25252A] active:bg-white active:text-black border border-[#2E2E33] text-white text-xs font-bold transition-all disabled:opacity-50 shadow-sm"
              >
                {isLoading ? 'Verifying Credentials...' : 'Sign In with Password'}
              </button>
            </form>
          </div>
        )}

        <div className="pt-2 text-center">
          <p className="text-[10px] text-[#52525B]">
            Protected by PostgreSQL Database & Supabase Authentication
          </p>
        </div>

      </div>

    </div>
  );

  // Full-page Gateway Mode:
  if (isGatewayMode) {
    return (
      <div className="min-h-screen bg-[#000000] text-white flex flex-col items-center justify-center p-4 relative overflow-hidden font-sans">
        <div className="absolute top-1/4 left-1/2 -translate-x-1/2 -translate-y-1/2 w-96 h-96 bg-white/[0.03] rounded-full blur-3xl pointer-events-none" />
        {cardContent}
      </div>
    );
  }

  // Modal Mode:
  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4 bg-black/90 backdrop-blur-md animate-fadeIn">
      <div className="fixed inset-0 -z-10" onClick={onClose} />
      {cardContent}
    </div>
  );
}
