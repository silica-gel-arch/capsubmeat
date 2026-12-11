import { useState } from 'react';
import { useNavigate, useLocation, Link } from 'react-router';
import { Card, CardContent, CardHeader, CardTitle } from '../components/ui/card';
import { Button } from '../components/ui/button';
import { Input } from '../components/ui/input';
import { Label } from '../components/ui/label';
import { useAuth } from '../contexts/AuthContext';
import { toast } from 'sonner';
import { Store } from 'lucide-react';

export function LoginPage() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const { login } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  const from = (location.state as any)?.from?.pathname || '/';

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);

    try {
      await login(email, password);
      toast.success('로그인 성공!', {
        duration: 3000,
        action: { label: '확인', onClick: () => {} },
      });
      navigate(from, { replace: true });
    } catch (error) {
      toast.error(error instanceof Error ? error.message : '로그인에 실패했습니다', {
        duration: 3000,
        action: { label: '확인', onClick: () => {} },
      });
    } finally {
      setIsLoading(false);
    }
  };

  const handleTestLogin = (testId: string) => {
    setEmail(testId);
    setPassword('1234');
  };

  return (
    <div className="min-h-[80vh] flex items-center justify-center px-4 py-12">
      <div className="w-full max-w-md">
        {/* Logo and Title */}
        <div className="text-center mb-8">
          <div className="flex items-center justify-center gap-2 mb-4">
            <div className="bg-blue-600 rounded-full p-3">
              <Store className="size-8 text-white" />
            </div>
          </div>
          <h1 className="text-3xl font-bold mb-2">마켓에 오신 것을 환영합니다</h1>
          <p className="text-gray-600">로그인하고 다양한 서비스를 이용해보세요</p>
        </div>

        {/* Login Form */}
        <Card>
          <CardContent className="pt-6">
            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <Label htmlFor="email">아이디</Label>
                <Input
                  id="email"
                  type="text"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="아이디를 입력하세요"
                  required
                  className="mt-2"
                />
              </div>

              <div>
                <Label htmlFor="password">비밀번호</Label>
                <Input
                  id="password"
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="비밀번호를 입력하세요"
                  required
                  className="mt-2"
                />
              </div>

              <Button
                type="submit"
                className="w-full bg-blue-600 hover:bg-blue-700"
                disabled={isLoading}
              >
                {isLoading ? '로그인 중...' : '로그인'}
              </Button>
            </form>

            {/* 테스트 계정 (DB에 등록된 실제 계정) */}
            <div className="mt-6 pt-6 border-t border-gray-200">
              <p className="text-sm font-semibold text-gray-700 mb-3">
                테스트 계정으로 로그인
              </p>
              <div className="space-y-2">
                <Button
                  type="button"
                  variant="outline"
                  className="w-full justify-start text-left"
                  onClick={() => handleTestLogin('user1')}
                >
                  <div className="flex-1">
                    <div className="font-medium">김철수 (대학 인증 ✓)</div>
                    <div className="text-xs text-gray-500">
                      user1 / 1234 — 서울대학교
                    </div>
                  </div>
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  className="w-full justify-start text-left"
                  onClick={() => handleTestLogin('user3')}
                >
                  <div className="flex-1">
                    <div className="font-medium">박민수 (일반 사용자)</div>
                    <div className="text-xs text-gray-500">
                      user3 / 1234 — 대학 미인증
                    </div>
                  </div>
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  className="w-full justify-start text-left"
                  onClick={() => handleTestLogin('user2')}
                >
                  <div className="flex-1">
                    <div className="font-medium">이영희 (대학 인증 ✓)</div>
                    <div className="text-xs text-gray-500">
                      user2 / 1234 — 연세대학교
                    </div>
                  </div>
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  className="w-full justify-start text-left bg-red-50 hover:bg-red-100 border-red-200"
                  onClick={() => handleTestLogin('admin')}
                >
                  <div className="flex-1">
                    <div className="font-medium text-red-700">관리자 계정</div>
                    <div className="text-xs text-red-500">
                      admin / 1234 — 전체 시스템 권한
                    </div>
                  </div>
                </Button>
              </div>
            </div>

            {/* Additional Links */}
            <div className="mt-6 text-center text-sm text-gray-600">
              <p>
                계정이 없으신가요?{' '}
                <Link to="/register" className="text-blue-600 hover:underline font-medium">
                  회원가입
                </Link>
              </p>
            </div>
          </CardContent>
        </Card>

        {/* Info Notice */}

      </div>
    </div>
  );
}