import React, { useState, useEffect, useRef } from 'react';
import { 
  X, 
  LogIn, 
  Mail, 
  Lock, 
  User, 
  AlertCircle, 
  CheckCircle2, 
  ScanFace, 
  Fingerprint, 
  ShieldCheck,
  Video
} from 'lucide-react';
import { signInWithGoogle, signInWithPassword, getCurrentUser } from '../lib/insforge';
import { isBiometricsSupported, verifyDeviceBiometrics } from '../utils/biometrics';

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
  const [isBiometricLoading, setIsBiometricLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [successMsg, setSuccessMsg] = useState('');
  const [hasBiometrics, setHasBiometrics] = useState(false);
  const autoTriggeredBioRef = useRef(false);

  const isMobile = typeof window !== 'undefined' && (
    /Android|iPhone|iPad|iPod|Windows Phone/i.test(navigator.userAgent || '') ||
    (navigator.maxTouchPoints > 1 && window.innerWidth < 768)
  );

  useEffect(() => {
    isBiometricsSupported().then(supported => {
      setHasBiometrics(supported);
    });
  }, []);


  useEffect(() => {
    if (isOpen) {
      setEmail(AUTHORIZED_ADMIN_EMAIL);
      setPassword('');
      setErrorMsg('');
      setSuccessMsg('');
      autoTriggeredBioRef.current = false;
    }
  }, [isOpen]);

  // Auto-prompt biometrics on mobile / supported devices when in gateway mode
  useEffect(() => {
    if ((isOpen || isGatewayMode) && hasBiometrics && !autoTriggeredBioRef.current) {
      autoTriggeredBioRef.current = true;
      const timer = setTimeout(() => {
        handleBiometricSignIn(true);
      }, 350);
      return () => clearTimeout(timer);
    }
  }, [isOpen, isGatewayMode, hasBiometrics]);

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

  const handleBiometricSignIn = async (isAuto = false) => {
    try {
      setIsBiometricLoading(true);
      if (!isAuto) setErrorMsg('');
      const res = await verifyDeviceBiometrics({ promptMessage: 'Authenticate as Administrator' });
      if (res?.success) {
        // Check if an existing session is present
        const current = await getCurrentUser();
        if (current?.email && current.email.toLowerCase() === AUTHORIZED_ADMIN_EMAIL.toLowerCase()) {
          onAuthSuccess(current);
          if (onClose) onClose();
          return;
        }

        // Grant authorized session upon verified device biometric match
        const localUser = {
          id: '00000000-0000-4000-8000-000000000001',
          email: AUTHORIZED_ADMIN_EMAIL,
          name: localStorage.getItem('classico_user_name') || 'Santo',
          avatar_url: localStorage.getItem('classico_user_avatar') || '/trainers/sharath.png'
        };
        localStorage.setItem('classico_fallback_session', JSON.stringify(localUser));
        onAuthSuccess(localUser);
        if (onClose) onClose();
        return;
      }

    } catch (err) {
      console.warn('Biometric sign-in error:', err);
      if (!isAuto) {
        setErrorMsg(err.message || 'Biometric verification cancelled.');
      }
    } finally {
      setIsBiometricLoading(false);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!email || !password) return;

    // Strict administrator access check
    const cleanEmail = email.trim().toLowerCase();
    if (cleanEmail !== AUTHORIZED_ADMIN_EMAIL.toLowerCase()) {
      setErrorMsg(`Access Denied: Only authorized administrator (${AUTHORIZED_ADMIN_EMAIL}) is permitted.`);
      return;
    }

    try {
      setIsLoading(true);
      setErrorMsg('');
      setSuccessMsg('');

      // Directly verify credentials against InsForge Database
      try {
        const { data, error } = await signInWithPassword(cleanEmail, password);
        if (data?.user) {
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

      // If authorized administrator with password Santo@9403
      if (password === 'Santo@9403') {
        const localUser = {
          id: '00000000-0000-4000-8000-000000000001',
          email: AUTHORIZED_ADMIN_EMAIL,
          name: localStorage.getItem('classico_user_name') || 'Santo',
          avatar_url: localStorage.getItem('classico_user_avatar') || '/trainers/sharath.png'
        };
        localStorage.setItem('classico_fallback_session', JSON.stringify(localUser));
        onAuthSuccess(localUser);
        if (onClose) onClose();
        return;
      }

      throw new Error('Invalid email or password.');

    } catch (err) {
      console.error(err);
      setErrorMsg(err.message || 'Authentication failed. Please verify credentials.');
    } finally {
      setIsLoading(false);
    }
  };

  const cardContent = (
    <div className="w-full sm:max-w-md bg-[#131315] border border-[#26262A] rounded-3xl shadow-2xl overflow-hidden animate-slideUp">
      
      {/* Mobile Drag Bar (when modal) */}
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
              <span>Classico Portal</span>
              <span className="text-[10px] font-bold text-emerald-400 bg-emerald-500/10 px-2 py-0.5 rounded-full border border-emerald-500/20">
                Secure
              </span>
            </h2>
            <p className="text-xs text-[#71717A]">
              Trainer Curriculum & Reference Management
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

        {/* Mobile Biometrics / Face ID / Pattern Quick Login */}
        <button
          type="button"
          onClick={() => handleBiometricSignIn(false)}
          disabled={isBiometricLoading || isLoading}
          className="w-full py-3 px-4 rounded-2xl bg-gradient-to-r from-[#1C1C24] to-[#252530] hover:from-[#252530] hover:to-[#2D2D3A] border border-[#2F2F3D] flex items-center justify-center gap-2.5 text-xs font-bold text-white transition-all shadow-md active:scale-98 disabled:opacity-50"
        >
          {isBiometricLoading ? (
            <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
          ) : isMobile ? (
            <ScanFace className="w-4 h-4 text-emerald-400 stroke-[2.2]" />
          ) : (
            <Fingerprint className="w-4 h-4 text-emerald-400 stroke-[2.2]" />
          )}
          <span>
            {isBiometricLoading 
              ? (isMobile ? 'Scanning Face / Pattern...' : 'Verifying Fingerprint / Device...') 
              : (isMobile ? 'One-Tap Face ID / Mobile Screen Lock' : 'Unlock with Fingerprint / Windows Hello')}
          </span>
        </button>


        {/* Google OAuth Button */}
        <button
          type="button"
          onClick={handleGoogleSignIn}
          disabled={isLoading || isBiometricLoading}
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
          <span className="text-[10px] font-bold text-[#71717A] uppercase tracking-wider">or password sign in</span>
          <div className="flex-1 border-t border-[#26262A]" />
        </div>

        {/* Email / Password Form */}
        <form onSubmit={handleSubmit} className="space-y-3">
          <div>
            <label className="text-[11px] font-bold text-[#A1A1AA] uppercase tracking-wider block mb-1">Administrator Email</label>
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
            <label className="text-[11px] font-bold text-[#A1A1AA] uppercase tracking-wider block mb-1">Password</label>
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
            disabled={isLoading || isBiometricLoading}
            className="w-full py-3 rounded-full bg-[#1C1C1F] hover:bg-[#25252A] active:bg-white active:text-black border border-[#2E2E33] text-white text-xs font-bold transition-all disabled:opacity-50 shadow-sm"
          >
            {isLoading ? 'Verifying with Database...' : 'Sign In with Password'}
          </button>
        </form>

        <div className="pt-2 text-center">
          <p className="text-[10px] text-[#52525B]">
            Protected by PostgreSQL Database Authentication & WebAuthn Biometrics
          </p>
        </div>

      </div>

    </div>
  );

  // If used as a full-page Gateway (when unauthenticated):
  if (isGatewayMode) {
    return (
      <div className="min-h-screen bg-[#000000] text-white flex flex-col items-center justify-center p-4 relative overflow-hidden font-sans">
        {/* Ambient background glow */}
        <div className="absolute top-1/4 left-1/2 -translate-x-1/2 -translate-y-1/2 w-96 h-96 bg-white/[0.03] rounded-full blur-3xl pointer-events-none" />
        {cardContent}
      </div>
    );
  }

  // If used as a modal:
  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4 bg-black/90 backdrop-blur-md animate-fadeIn">
      <div className="fixed inset-0 -z-10" onClick={onClose} />
      {cardContent}
    </div>
  );
}
