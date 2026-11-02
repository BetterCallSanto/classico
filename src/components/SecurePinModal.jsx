import React, { useState, useEffect, useRef } from 'react';
import { 
  Lock, 
  Unlock, 
  Delete, 
  X, 
  ScanFace, 
  Fingerprint, 
  ShieldCheck, 
  AlertCircle
} from 'lucide-react';
import { isBiometricsSupported, verifyDeviceBiometrics } from '../utils/biometrics';

const CORRECT_PIN = '9403';

export default function SecurePinModal({ 
  isOpen, 
  onClose, 
  onSuccess,
  mode = "unlock",
  title,
  subtitle
}) {
  const isMobile = typeof window !== 'undefined' && (
    /Android|iPhone|iPad|iPod|Windows Phone/i.test(navigator.userAgent || '') ||
    (navigator.maxTouchPoints > 1 && window.innerWidth < 768)
  );

  const displayTitle = title || (mode === 'lock' ? "Secure Notes" : "Unlock Secure Notes");
  const adaptiveSubtitle = subtitle || (
    mode === 'lock'
      ? (isMobile ? "Verify Face ID / Pattern to lock notes" : "Verify Fingerprint / Device to lock notes")
      : (isMobile ? "Verifying Face ID / Pattern or enter PIN" : "Verifying Fingerprint / Device or enter PIN")
  );


  const [pin, setPin] = useState('');
  const [isShaking, setIsShaking] = useState(false);
  const [isSuccess, setIsSuccess] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');
  const [hasBiometrics, setHasBiometrics] = useState(false);
  const [isBiometricLoading, setIsBiometricLoading] = useState(false);
  const autoTriggeredRef = useRef(false);


  // Check if biometrics (Face ID / Fingerprint / Screen Lock) is available
  useEffect(() => {
    isBiometricsSupported().then(supported => {
      setHasBiometrics(supported);
    });
  }, []);

  // Reset state when modal opens
  useEffect(() => {
    if (isOpen) {
      setPin('');
      setIsShaking(false);
      setIsSuccess(false);
      setErrorMessage('');
      autoTriggeredRef.current = false;
    }
  }, [isOpen]);

  // Automatic Biometric Trigger (Google Pay / Banking app style)
  // Automatically pops up native Face ID / Fingerprint / Device Pattern prompt on open
  useEffect(() => {
    if (!isOpen || !hasBiometrics || autoTriggeredRef.current) return;

    autoTriggeredRef.current = true;
    const timer = setTimeout(() => {
      handleBiometricAuth(true);
    }, 250);

    return () => clearTimeout(timer);
  }, [isOpen, hasBiometrics]);

  // Physical keyboard listener for desktop and Bluetooth keyboards
  useEffect(() => {
    if (!isOpen) return;

    const handleKeyDown = (e) => {
      if (e.key >= '0' && e.key <= '9') {
        e.preventDefault();
        handleDigit(e.key);
      } else if (e.key === 'Backspace') {
        e.preventDefault();
        handleBackspace();
      } else if (e.key === 'Escape') {
        e.preventDefault();
        onClose();
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, pin]);

  if (!isOpen) return null;

  const handleDigit = (digit) => {
    if (pin.length >= 4 || isSuccess) return;
    const nextPin = pin + digit;
    setPin(nextPin);
    setErrorMessage('');

    if (nextPin.length === 4) {
      validatePin(nextPin);
    }
  };

  const handleBackspace = () => {
    if (pin.length > 0 && !isSuccess) {
      setPin(prev => prev.slice(0, -1));
      setErrorMessage('');
    }
  };

  const handleClear = () => {
    if (!isSuccess) {
      setPin('');
      setErrorMessage('');
    }
  };

  const validatePin = (enteredPin) => {
    if (enteredPin === CORRECT_PIN) {
      triggerSuccess();
    } else {
      // Trigger ATM shake error animation
      setIsShaking(true);
      setErrorMessage('Incorrect PIN. Please try again.');
      if (window.navigator?.vibrate) {
        window.navigator.vibrate([100, 50, 100]);
      }
      setTimeout(() => {
        setIsShaking(false);
        setPin('');
      }, 650);
    }
  };

  const triggerSuccess = () => {
    setIsSuccess(true);
    setErrorMessage('');
    if (window.navigator?.vibrate) {
      window.navigator.vibrate([50]);
    }
    setTimeout(() => {
      onSuccess();
      onClose();
    }, 450);
  };

  const handleBiometricAuth = async (isAuto = false) => {
    try {
      setIsBiometricLoading(true);
      if (!isAuto) setErrorMessage('');
      const promptMessage = mode === 'lock' ? 'Verify to Secure Notes' : 'Unlock Secure Notes';
      const res = await verifyDeviceBiometrics({ promptMessage });
      if (res?.success) {
        triggerSuccess();
      }
    } catch (err) {
      console.warn('Biometric unlock issue:', err);
      // If user manually clicked, show error message; if auto-triggered on open, keep quiet and let user type PIN
      if (!isAuto) {
        setErrorMessage(err.message || 'Biometric cancelled. Please enter PIN below.');
      }
    } finally {
      setIsBiometricLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4 bg-black/90 backdrop-blur-md animate-fadeIn">
      {/* Backdrop */}
      <div className="fixed inset-0 -z-10" onClick={onClose} />

      <div className="w-full sm:max-w-xs bg-[#131315] border-t sm:border border-[#26262A] rounded-t-[36px] sm:rounded-3xl shadow-2xl overflow-hidden p-6 select-none animate-slideUp">
        
        {/* Mobile Swipe Bar */}
        <div className="pt-0 pb-3 sm:hidden">
          <div className="w-12 h-1 bg-[#3A3A40] rounded-full mx-auto" />
        </div>

        {/* Modal Header: Perfectly aligned top padding and close icon */}
        <div className="flex items-start justify-between gap-3 mb-5">
          <div className="flex items-start gap-3 min-w-0 flex-1">
            <div className={`w-10 h-10 rounded-2xl flex items-center justify-center flex-shrink-0 transition-colors ${
              isSuccess 
                ? 'bg-emerald-500/20 text-emerald-400 border border-emerald-500/30' 
                : 'bg-[#1C1C1F] text-white border border-[#2B2B30]'
            }`}>
              {isSuccess ? (
                <Unlock className="w-5 h-5 stroke-[2.2]" />
              ) : (
                <Lock className="w-5 h-5 stroke-[2]" />
              )}
            </div>
            <div className="min-w-0 flex-1 pt-0.5">
              <h3 className="text-sm font-bold text-white tracking-tight leading-snug">{displayTitle}</h3>
              <p className="text-[11px] text-[#71717A] leading-tight mt-0.5">{adaptiveSubtitle}</p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="w-9 h-9 rounded-full bg-[#1C1C1F] hover:bg-[#25252A] text-[#8E8E93] hover:text-white flex items-center justify-center transition-colors flex-shrink-0"
            title="Close"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Biometric Quick Unlock Button (Instant Face ID / Pattern on Mobile, Fingerprint / PIN on Desktop) */}
        <button
          type="button"
          onClick={() => handleBiometricAuth(false)}
          disabled={isBiometricLoading || isSuccess}
          className="w-full mb-4 py-2.5 px-3 rounded-2xl bg-gradient-to-r from-[#1C1C22] to-[#24242C] hover:from-[#24242C] hover:to-[#2D2D36] border border-[#2F2F38] flex items-center justify-center gap-2.5 text-xs font-semibold text-white transition-all shadow-md active:scale-98 disabled:opacity-50"
        >
          {isBiometricLoading ? (
            <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
          ) : isMobile ? (
            <ScanFace className="w-4 h-4 text-emerald-400 stroke-[2]" />
          ) : (
            <Fingerprint className="w-4 h-4 text-emerald-400 stroke-[2]" />
          )}
          <span>
            {isBiometricLoading 
              ? (isMobile ? 'Scanning Face / Pattern...' : 'Verifying Fingerprint / Device...') 
              : (isMobile ? 'Unlock with Face ID / Pattern' : 'Unlock with Fingerprint / PIN')}
          </span>
        </button>

        {/* Divider with ATM Keypad Label */}
        <div className="flex items-center gap-2 mb-3">
          <div className="flex-1 h-px bg-[#202024]" />
          <span className="text-[10px] font-bold text-[#71717A] uppercase tracking-wider">
            OR 4-DIGIT PIN
          </span>
          <div className="flex-1 h-px bg-[#202024]" />
        </div>

        {/* ATM 4-Digit Display Indicator Dots */}
        <div className={`flex items-center justify-center gap-4 py-3 mb-4 rounded-2xl bg-[#0C0C0E] border border-[#1E1E22] transition-transform ${
          isShaking ? 'animate-shake border-rose-500/50 bg-rose-950/20' : ''
        } ${isSuccess ? 'border-emerald-500/50 bg-emerald-950/20' : ''}`}>
          {[0, 1, 2, 3].map((idx) => {
            const isFilled = pin.length > idx;
            return (
              <div
                key={idx}
                className={`w-4 h-4 rounded-full transition-all duration-200 flex items-center justify-center ${
                  isSuccess
                    ? 'bg-emerald-400 scale-110 shadow-lg shadow-emerald-500/50'
                    : isFilled
                    ? 'bg-white scale-110 shadow-md shadow-white/30'
                    : 'border-2 border-[#3A3A42] bg-[#161619]'
                }`}
              >
                {isFilled && (
                  <div className={`w-1.5 h-1.5 rounded-full ${isSuccess ? 'bg-black' : 'bg-black'}`} />
                )}
              </div>
            );
          })}
        </div>

        {/* Error Feedback */}
        {errorMessage && (
          <div className="flex items-center justify-center gap-1.5 mb-3 text-[11px] text-rose-400 text-center animate-fadeIn">
            <AlertCircle className="w-3.5 h-3.5 flex-shrink-0" />
            <span>{errorMessage}</span>
          </div>
        )}

        {/* ATM Keypad Grid (3x4) with Exact Symmetry and Sizing */}
        <div className="grid grid-cols-3 gap-2">
          {[1, 2, 3, 4, 5, 6, 7, 8, 9].map((digit) => (
            <button
              key={digit}
              type="button"
              onClick={() => handleDigit(String(digit))}
              disabled={isSuccess}
              className="h-12 rounded-2xl bg-[#1A1A1E] hover:bg-[#25252A] active:bg-white active:text-black border border-[#27272D] text-lg font-bold text-white transition-all active:scale-95 flex items-center justify-center"
            >
              {digit}
            </button>
          ))}

          {/* Clear Button */}
          <button
            type="button"
            onClick={handleClear}
            disabled={pin.length === 0 || isSuccess}
            className="h-12 rounded-2xl bg-[#161618] hover:bg-[#202024] border border-[#24242A] text-xs font-semibold text-[#8E8E93] hover:text-white transition-all disabled:opacity-30 active:scale-95 flex items-center justify-center"
          >
            Clear
          </button>

          {/* Zero */}
          <button
            type="button"
            onClick={() => handleDigit('0')}
            disabled={isSuccess}
            className="h-12 rounded-2xl bg-[#1A1A1E] hover:bg-[#25252A] active:bg-white active:text-black border border-[#27272D] text-lg font-bold text-white transition-all active:scale-95 flex items-center justify-center"
          >
            0
          </button>

          {/* Backspace Button */}
          <button
            type="button"
            onClick={handleBackspace}
            disabled={pin.length === 0 || isSuccess}
            className="h-12 rounded-2xl bg-[#161618] hover:bg-[#202024] border border-[#24242A] text-[#A1A1AA] hover:text-white transition-all disabled:opacity-30 active:scale-95 flex items-center justify-center"
            title="Backspace"
          >
            <Delete className="w-5 h-5 stroke-[2]" />
          </button>
        </div>

        <div className="mt-4 pt-3 border-t border-[#1C1C20] text-center">
          <p className="text-[10px] text-[#52525B]">
            Confidential Classico Security • Authorized Trainers Only
          </p>
        </div>

      </div>
    </div>
  );
}
