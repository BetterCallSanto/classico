import React, { useState, useRef, useEffect } from 'react';
import { 
  X, 
  Camera, 
  User, 
  Mail, 
  Lock, 
  LogOut, 
  Check, 
  ShieldCheck, 
  Sparkles,
  Upload
} from 'lucide-react';

import { uploadUserAvatar, saveUserProfile } from '../lib/insforge';

export default function UserProfileModal({ 
  isOpen, 
  onClose, 
  user, 
  onUpdateUser, 
  onSignOut 
}) {
  const [name, setName] = useState(user?.name || localStorage.getItem('classico_user_name') || 'Santo');
  const [avatarUrl, setAvatarUrl] = useState(
    user?.avatar_url || localStorage.getItem('classico_user_avatar') || '/trainers/sharath.png'
  );
  const [selectedFile, setSelectedFile] = useState(null);
  const [isSaving, setIsSaving] = useState(false);
  const fileInputRef = useRef(null);

  useEffect(() => {
    if (user) {
      setName(user.name || localStorage.getItem('classico_user_name') || 'Santo');
      setAvatarUrl(user.avatar_url || localStorage.getItem('classico_user_avatar') || '/trainers/sharath.png');
      setSelectedFile(null);
    }
  }, [user, isOpen]);

  if (!isOpen) return null;

  const handleAvatarFileChange = (e) => {
    const file = e.target.files?.[0];
    if (file) {
      setSelectedFile(file);
      const reader = new FileReader();
      reader.onload = (event) => {
        const result = event.target?.result;
        if (result) {
          setAvatarUrl(result);
        }
      };
      reader.readAsDataURL(file);
    }
  };

  const handlePresetSelect = (preset) => {
    setSelectedFile(null);
    setAvatarUrl(preset);
  };

  const handleSave = async () => {
    try {
      setIsSaving(true);
      const updatedName = name.trim() || 'Santo';
      let finalAvatarUrl = avatarUrl;

      // 1. If a new file was chosen, upload to InsForge storage bucket
      if (selectedFile) {
        const uploadedUrl = await uploadUserAvatar(selectedFile);
        if (uploadedUrl) {
          finalAvatarUrl = uploadedUrl;
        }
      }

      // 2. Persist to PostgreSQL database
      const userEmail = user?.email || 'santhoshthiruganasekaran@gmail.com';
      await saveUserProfile({
        email: userEmail,
        name: updatedName,
        avatar_url: finalAvatarUrl
      });

      // 3. Cache locally for instant offline availability
      localStorage.setItem('classico_user_name', updatedName);
      if (finalAvatarUrl) {
        localStorage.setItem('classico_user_avatar', finalAvatarUrl);
      }

      // 4. Update parent and active session
      if (onUpdateUser) {
        onUpdateUser({
          ...user,
          name: updatedName,
          avatar_url: finalAvatarUrl
        });
      }

      onClose();
    } catch (err) {
      console.error('Error saving profile changes:', err);
    } finally {
      setIsSaving(false);
    }
  };


  const presetAvatars = [
    '/trainers/sharath.png',
    '/trainers/raghu.png',
    '/trainers/manjunath.png',
    '/trainers/praveen.png',
    '/trainers/rohit.png'
  ];

  return (
    <div className="fixed inset-0 z-[60] flex items-end sm:items-center justify-center p-0 sm:p-4 bg-black/90 backdrop-blur-md animate-fadeIn">
      {/* Backdrop */}
      <div className="fixed inset-0 -z-10" onClick={onClose} />

      <div className="w-full sm:max-w-md bg-[#131315] border-t sm:border border-[#26262A] rounded-t-[36px] sm:rounded-3xl shadow-2xl overflow-hidden p-6 pb-8 sm:pb-6 pb-[max(2rem,env(safe-area-inset-bottom,2rem))] select-none animate-slideUp">
        
        {/* Mobile Swipe Bar */}
        <div className="pt-0 pb-3 sm:hidden">
          <div className="w-12 h-1 bg-[#3A3A40] rounded-full mx-auto" />
        </div>

        {/* Modal Header */}
        <div className="flex items-center justify-between pb-4 border-b border-[#1E1E22] mb-5">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-xl bg-white text-black flex items-center justify-center font-bold">
              <ShieldCheck className="w-4 h-4" />
            </div>
            <div>
              <h3 className="text-sm font-bold text-white tracking-tight">Trainer Profile</h3>
              <p className="text-[11px] text-[#71717A]">Manage identity & active session</p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="w-8 h-8 rounded-full bg-[#1C1C1F] hover:bg-[#25252A] text-[#8E8E93] hover:text-white flex items-center justify-center transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Avatar Upload Section */}
        <div className="flex flex-col items-center justify-center pb-5 border-b border-[#1E1E22]">
          <div className="relative group">
            <div className="w-20 h-20 rounded-full overflow-hidden border-2 border-white/20 bg-black shadow-xl">
              <img
                src={avatarUrl}
                alt={name}
                className="w-full h-full object-cover"
                onError={(e) => {
                  e.target.onerror = null;
                  e.target.src = 'data:image/svg+xml,<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="%23FFFFFF"><circle cx="12" cy="8" r="4"/><path d="M4 20c0-4 4-6 8-6s8 2 8 6"/></svg>';
                }}
              />
            </div>
            
            {/* Change Avatar Camera Button */}
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="absolute bottom-0 right-0 w-7 h-7 rounded-full bg-white text-black hover:bg-zinc-200 border-2 border-[#131315] flex items-center justify-center shadow-lg transition-transform active:scale-95"
              title="Upload new avatar"
            >
              <Camera className="w-3.5 h-3.5 stroke-[2.2]" />
            </button>
            <input
              ref={fileInputRef}
              type="file"
              accept="image/*"
              onChange={handleAvatarFileChange}
              className="hidden"
            />
          </div>

          <span className="text-xs font-bold text-white mt-2.5">
            {name || 'Santo'}
          </span>
          <span className="text-[11px] text-emerald-400 font-semibold flex items-center gap-1 mt-0.5">
            <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
            Classico Administrator
          </span>

          {/* Quick Preset Avatars */}
          <div className="flex items-center gap-2 mt-3">
            <span className="text-[10px] text-[#71717A] uppercase font-bold mr-1">Presets:</span>
            {presetAvatars.map((preset, idx) => (
              <button
                key={idx}
                type="button"
                onClick={() => handlePresetSelect(preset)}
                className={`w-6 h-6 rounded-full overflow-hidden border transition-all ${
                  avatarUrl === preset ? 'border-white scale-110 shadow-sm' : 'border-[#2E2E33] opacity-60 hover:opacity-100'
                }`}
              >
                <img src={preset} alt="" className="w-full h-full object-cover" />
              </button>
            ))}
          </div>
        </div>

        {/* Profile Edit Form */}
        <div className="space-y-4 py-5">
          {/* Editable Display Name */}
          <div>
            <label className="text-[11px] font-bold text-[#A1A1AA] uppercase tracking-wider block mb-1.5">
              Trainer Name
            </label>
            <div className="relative flex items-center">
              <User className="w-4 h-4 text-[#71717A] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Enter display name"
                className="w-full pl-10 pr-4 py-2.5 bg-[#1C1C1F] border border-[#27272A] focus:border-white rounded-2xl text-xs text-white placeholder-[#71717A] focus:outline-none transition-all shadow-inner"
              />
            </div>
            <p className="text-[10px] text-[#71717A] mt-1 pl-1">
              This name will be displayed in greetings and records.
            </p>
          </div>

          {/* Locked / Read-Only Email Address */}
          <div>
            <div className="flex items-center justify-between mb-1.5">
              <label className="text-[11px] font-bold text-[#A1A1AA] uppercase tracking-wider block">
                Administrator Email
              </label>
              <span className="text-[10px] font-bold text-[#71717A] bg-[#1C1C22] border border-[#27272E] px-2 py-0.5 rounded-full inline-flex items-center gap-1">
                <Lock className="w-2.5 h-2.5" />
                <span>Locked</span>
              </span>
            </div>
            <div className="relative flex items-center">
              <Mail className="w-4 h-4 text-[#71717A] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="email"
                value={user?.email || 'santhoshthiruganasekaran@gmail.com'}
                readOnly
                disabled
                className="w-full pl-10 pr-4 py-2.5 bg-[#17171A] border border-[#222226] rounded-2xl text-xs text-[#8E8E93] cursor-not-allowed select-text shadow-inner"
              />
            </div>
            <p className="text-[10px] text-[#52525B] mt-1 pl-1">
              Email is permanently locked to your authorized administrator account.
            </p>
          </div>
        </div>

        {/* Action Buttons: Save Changes & Sign Out */}
        <div className="pt-2 space-y-2.5 border-t border-[#1E1E22]">
          <button
            type="button"
            onClick={handleSave}
            disabled={isSaving}
            className="btn-white w-full py-3 rounded-full text-xs font-bold shadow-sm flex items-center justify-center gap-2 active:scale-98"
          >
            <Check className="w-4 h-4 stroke-[2.5]" />
            <span>{isSaving ? 'Saving...' : 'Save Profile Changes'}</span>
          </button>

          <button
            type="button"
            onClick={() => {
              onClose();
              onSignOut();
            }}
            className="w-full py-2.5 rounded-full bg-rose-500/10 hover:bg-rose-500/20 border border-rose-500/25 text-xs font-bold text-rose-400 hover:text-rose-300 transition-all flex items-center justify-center gap-2 active:scale-98"
          >
            <LogOut className="w-4 h-4" />
            <span>Sign Out of Classico</span>
          </button>
        </div>

      </div>
    </div>
  );
}
