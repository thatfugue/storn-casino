"use client";

import React from 'react';
import { AlertTriangle } from 'lucide-react';

interface ConfirmModalProps {
  isOpen: boolean;
  title: string;
  message: string;
  onConfirm: () => void;
  onCancel: () => void;
  confirmText?: string;
  cancelText?: string;
}

export const ConfirmModal = ({ isOpen, title, message, onConfirm, onCancel, confirmText = 'Confirm', cancelText = 'Cancel' }: ConfirmModalProps) => {
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/80 backdrop-blur-sm p-4 animate-in fade-in duration-200">
      <div className="bg-[#0f212e] w-full max-w-sm rounded-xl border border-[#213743] shadow-2xl overflow-hidden animate-in zoom-in-95 duration-200 text-center">
        
        <div className="p-6">
          <div className="w-16 h-16 rounded-full bg-orange-500/10 flex items-center justify-center mx-auto mb-4 border border-orange-500/20">
            <AlertTriangle size={32} className="text-orange-500" />
          </div>
          
          <h2 className="text-xl font-black text-white tracking-tighter mb-2">{title}</h2>
          <p className="text-sm text-gray-400 mb-6">{message}</p>
          
          <div className="flex gap-3">
            <button 
              onClick={onCancel}
              className="flex-1 py-3 bg-[#1a2c38] hover:bg-[#213743] text-gray-300 font-bold rounded-lg transition-colors border border-[#213743]"
            >
              {cancelText}
            </button>
            <button 
              onClick={() => {
                onConfirm();
              }}
              className="flex-1 py-3 bg-red-500 hover:bg-red-600 text-white font-black rounded-lg transition-colors shadow-[0_0_15px_rgba(239,68,68,0.3)]"
            >
              {confirmText}
            </button>
          </div>
        </div>

      </div>
    </div>
  );
};
