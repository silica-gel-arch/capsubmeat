import { useState, useEffect } from 'react';
import { useAuth } from '../contexts/AuthContext';
import { useNavigate } from 'react-router';
import { Card, CardContent, CardHeader, CardTitle } from '../components/ui/card';
import { Button } from '../components/ui/button';
import { Label } from '../components/ui/label';
import { Input } from '../components/ui/input';
import { ArrowLeft, Bell, Key, LogOut, UserX, Lock } from 'lucide-react';
import { toast } from 'sonner';
import { API_BASE_URL } from '../../lib/api';

export function SettingsPage() {
  const { user, logout, updateUser } = useAuth();
  const navigate = useNavigate();

  const [name, setName] = useState('');
  const [isSaving, setIsSaving] = useState(false);
  const [pushEnabled, setPushEnabled] = useState(true);
  const [emailEnabled, setEmailEnabled] = useState(true);

  // Password change state
  const [isChangingPassword, setIsChangingPassword] = useState(false);
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmNewPassword, setConfirmNewPassword] = useState('');

  useEffect(() => {
    if (!user) {
      navigate('/login');
    } else {
      setName(user.name);
    }
  }, [user, navigate]);

  if (!user) return null;

  const handleSaveProfile = async () => {
    const trimmedName = name.trim();
    if (trimmedName === '') {
      toast.error('이름을 입력해주세요.');
      return;
    }
    if (trimmedName === user.name) {
      toast.info('변경된 내용이 없습니다.');
      return;
    }
    if (updateUser) {
      try {
        setIsSaving(true);
        await updateUser({ name: trimmedName });
      } catch (error) {
        // toast는 updateUser 내부에서 처리됨
      } finally {
        setIsSaving(false);
      }
    }
  };

  const handleLogout = () => {
    logout();
    navigate('/');
  };

  const handleDeleteAccount = async () => {
    if (!window.confirm('정말 계정을 탈퇴하시겠습니까? 이 작업은 되돌릴 수 없습니다.')) return;
    try {
      const response = await fetch(`${API_BASE_URL}/api/users/${user.id}`, {
        method: 'DELETE',
      });
      const data = await response.json();
      if (!response.ok) {
        throw new Error(data.error || '회원 탈퇴에 실패했습니다.');
      }
      logout();
      toast.success('계정이 성공적으로 탈퇴되었습니다.');
      navigate('/');
    } catch (error) {
      toast.error(error instanceof Error ? error.message : '회원 탈퇴 중 오류가 발생했습니다.');
    }
  };

  const handlePasswordChange = async () => {
    if (!currentPassword) {
      toast.error('현재 비밀번호를 입력해주세요.');
      return;
    }
    if (!newPassword || !confirmNewPassword) {
      toast.error('새 비밀번호를 모두 입력해주세요.');
      return;
    }
    if (newPassword !== confirmNewPassword) {
      toast.error('새 비밀번호가 일치하지 않습니다.');
      return;
    }

    try {
      const response = await fetch(`${API_BASE_URL}/api/auth/password`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          userId: user?.id,
          currentPassword,
          newPassword,
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || '비밀번호 변경에 실패했습니다.');
      }

      toast.success('비밀번호가 성공적으로 변경되었습니다.');
      setIsChangingPassword(false);
      setCurrentPassword('');
      setNewPassword('');
      setConfirmNewPassword('');
    } catch (error) {
      toast.error(error instanceof Error ? error.message : '비밀번호 변경 중 오류가 발생했습니다.');
    }
  };

  return (
    <div className="container mx-auto px-4 py-8">
      <div className="max-w-2xl mx-auto">
        <Button variant="ghost" className="mb-4 -ml-2" onClick={() => navigate('/profile')}>
          <ArrowLeft className="size-4 mr-2" />
          프로필로 돌아가기
        </Button>
        <h1 className="text-3xl font-bold mb-8">설정</h1>

        <div className="space-y-6">
          {/* Profile Settings */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Key className="size-5" />
                계정 정보 수정
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div>
                <Label htmlFor="email">이메일 (변경 불가)</Label>
                <Input id="email" value={user.email} disabled className="mt-1 bg-gray-50 text-gray-500" />
              </div>
              <div>
                <Label htmlFor="name">이름 (닉네임)</Label>
                <div className="flex gap-2 mt-1">
                  <Input 
                    id="name" 
                    value={name} 
                    onChange={(e) => setName(e.target.value)} 
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') {
                        handleSaveProfile();
                      }
                    }}
                    placeholder="이름을 입력하세요" 
                    disabled={isSaving}
                  />
                  <Button 
                    onClick={handleSaveProfile} 
                    disabled={isSaving} 
                    className="bg-blue-600 hover:bg-blue-700 min-w-[70px]"
                  >
                    {isSaving ? '저장 중...' : '저장'}
                  </Button>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Password Settings */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Lock className="size-5" />
                비밀번호 변경
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              {!isChangingPassword ? (
                <Button variant="outline" onClick={() => setIsChangingPassword(true)}>
                  비밀번호 변경하기
                </Button>
              ) : (
                <div className="space-y-4 max-w-sm">
                  <div>
                    <Label htmlFor="current-password">현재 비밀번호</Label>
                    <Input 
                      id="current-password" 
                      type="password" 
                      value={currentPassword} 
                      onChange={(e) => setCurrentPassword(e.target.value)} 
                      className="mt-1" 
                    />
                  </div>
                  <div>
                    <Label htmlFor="new-password">새 비밀번호</Label>
                    <Input 
                      id="new-password" 
                      type="password" 
                      value={newPassword} 
                      onChange={(e) => setNewPassword(e.target.value)} 
                      className="mt-1" 
                    />
                  </div>
                  <div>
                    <Label htmlFor="confirm-new-password">새 비밀번호 확인</Label>
                    <Input 
                      id="confirm-new-password" 
                      type="password" 
                      value={confirmNewPassword} 
                      onChange={(e) => setConfirmNewPassword(e.target.value)} 
                      className="mt-1" 
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') {
                          handlePasswordChange();
                        }
                      }}
                    />
                  </div>
                  <div className="flex gap-2 pt-2">
                    <Button onClick={handlePasswordChange} className="bg-blue-600 hover:bg-blue-700">변경 완료</Button>
                    <Button variant="outline" onClick={() => {
                      setIsChangingPassword(false);
                      setCurrentPassword('');
                      setNewPassword('');
                      setConfirmNewPassword('');
                    }}>취소</Button>
                  </div>
                </div>
              )}
            </CardContent>
          </Card>

          {/* Notification Settings */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Bell className="size-5" />
                알림 설정
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="flex items-center justify-between">
                <div>
                  <h4 className="font-medium text-gray-900">푸시 알림</h4>
                  <p className="text-sm text-gray-500">새로운 메시지나 거래 내역을 기기 알림으로 받습니다.</p>
                </div>
                <button 
                  className={`w-11 h-6 rounded-full transition-colors relative focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2 ${pushEnabled ? 'bg-blue-600' : 'bg-gray-200'}`}
                  onClick={() => {
                    setPushEnabled(!pushEnabled);
                    toast.success(`푸시 알림이 ${!pushEnabled ? '켜졌습니다' : '꺼졌습니다'}.`);
                  }}
                >
                  <div className={`w-4 h-4 bg-white rounded-full absolute top-1 transition-all ${pushEnabled ? 'left-6' : 'left-1'}`} />
                </button>
              </div>
              <div className="flex items-center justify-between pt-4 border-t border-gray-100">
                <div>
                  <h4 className="font-medium text-gray-900">이메일 알림</h4>
                  <p className="text-sm text-gray-500">중요한 공지 및 계정 활동을 이메일로 받습니다.</p>
                </div>
                <button 
                  className={`w-11 h-6 rounded-full transition-colors relative focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2 ${emailEnabled ? 'bg-blue-600' : 'bg-gray-200'}`}
                  onClick={() => {
                    setEmailEnabled(!emailEnabled);
                    toast.success(`이메일 알림이 ${!emailEnabled ? '켜졌습니다' : '꺼졌습니다'}.`);
                  }}
                >
                  <div className={`w-4 h-4 bg-white rounded-full absolute top-1 transition-all ${emailEnabled ? 'left-6' : 'left-1'}`} />
                </button>
              </div>
            </CardContent>
          </Card>

          {/* Danger Zone */}
          <Card className="border-red-100 bg-red-50/50">
            <CardContent className="pt-6 space-y-4">
              <div className="flex flex-col sm:flex-row gap-3">
                <Button variant="outline" className="flex-1 border-gray-300 text-gray-700 hover:bg-gray-100" onClick={handleLogout}>
                  <LogOut className="size-4 mr-2" />
                  로그아웃
                </Button>
                <Button variant="destructive" className="flex-1 bg-red-600 hover:bg-red-700" onClick={handleDeleteAccount}>
                  <UserX className="size-4 mr-2" />
                  회원 탈퇴
                </Button>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
