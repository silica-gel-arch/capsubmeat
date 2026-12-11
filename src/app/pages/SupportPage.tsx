import { useState } from 'react';
import { Link, useNavigate } from 'react-router';
import { useAuth } from '../contexts/AuthContext';
import { Card, CardContent } from '../components/ui/card';
import { Button } from '../components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from '../components/ui/dialog';
import { Bell, HelpCircle, MessageCircleQuestion, LogIn } from 'lucide-react';

export function SupportPage() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [showLoginDialog, setShowLoginDialog] = useState(false);

  const supportCategories = [
    {
      id: 'notice',
      title: '공지사항',
      description: '마켓의 새로운 소식과 중요한 안내사항을 확인하세요',
      icon: Bell,
      color: 'bg-blue-100 text-blue-600',
      path: '/support/notice',
    },
    {
      id: 'faq',
      title: '자주 묻는 질문',
      description: '궁금하신 내용을 빠르게 찾아보세요',
      icon: HelpCircle,
      color: 'bg-green-100 text-green-600',
      path: '/support/faq',
    },
    {
      id: 'inquiry',
      title: '문의하기',
      description: '1:1 문의를 통해 상세한 답변을 받아보세요',
      icon: MessageCircleQuestion,
      color: 'bg-purple-100 text-purple-600',
      path: '/support/inquiry',
      requiresAuth: true,
    },
  ];

  const handleCategoryClick = (category: typeof supportCategories[0], e: React.MouseEvent) => {
    if (category.requiresAuth && !user) {
      e.preventDefault();
      setShowLoginDialog(true);
      return;
    }
  };

  return (
    <div className="container mx-auto px-4 py-8">
      <div className="max-w-5xl mx-auto">
        <div className="text-center mb-12">
          <h1 className="text-4xl font-bold mb-4">고객지원</h1>
          <p className="text-xl text-gray-600">
            무엇을 도와드릴까요?
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {supportCategories.map((category) => {
            const IconComponent = category.icon;
            return (
              <Link
                key={category.id}
                to={category.path}
                onClick={(e) => handleCategoryClick(category, e)}
              >
                <Card className="h-full hover:shadow-xl transition-all cursor-pointer border-2 hover:border-blue-200">
                  <CardContent className="pt-8 pb-8 text-center">
                    <div className={`${category.color} rounded-full size-16 flex items-center justify-center mx-auto mb-4`}>
                      <IconComponent className="size-8" />
                    </div>
                    <h3 className="text-xl font-bold mb-2">{category.title}</h3>
                    <p className="text-gray-600 text-sm">
                      {category.description}
                    </p>
                  </CardContent>
                </Card>
              </Link>
            );
          })}
        </div>

        <Card className="mt-12 bg-blue-50 border-blue-200">
          <CardContent className="pt-6">
            <h3 className="font-semibold text-lg mb-3 text-center">운영 시간 안내</h3>
            <div className="text-center text-gray-700 space-y-1">
              <p><strong>평일:</strong> 09:00 - 18:00</p>
              <p><strong>주말 및 공휴일:</strong> 휴무</p>
              <p className="text-sm text-gray-600 mt-3">
                이메일 문의: support@market.com
              </p>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Login Required Dialog */}
      <Dialog open={showLoginDialog} onOpenChange={setShowLoginDialog}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle className="text-center text-xl">
              로그인이 필요합니다
            </DialogTitle>
            <DialogDescription className="text-center">
              문의하기 기능을 이용하려면 로그인이 필요합니다.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter className="flex sm:justify-center gap-2 mt-2">
            <Button
              variant="outline"
              onClick={() => setShowLoginDialog(false)}
            >
              취소
            </Button>
            <Button
              onClick={() => {
                setShowLoginDialog(false);
                navigate('/login');
              }}
              className="gap-2"
            >
              <LogIn className="size-4" />
              로그인
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}