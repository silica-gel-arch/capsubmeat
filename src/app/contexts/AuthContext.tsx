import { createContext, useContext, useState, ReactNode, useEffect } from 'react';
import { toast } from 'sonner';
import { API_BASE_URL } from '../../lib/api';
import { getStoredUsers, saveStoredUsers } from '../data/mockData';

interface User {
  id: string;
  name: string;
  email: string;
  university?: string;
  isUniversityVerified: boolean;
  avatar?: string;
  role?: 'admin' | 'user';
}

interface AuthContextType {
  user: User | null;
  login: (loginId: string, password: string) => Promise<void>;
  logout: () => void;
  register: (name: string, loginId: string, email: string, password: string) => Promise<void>;
  verifyUniversity: (university: string, studentId: string) => Promise<void>;
  updateUser: (data: Partial<User>) => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);

  // 마운트 시 localStorage에서 사용자 정보 복원 및 DB 최신 정보 동기화
  useEffect(() => {
    let active = true;
    const restoreSession = async () => {
      try {
        const savedUser = localStorage.getItem('user');
        if (!savedUser) return;
        const parsedUser = JSON.parse(savedUser);
        if (active) setUser(parsedUser);

        // 서버와 동기화하여 DB 실제 사용자 정보 유지 (유효하지 않은 mock ID 정리)
        const res = await fetch(`${API_BASE_URL}/api/users/${parsedUser.id}/profile`);
        if (!active) return;
        if (res.ok) {
          const freshUser = await res.json();
          if (freshUser.status === 'SUSPENDED') {
            setUser(null);
            localStorage.removeItem('user');
            return;
          }
          const synced: User = {
            id: freshUser.id,
            name: freshUser.name,
            email: freshUser.email || parsedUser.email,
            university: freshUser.university,
            isUniversityVerified: Boolean(freshUser.isUniversityVerified),
            avatar: freshUser.avatar,
            role: freshUser.role || parsedUser.role || 'user',
          };
          setUser(synced);
          localStorage.setItem('user', JSON.stringify(synced));
        } else if (res.status === 404) {
          setUser(null);
          localStorage.removeItem('user');
        }
      } catch (error) {
        console.error('사용자 세션 복원/동기화 실패:', error);
      }
    };
    restoreSession();
    return () => {
      active = false;
    };
  }, []);

  // 로그인 — DB API 호출 및 정지 계정 차단
  const login = async (loginId: string, password: string) => {
    try {
      const response = await fetch(`${API_BASE_URL}/api/auth/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ loginId, password }),
      });

      const data = await response.json();

      if (!response.ok) {
        if (response.status === 403 || data.error?.includes('정지')) {
          toast.error('정지된 계정입니다.', {
            duration: 3000,
            action: { label: '확인', onClick: () => {} },
          });
          throw new Error('정지된 계정입니다.');
        }
        throw new Error(data.error || '로그인에 실패했습니다');
      }

      if (data.status === 'SUSPENDED' || data.status === 'suspended') {
        toast.error('정지된 계정입니다.', {
          duration: 3000,
          action: { label: '확인', onClick: () => {} },
        });
        throw new Error('정지된 계정입니다.');
      }

      setUser(data);
      localStorage.setItem('user', JSON.stringify(data));
    } catch (err: any) {
      const isNetworkError =
        err instanceof TypeError ||
        err?.message?.includes('Failed to fetch') ||
        err?.message?.includes('NetworkError');

      if (!isNetworkError) {
        throw err;
      }

      // 오프라인/서버 미가동 환경 fallback 로그인
      const storedUsers = getStoredUsers();
      const targetUser = storedUsers.find(
        (u) => u.loginId === loginId || u.email === loginId || u.id === loginId
      );
      if (targetUser && (targetUser.status === 'suspended' || (targetUser.status as any) === 'banned')) {
        toast.error('정지된 계정입니다.');
        throw new Error('정지된 계정입니다.');
      }
      if (targetUser && password === '1234') {
        const mockLoggedUser: User = {
          id: targetUser.id,
          name: targetUser.name,
          email: targetUser.email,
          role: targetUser.role,
          isUniversityVerified: true,
          avatar: targetUser.profileImageUrl,
        };
        setUser(mockLoggedUser);
        localStorage.setItem('user', JSON.stringify(mockLoggedUser));
        return;
      }

      throw err;
    }
  };

  const logout = () => {
    setUser(null);
    localStorage.removeItem('user');
    toast.success('로그아웃 되었습니다', {
      duration: 3000,
      action: { label: '확인', onClick: () => {} },
    });
  };

  // 회원가입 — DB API 호출
  const register = async (name: string, loginId: string, email: string, password: string) => {
    const response = await fetch(`${API_BASE_URL}/api/auth/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name, loginId, email, password }),
    });

    const data = await response.json();

    if (!response.ok) {
      throw new Error(data.error || '회원가입에 실패했습니다');
    }

    setUser(data);
    localStorage.setItem('user', JSON.stringify(data));
  };

  const verifyUniversity = async (university: string, studentId: string) => {
    if (!user) return;
    
    try {
      const response = await fetch(`${API_BASE_URL}/api/users/${user.id}/verify`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ university, studentId }),
      });
      
      if (!response.ok) {
        throw new Error('학교 인증에 실패했습니다');
      }
      
      const updatedUser = {
        ...user,
        university,
        isUniversityVerified: true,
      };
      setUser(updatedUser);
      localStorage.setItem('user', JSON.stringify(updatedUser));
    } catch (error) {
      throw error;
    }
  };

  const updateUser = async (data: Partial<User>) => {
    if (!user) return;

    try {
      const response = await fetch(`${API_BASE_URL}/api/users/${user.id}/profile`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(data),
      });

      const resData = await response.json();

      if (!response.ok) {
        throw new Error(resData.error || '프로필 수정에 실패했습니다.');
      }

      const updatedUser: User = {
        ...user,
        ...data,
        name: resData.name ?? (data.name ?? user.name),
        avatar: resData.avatar ?? (data.avatar ?? user.avatar),
        university: resData.university ?? (data.university ?? user.university),
      };

      setUser(updatedUser);
      localStorage.setItem('user', JSON.stringify(updatedUser));

      // mockData/localStorage 동기화 (오프라인/admin_users 대비)
      try {
        const storedUsers = getStoredUsers();
        const updatedStoredUsers = storedUsers.map((u) =>
          u.id === String(user.id) || u.loginId === user.id
            ? { ...u, name: updatedUser.name, profileImageUrl: updatedUser.avatar || u.profileImageUrl }
            : u
        );
        saveStoredUsers(updatedStoredUsers);
      } catch (e) {
        console.warn('mockData 동기화 실패', e);
      }

      toast.success('프로필이 업데이트되었습니다.', { duration: 3000 });
    } catch (error: any) {
      // 서버 미가동(Failed to fetch) 환경 fallback 지원
      if (
        error.message?.includes('Failed to fetch') ||
        error.message?.includes('NetworkError') ||
        error.name === 'TypeError'
      ) {
        const updatedUser: User = { ...user, ...data };
        setUser(updatedUser);
        localStorage.setItem('user', JSON.stringify(updatedUser));

        try {
          const storedUsers = getStoredUsers();
          const updatedStoredUsers = storedUsers.map((u) =>
            u.id === String(user.id) || u.loginId === user.id
              ? { ...u, name: updatedUser.name, profileImageUrl: updatedUser.avatar || u.profileImageUrl }
              : u
          );
          saveStoredUsers(updatedStoredUsers);
        } catch (e) {
          console.warn('mockData 동기화 실패', e);
        }

        toast.success('프로필이 업데이트되었습니다.', { duration: 3000 });
        return;
      }

      toast.error(error.message || '프로필 업데이트 중 오류가 발생했습니다.');
      throw error;
    }
  };

  return (
    <AuthContext.Provider value={{ user, login, logout, register, verifyUniversity, updateUser }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
}