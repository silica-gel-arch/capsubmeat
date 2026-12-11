import { useState } from 'react';
import { useNavigate, Link } from 'react-router';
import { Card, CardContent } from '../components/ui/card';
import { Button } from '../components/ui/button';
import { Input } from '../components/ui/input';
import { Label } from '../components/ui/label';
import { useAuth } from '../contexts/AuthContext';
import { toast } from 'sonner';
import { Store, UserPlus } from 'lucide-react';

export function RegisterPage() {
  const [name, setName] = useState('');
  const [userId, setUserId] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const { register } = useAuth();
  const navigate = useNavigate();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);

    // 유효성 검사
    if (name.trim().length < 2) {
      toast.error('이름은 2글자 이상 입력해주세요', {
        duration: 3000,
      });
      setIsLoading(false);
      return;
    }

    if (userId.trim().length < 4) {
      toast.error('아이디는 4글자 이상 입력해주세요', {
        duration: 3000,
      });
      setIsLoading(false);
      return;
    }

    if (password.length < 4) {
      toast.error('비밀번호는 4자리 이상 입력해주세요', {
        duration: 3000,
      });
      setIsLoading(false);
      return;
    }

    if (password !== confirmPassword) {
      toast.error('비밀번호가 일치하지 않습니다', {
        duration: 3000,
      });
      setIsLoading(false);
      return;
    }

    try {
      await register(name, userId, `${userId}@market.com`, password);
      toast.success('회원가입이 완료되었습니다!', {
        duration: 3000,
      });
      navigate('/');
    } catch (error) {
      toast.error(error instanceof Error ? error.message : '회원가입에 실패했습니다', {
        duration: 3000,
      });
    } finally {
      setIsLoading(false);
    }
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
          <h1 className="text-3xl font-bold mb-2">회원가입</h1>
          <p className="text-gray-600">마켓에 가입하고 다양한 서비스를 이용해보세요</p>
        </div>

        {/* Register Form */}
        <Card>
          <CardContent className="pt-6">
            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <Label htmlFor="name">이름</Label>
                <Input
                  id="name"
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="이름을 입력하세요"
                  required
                  className="mt-2"
                />
              </div>

              <div>
                <Label htmlFor="userId">아이디</Label>
                <Input
                  id="userId"
                  type="text"
                  value={userId}
                  onChange={(e) => setUserId(e.target.value)}
                  placeholder="아이디를 입력하세요 (4글자 이상)"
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
                  placeholder="비밀번호를 입력하세요 (4자리 이상)"
                  required
                  className="mt-2"
                />
              </div>

              <div>
                <Label htmlFor="confirmPassword">비밀번호 확인</Label>
                <Input
                  id="confirmPassword"
                  type="password"
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  placeholder="비밀번호를 다시 입력하세요"
                  required
                  className="mt-2"
                />
              </div>

              <Button
                type="submit"
                className="w-full bg-blue-600 hover:bg-blue-700"
                disabled={isLoading}
              >
                <UserPlus className="size-4 mr-2" />
                {isLoading ? '가입 중...' : '회원가입'}
              </Button>
            </form>

            {/* Additional Links */}
            <div className="mt-6 text-center text-sm text-gray-600">
              <p>
                이미 계정이 있으신가요?{' '}
                <Link to="/login" className="text-blue-600 hover:underline font-medium">
                  로그인
                </Link>
              </p>
            </div>
          </CardContent>
        </Card>

        {/* Info Notice */}
        <div className="mt-6 p-4 bg-blue-50 border border-blue-200 rounded-lg">
          <p className="text-sm text-blue-800">
            <strong>안내:</strong> 회원가입 후 대학교 인증을 완료하면 캠퍼스 전용 거래를 이용할 수 있습니다.
          </p>
        </div>
      </div>
    </div>
  );
}
