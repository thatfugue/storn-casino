import { create } from 'zustand';

interface UIState {
  isMobileMenuOpen: boolean;
  setMobileMenuOpen: (isOpen: boolean) => void;
  toastMsg: string | null;
  showToast: (msg: string) => void;
  isChatOpen: boolean;
  setChatOpen: (isOpen: boolean) => void;
  isLoginOpen: boolean;
  setLoginOpen: (isOpen: boolean) => void;
}

export const useUIStore = create<UIState>((set) => ({
  isMobileMenuOpen: false,
  setMobileMenuOpen: (isOpen) => set({ isMobileMenuOpen: isOpen }),
  toastMsg: null,
  showToast: (msg) => {
    set({ toastMsg: msg });
    setTimeout(() => {
      set({ toastMsg: null });
    }, 3000);
  },
  isChatOpen: false,
  setChatOpen: (isOpen) => set({ isChatOpen: isOpen }),
  isLoginOpen: false,
  setLoginOpen: (isOpen) => set({ isLoginOpen: isOpen })
}));
