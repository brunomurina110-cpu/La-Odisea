import React from 'react';
import { ScrollText, X } from 'lucide-react';
import { RulesDocument } from './RulesAdminView';

interface RulesModalProps {
  open: boolean;
  onClose: () => void;
}

export const RulesModal: React.FC<RulesModalProps> = ({ open, onClose }) => {
  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/75 backdrop-blur-sm p-0 sm:p-4"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label="Reglamento de LA ODISEA"
    >
      <div
        className="w-full max-w-lg max-h-[90dvh] overflow-y-auto rounded-t-3xl sm:rounded-3xl bg-[#0E1014] border-t sm:border border-[#262B36] shadow-2xl animate-modal-up"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="sticky top-0 z-10 bg-[#0E1014]/95 backdrop-blur-md px-5 py-4 border-b border-[#262B36] flex items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <ScrollText className="w-5 h-5 text-[#D4AF37]" />
            <h2 className="font-epic text-base font-bold text-[#F4F4F2]">
              Reglamento · LA ODISEA
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Cerrar reglamento"
            className="p-2 rounded-xl bg-[#171A21] border border-[#262B36] text-[#9CA3AF] hover:text-[#F4F4F2]"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-4 pb-8">
          <RulesDocument />
        </div>
      </div>
    </div>
  );
};
