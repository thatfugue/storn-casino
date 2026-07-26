import { create } from 'zustand';
import { persist } from 'zustand/middleware';

export interface User {
  id: string;
  tornId: string;
  username: string;
  avatarUrl: string | null;
  balance: number;
  role: string;
  memoCode: string;
  chatBanned?: boolean;
  muteExpiresAt?: string | Date | null;
  chatPenaltyReason?: string | null;
  totalWagered: number;
  isAnonymous: boolean;
  hideProfileStats: boolean;
  medals: string[];
  vipLevelOverride?: string | null;
  dailyWagered: number;
  weeklyWagered: number;
  monthlyWagered: number;
}

interface AuthState {
  user: User | null;
  token: string | null;
  isAuthenticated: boolean;
  login: (user: User, token: string) => void;
  logout: () => void;
  updateBalance: (newBalance: number) => void;
  updateChatPunishment: (chatBanned: boolean, muteExpiresAt?: string | Date | null, chatPenaltyReason?: string | null) => void;
  updateUser: (data: Partial<User>) => void;
}

export const useAuthStore = create<AuthState>()(
  persist(
    (set) => ({
      user: null,
      token: null,
      isAuthenticated: false,
      login: (user, token) => set({ user, token, isAuthenticated: true }),
      logout: () => set({ user: null, token: null, isAuthenticated: false }),
      updateBalance: (newBalance) => set((state) => ({
        user: state.user ? { ...state.user, balance: newBalance } : null
      })),
      updateChatPunishment: (chatBanned, muteExpiresAt, chatPenaltyReason) => set((state) => ({
        user: state.user ? { ...state.user, chatBanned, muteExpiresAt, chatPenaltyReason } : null
      })),
      updateUser: (data) => set((state) => ({
        user: state.user ? { ...state.user, ...data } : null
      })),
    }),
    {
      name: 'storn-casino-auth',
    }
  )
);
