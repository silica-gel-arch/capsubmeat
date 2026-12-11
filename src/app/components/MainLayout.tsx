import { Outlet, Link, useLocation, useNavigate } from 'react-router';
import { useAuth } from '../contexts/AuthContext';
import { Button } from './ui/button';
import {
  ShoppingBag,
  MessageSquare,
  User,
  LogOut,
  GraduationCap,
  Menu,
  X,
  MessageCircle,
  HelpCircle
} from 'lucide-react';
import { useState, useEffect, useCallback } from 'react';
import { UniversityVerificationDialog } from './UniversityVerificationDialog';
import { API_BASE_URL } from '../../lib/api'; // API 주소 불러오기

const NAV_ITEMS = [
  { path: '/marketplace', label: '중고거래', icon: ShoppingBag },
  { path: '/community', label: '게시판', icon: MessageSquare },
  { path: '/chat', label: '채팅하기', icon: MessageCircle },
  { path: '/support', label: '고객지원', icon: HelpCircle },
];

export function MainLayout() {
  const { user, logout } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [verifyOpen, setVerifyOpen] = useState(false);
  
  // ✨ 안 읽은 메시지 총합을 저장하는 상태
  const [unreadCount, setUnreadCount] = useState(0);

  const isActive = (path: string) => {
    return location.pathname === path || location.pathname.startsWith(path + '/');
  };

  // ✨ 안 읽은 메시지 개수를 서버에서 가져오는 함수
  const fetchUnreadCount = useCallback(async () => {
    if (!user) {
      setUnreadCount(0);
      return;
    }
    try {
      const res = await fetch(`${API_BASE_URL}/api/chat/rooms?userId=${user.id}`);
      if (res.ok) {
        const rooms = await res.json();
        // 모든 채팅방의 안 읽은 메시지 개수를 합산
        const total = rooms.reduce((sum: number, room: any) => sum + room.unreadCount, 0);
        setUnreadCount(total);
      }
    } catch (error) {
      console.error('안 읽은 메시지 개수 조회 실패:', error);
    }
  }, [user]);

  // ✨ 컴포넌트가 렌더링될 때와 3초마다 주기적으로 알림 개수 갱신
  useEffect(() => {
    fetchUnreadCount();
    const interval = setInterval(fetchUnreadCount, 3000);
    return () => clearInterval(interval);
  }, [fetchUnreadCount]);

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <header className="bg-white border-b border-gray-200 sticky top-0 z-50">
        <div className="container mx-auto px-4">
          <div className="flex items-center justify-between h-16">
            {/* Logo */}
            <Link to="/" className="flex items-center gap-2">
              <GraduationCap className="size-8 text-blue-600" />
              <span className="text-xl font-bold text-gray-900">마켓</span>
            </Link>

            {/* Desktop Navigation */}
            <nav className="hidden md:flex items-center gap-6 lg:gap-8">
              {NAV_ITEMS.map(({ path, label, icon: Icon }) => (
                <Link
                  key={path}
                  to={path}
                  className={`flex items-center gap-2 px-1 py-2 transition-colors ${isActive(path)
                    ? 'text-gray-900 font-semibold'
                    : 'text-gray-600 hover:text-gray-900'
                    }`}
                >
                  <div className="relative">
                    <Icon className="size-5 shrink-0" />
                    {/* ✨ 채팅 메뉴이면서 안 읽은 메시지가 있을 때만 빨간 배지 표시 */}
                    {path === '/chat' && unreadCount > 0 && (
                      <span className="absolute -top-2 -right-2 flex h-4 min-w-4 items-center justify-center rounded-full bg-red-500 px-1 text-[10px] font-bold text-white ring-1 ring-white">
                        {unreadCount > 99 ? '99+' : unreadCount}
                      </span>
                    )}
                  </div>
                  <span className="text-lg text-center leading-tight break-keep">
                    {label.slice(0, 2)}<wbr />{label.slice(2)}
                  </span>
                </Link>
              ))}
            </nav>

            {/* User Actions */}
            <div className="hidden md:flex items-center gap-3">
              {user ? (
                <>
                  {!user.isUniversityVerified && (
                    <Button
                      variant="outline"
                      className="border-blue-600 text-blue-600 hover:bg-blue-50 rounded-lg h-8 px-4"
                      onClick={() => setVerifyOpen(true)}
                    >
                      대학 인증하기
                    </Button>
                  )}
                  <Link to="/profile">
                    <Button variant="ghost" size="sm" className="font-normal text-base h-9 px-3">
                      <User className="size-5 mr-2" />
                      {user.name}
                    </Button>
                  </Link>
                  <Button variant="ghost" size="sm" className="font-normal text-base h-9 px-3" onClick={() => {
                    logout();
                    navigate('/');
                  }}>
                    <LogOut className="size-5 mr-2" />
                    로그아웃
                  </Button>
                </>
              ) : (
                <Button onClick={() => navigate('/login')}>
                  로그인 / 회원가입
                </Button>
              )}
            </div>

            {/* Mobile Menu Button */}
            <button
              className="md:hidden p-2"
              onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
            >
              {mobileMenuOpen ? (
                <X className="size-6" />
              ) : (
                <div className="relative">
                  <Menu className="size-6" />
                  {/* 모바일 햄버거 메뉴 버튼 위에도 알림 점 표시 */}
                  {unreadCount > 0 && (
                    <span className="absolute 1 right-1 size-2 rounded-full bg-red-500 ring-1 ring-white"></span>
                  )}
                </div>
              )}
            </button>
          </div>

          {/* Mobile Menu */}
          {mobileMenuOpen && (
            <div className="md:hidden border-t border-gray-200 py-4">
              <nav className="flex flex-col gap-2">
                {NAV_ITEMS.map(({ path, label, icon: Icon }) => (
                  <Link
                    key={path}
                    to={path}
                    className={`flex items-center gap-2 px-3 py-2 rounded-lg ${isActive(path)
                      ? 'bg-gray-100 text-gray-900 font-semibold'
                      : 'text-gray-600'
                      }`}
                    onClick={() => setMobileMenuOpen(false)}
                  >
                    <div className="relative">
                      <Icon className="size-5" />
                      {/* ✨ 모바일 메뉴 항목에도 안 읽은 배지 표시 */}
                      {path === '/chat' && unreadCount > 0 && (
                        <span className="absolute -top-1 -right-2 flex h-4 min-w-4 items-center justify-center rounded-full bg-red-500 px-1 text-[10px] font-bold text-white">
                          {unreadCount > 99 ? '99+' : unreadCount}
                        </span>
                      )}
                    </div>
                    <span className="text-lg">{label}</span>
                  </Link>
                ))}
              </nav>
              <div className="mt-4 pt-4 border-t border-gray-200">
                {user ? (
                  <div className="flex flex-col gap-2">
                    <Link to="/profile" onClick={() => setMobileMenuOpen(false)}>
                      <Button variant="ghost" className="w-full justify-start">
                        <User className="size-4 mr-2" />
                        {user.name}
                      </Button>
                    </Link>
                    <Button
                      variant="ghost"
                      onClick={() => {
                        logout();
                        setMobileMenuOpen(false);
                        navigate('/');
                      }}
                      className="justify-start"
                    >
                      <LogOut className="size-4 mr-2" />
                      로그아웃
                    </Button>
                  </div>
                ) : (
                  <Button
                    onClick={() => navigate('/login')}
                    className="w-full"
                  >
                    로그인 / 회원가입
                  </Button>
                )}
              </div>
            </div>
          )}
        </div>
      </header>

      {/* Main Content */}
      <main>
        <Outlet />
      </main>

{/* Footer */}
      <footer className="bg-gray-900 text-gray-300 mt-16 border-t border-gray-800">
        <div className="container mx-auto px-6 pl-24 md:pl-48 py-12">
          {/* Main Footer Content */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-8 mb-10">
            
            {/* 1컬럼: 브랜드 & 학교 정보 */}
            <div className="space-y-3">
              <Link to="/" className="flex items-center gap-2">
                <GraduationCap className="size-6 text-blue-400" />
                <span className="font-bold text-lg text-white">마켓</span>
              </Link>
              <p className="text-sm text-gray-300 leading-relaxed">
                대학생 중고거래 및 커뮤니티 게시판
              </p>
              <div className="pt-2 text-xs text-gray-300 space-y-1">
                <p className="font-medium">경민대학교 컴퓨터소프트웨어학과</p>
                <p>2026학년도 캡스톤디자인 프로젝트</p>
              </div>
            </div>

            {/* 2컬럼: 팀 정보 & 이메일 */}
            <div>
              <h3 className="font-semibold text-white mb-3">팀 정보 (Team)</h3>
              <div className="space-y-2 text-sm text-gray-300">
                <p>팀명: JJJ</p>
                <p>팀원: 김주찬, 변주영</p>
                <p className="pt-1">
                  이메일: {' '}
                  <a 
                    href="mailto:kjc10539@kyungmin.ac.kr" 
                    className="underline decoration-gray-500 underline-offset-4 hover:text-white hover:decoration-white transition-colors"
                  >
                    kjc10539@kyungmin.ac.kr
                  </a>
                </p>
              </div>
            </div>

            {/* 3컬럼: 서비스 */}
            <div>
              <h3 className="font-semibold text-white mb-3">서비스</h3>
              <ul className="space-y-2 text-sm">
                <li>
                  <Link to="/marketplace" className="hover:text-white transition-colors">
                    중고거래
                  </Link>
                </li>
                <li>
                  <Link to="/community" className="hover:text-white transition-colors">
                    게시판
                  </Link>
                </li>
              </ul>
            </div>

            {/* 4컬럼: 고객지원 */}
            <div>
              <h3 className="font-semibold text-white mb-3">고객지원</h3>
              <ul className="space-y-2 text-sm">
                <li>
                  <Link to="/support/notice" className="hover:text-white transition-colors">
                    공지사항
                  </Link>
                </li>
                <li>
                  <Link to="/support/faq" className="hover:text-white transition-colors">
                    자주 묻는 질문
                  </Link>
                </li>
                <li>
                  <Link to="/support/inquiry" className="hover:text-white transition-colors">
                    문의하기
                  </Link>
                </li>
              </ul>
            </div>

          </div>

          {/* 하단 카피라이트 & 안내문구 */}
          <div className="border-t border-gray-800 pt-6 text-center text-xs text-gray-400 space-y-1 pr-20">
            <p>본 사이트는 학업 목적으로 제작된 포트폴리오용 웹사이트입니다.</p>
            <p>© 2026 마켓. All rights reserved.</p>
          </div>
        </div>
      </footer>

      {user && !user.isUniversityVerified && (
        <UniversityVerificationDialog
          open={verifyOpen}
          onOpenChange={setVerifyOpen}
        />
      )}
    </div>
  );
}