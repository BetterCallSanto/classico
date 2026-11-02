import React, { useState } from 'react';
import { X } from 'lucide-react';
import { createSubject } from '../lib/insforge';

export default function SubjectModal({ isOpen, onClose, onSubjectCreated }) {
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  if (!isOpen) return null;

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!name.trim()) return;

    try {
      setIsSubmitting(true);
      setErrorMsg('');
      const newSub = await createSubject({
        name: name.trim(),
        description: description.trim(),
        icon: 'Code',
        color: '#FFFFFF'
      });
      onSubjectCreated(newSub);
      setName('');
      setDescription('');
      onClose();
    } catch (err) {
      console.error(err);
      setErrorMsg(err.message || 'Failed to create technology.');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-[60] flex items-end sm:items-center justify-center p-0 sm:p-4 bg-black/90 backdrop-blur-md">
      <div className="fixed inset-0 -z-10" onClick={onClose} />

      <div className="w-full sm:max-w-md bg-[#131315] border-t sm:border border-[#26262A] rounded-t-[32px] sm:rounded-3xl shadow-2xl overflow-hidden flex flex-col max-h-[85vh] animate-slideUp">
        
        <div className="pt-2.5 pb-1 sm:hidden">
          <div className="w-10 h-1 bg-[#3A3A40] rounded-full mx-auto" />
        </div>

        <div className="flex items-center justify-between px-6 py-4 border-b border-[#1E1E22]">
          <div>
            <h2 className="text-base font-bold text-white tracking-tight">
              Add Technology Track
            </h2>
            <p className="text-xs text-[#71717A]">
              e.g. Java, Python, React, Next.js, SQL, Kubernetes
            </p>
          </div>

          <button
            onClick={onClose}
            className="w-8 h-8 rounded-full bg-[#1C1C1F] text-[#A1A1AA] hover:text-white flex items-center justify-center transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-4 pb-8 sm:pb-6 pb-[max(2rem,env(safe-area-inset-bottom,2rem))]">
          {errorMsg && <p className="text-xs text-rose-400">{errorMsg}</p>}

          <div>
            <label className="vyaya-section-header block mb-1.5">
              Technology Name *
            </label>
            <input
              type="text"
              placeholder="e.g. Python"
              value={name}
              onChange={(e) => setName(e.target.value)}
              required
              className="w-full px-4 py-3 bg-[#1C1C1F] border border-[#27272A] rounded-2xl text-xs sm:text-sm text-white focus:outline-none focus:border-white"
            />
          </div>

          <div>
            <label className="vyaya-section-header block mb-1.5">
              Technology Description (Optional)
            </label>
            <input
              type="text"
              placeholder="e.g. Core concepts"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              className="w-full px-4 py-3 bg-[#1C1C1F] border border-[#27272A] rounded-2xl text-xs sm:text-sm text-white focus:outline-none focus:border-white"
            />
          </div>

          <button
            type="submit"
            disabled={isSubmitting}
            className="btn-white w-full py-3.5 rounded-full text-xs font-bold mt-2 disabled:opacity-50"
          >
            {isSubmitting ? 'Creating...' : 'CREATE TECHNOLOGY'}
          </button>
        </form>

      </div>
    </div>
  );
}
