import { useAuth } from '../contexts/AuthContext';
import { Card, CardContent, CardHeader, CardTitle } from '../components/ui/card';
import { Avatar, AvatarFallback } from '../components/ui/avatar';
import { Badge } from '../components/ui/badge';
import { 
  Mail, 
  Shield,
  Activity,
  Users,
  ShoppingBag,
  MessageCircle,
  MessageCircleQuestion,
  AlertTriangle,
  TrendingUp,
  Clock
} from 'lucide-react';
import { format } from 'date-fns';
import { ko } from 'date-fns/locale';
import { useNavigate } from 'react-router';
import { useState, useEffect } from 'react';
import { API_BASE_URL } from '../../lib/api';

interface SystemLog {
  id: string;
  type: 'user' | 'trade' | 'post' | 'report' | 'login';
  message: string;
  timestamp: string;
  severity: 'info' | 'warning' | 'error';
}

const mockSystemLogs: SystemLog[] = [
  {
    id: '1',
    type: 'user',
    message: '새로운 사용자 가입: normal@gmail.com',
    timestamp: '2026-04-10T14:30:00',
    severity: 'info',
  },
  {
    id: '2',
    type: 'trade',
    message: '새로운 거래 등록: 아이폰 14 Pro',
    timestamp: '2026-04-10T14:15:00',
    severity: 'info',
  },
  {
    id: '3',
    type: 'report',
    message: '신고 접수: 부적절한 게시글 (ID: 12345)',
    timestamp: '2026-04-10T13:45:00',
    severity: 'warning',
  },
  {
    id: '4',
    type: 'post',
    message: '게시판 게시글 작성: 중간고사 꿀팁',
    timestamp: '2026-04-10T13:30:00',
    severity: 'info',
  },
  {
    id: '5',
    type: 'login',
    message: '관리자 로그인: admin@gmail.com',
    timestamp: '2026-04-10T09:00:00',
    severity: 'info',
  },
  {
    id: '6',
    type: 'trade',
    message: '거래 완료: 맥북 프로 16인치',
    timestamp: '2026-04-10T08:20:00',
    severity: 'info',
  },
  {
    id: '7',
    type: 'user',
    message: '대학 인증 완료: student@gmail.com (서울대학교)',
    timestamp: '2026-04-10T08:00:00',
    severity: 'info',
  },
  {
    id: '8',
    type: 'report',
    message: '신고 처리 완료: 스팸 게시글 삭제',
    timestamp: '2026-04-09T18:30:00',
    severity: 'info',
  },
];

export function AdminProfilePage() {
  const { user } = useAuth();
  const navigate = useNavigate();
  
  const [stats, setStats] = useState({ users: 0, posts: 0, products: 0, reports: 0 });
  const [reportsList, setReportsList] = useState<any[]>([]);
  const [systemLogs, setSystemLogs] = useState<SystemLog[]>([]);

  useEffect(() => {
    const fetchAdminData = async () => {
      try {
        const [statsRes, reportsRes, logsRes] = await Promise.all([
          fetch(`${API_BASE_URL}/api/admin/stats`),
          fetch(`${API_BASE_URL}/api/admin/reports`),
          fetch(`${API_BASE_URL}/api/admin/logs`),
        ]);
        if (statsRes.ok) {
          setStats(await statsRes.json());
        }
        if (reportsRes.ok) {
          const reportsData = await reportsRes.json();
          setReportsList(reportsData.slice(0, 5)); // 상위 5개만 표시
        }
        if (logsRes.ok) {
          setSystemLogs(await logsRes.json());
        }
      } catch (error) {
        console.error('관리자 데이터 조회 실패', error);
      }
    };
    fetchAdminData();
  }, []);

  if (!user) {
    return null;
  }

  const getLogIcon = (type: SystemLog['type']) => {
    switch (type) {
      case 'user':
        return <Users className="size-4" />;
      case 'trade':
        return <ShoppingBag className="size-4" />;
      case 'post':
        return <MessageCircle className="size-4" />;
      case 'report':
        return <AlertTriangle className="size-4" />;
      case 'login':
        return <Activity className="size-4" />;
      default:
        return <Activity className="size-4" />;
    }
  };

  const getLogColor = (severity: SystemLog['severity']) => {
    switch (severity) {
      case 'info':
        return 'bg-blue-100 text-blue-700 border-blue-200';
      case 'warning':
        return 'bg-yellow-100 text-yellow-700 border-yellow-200';
      case 'error':
        return 'bg-red-100 text-red-700 border-red-200';
      default:
        return 'bg-gray-100 text-gray-700 border-gray-200';
    }
  };

  return (
    <div className="container mx-auto px-4 py-8">
      <div className="max-w-7xl mx-auto">
        <h1 className="text-3xl font-bold mb-8">관리자 대시보드</h1>

        <div className="grid grid-cols-1 lg:grid-cols-4 gap-6">
          {/* Admin Profile Info */}
          <div className="lg:col-span-1">
            <Card>
              <CardContent className="pt-6">
                <div className="flex flex-col items-center text-center">
                  <Avatar className="size-24 mb-4">
                    <AvatarFallback className="text-2xl bg-red-100 text-red-700">
                      {user.name[0]}
                    </AvatarFallback>
                  </Avatar>
                  <h2 className="text-xl font-bold mb-2">{user.name}</h2>
                  <Badge className="bg-red-600 text-white mb-4">
                    <Shield className="size-3 mr-1" />
                    관리자
                  </Badge>
                  
                  <div className="w-full space-y-2 text-left">
                    <div className="flex items-center gap-2 text-sm text-gray-600">
                      <Mail className="size-4" />
                      <span className="truncate">{user.email}</span>
                    </div>
                    <div className="flex items-center gap-2 text-sm text-green-600">
                      <Activity className="size-4" />
                      <span>시스템 정상 작동</span>
                    </div>
                  </div>
                </div>
              </CardContent>
            </Card>

            {/* Quick Actions */}
            <Card className="mt-6">
              <CardHeader>
                <CardTitle className="text-base">빠른 작업</CardTitle>
              </CardHeader>
              <CardContent className="space-y-2">
                <button 
                  className="w-full text-left px-3 py-2 rounded-lg hover:bg-gray-100 transition-colors text-sm"
                  onClick={() => navigate('/admin/users')}
                >
                  <Users className="size-4 inline mr-2 text-blue-600" />
                  사용자 관리
                </button>
                <button 
                  className="w-full text-left px-3 py-2 rounded-lg hover:bg-gray-100 transition-colors text-sm"
                  onClick={() => navigate('/admin/reports')}
                >
                  <AlertTriangle className="size-4 inline mr-2 text-yellow-600" />
                  신고 관리
                </button>
                <button 
                  className="w-full text-left px-3 py-2 rounded-lg hover:bg-gray-100 transition-colors text-sm"
                  onClick={() => navigate('/support/notice')}
                >
                  <MessageCircle className="size-4 inline mr-2 text-purple-600" />
                  공지사항 작성
                </button>
                <button 
                  className="w-full text-left px-3 py-2 rounded-lg hover:bg-gray-100 transition-colors text-sm"
                  onClick={() => navigate('/admin/inquiries')}
                >
                  <MessageCircleQuestion className="size-4 inline mr-2 text-blue-600" />
                  문의 확인
                </button>
              </CardContent>
            </Card>
          </div>

          {/* Main Dashboard Content */}
          <div className="lg:col-span-3 space-y-6">
            {/* Statistics */}
            <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
              <Card>
                <CardContent className="pt-6">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-sm text-gray-600 mb-1">총 사용자</p>
                      <p className="text-2xl font-bold">{stats.users.toLocaleString()}</p>
                      <p className="text-xs text-green-600 mt-1">
                        <TrendingUp className="size-3 inline" /> +12% 이번달
                      </p>
                    </div>
                    <div className="bg-blue-100 rounded-full p-3">
                      <Users className="size-6 text-blue-600" />
                    </div>
                  </div>
                </CardContent>
              </Card>

              <Card>
                <CardContent className="pt-6">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-sm text-gray-600 mb-1">총 거래</p>
                      <p className="text-2xl font-bold">{stats.products.toLocaleString()}</p>
                      <p className="text-xs text-green-600 mt-1">
                        <TrendingUp className="size-3 inline" /> +8% 이번달
                      </p>
                    </div>
                    <div className="bg-green-100 rounded-full p-3">
                      <ShoppingBag className="size-6 text-green-600" />
                    </div>
                  </div>
                </CardContent>
              </Card>

              <Card>
                <CardContent className="pt-6">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-sm text-gray-600 mb-1">총 게시글</p>
                      <p className="text-2xl font-bold">{stats.posts.toLocaleString()}</p>
                      <p className="text-xs text-green-600 mt-1">
                        <TrendingUp className="size-3 inline" /> +15% 이번달
                      </p>
                    </div>
                    <div className="bg-purple-100 rounded-full p-3">
                      <MessageCircle className="size-6 text-purple-600" />
                    </div>
                  </div>
                </CardContent>
              </Card>

              <Card>
                <CardContent className="pt-6">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-sm text-gray-600 mb-1">신고 건수</p>
                      <p className="text-2xl font-bold">{stats.reports.toLocaleString()}</p>
                      <p className="text-xs text-yellow-600 mt-1">
                        <Clock className="size-3 inline" /> {stats.reports}건 대기중
                      </p>
                    </div>
                    <div className="bg-yellow-100 rounded-full p-3">
                      <AlertTriangle className="size-6 text-yellow-600" />
                    </div>
                  </div>
                </CardContent>
              </Card>
            </div>

            {/* System Logs */}
            <Card>
              <CardHeader>
                <CardTitle>시스템 로그</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-3">
                  {(systemLogs.length > 0 ? systemLogs : mockSystemLogs).map((log) => (
                    <div
                      key={log.id}
                      className={`flex items-start gap-3 p-3 rounded-lg border ${getLogColor(log.severity)}`}
                    >
                      <div className="mt-0.5">
                        {getLogIcon(log.type)}
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="text-sm font-medium">{log.message}</p>
                        <p className="text-xs opacity-75 mt-1">
                          {format(new Date(log.timestamp), 'yyyy년 MM월 dd일 HH:mm', { locale: ko })}
                        </p>
                      </div>
                      <Badge variant="outline" className="text-xs shrink-0">
                        {log.type}
                      </Badge>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>

            {/* Recent Reports */}
            <Card>
              <CardHeader>
                <CardTitle>최근 신고 내역</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-3">
                  {reportsList.length > 0 ? reportsList.map((report, index) => (
                    <div
                      key={index}
                      className="flex items-center justify-between p-3 border rounded-lg hover:bg-gray-50 cursor-pointer transition-colors"
                      onClick={() => navigate('/admin/reports')}
                    >
                      <div className="flex items-center gap-3">
                        <div className="bg-red-100 rounded-full p-2">
                          <AlertTriangle className="size-4 text-red-600" />
                        </div>
                        <div>
                          <p className="font-medium text-sm">{report.type} 관련 신고</p>
                          <p className="text-xs text-gray-500">신고자: {report.reporterName} | {format(new Date(report.createdAt), 'yyyy.MM.dd HH:mm')}</p>
                        </div>
                      </div>
                      <Badge className={report.status === 'PENDING' ? 'bg-yellow-100 text-yellow-700' : 'bg-green-100 text-green-700'}>
                        {report.status === 'PENDING' ? '대기중' : '처리완료'}
                      </Badge>
                    </div>
                  )) : (
                    <p className="text-center text-gray-500 py-4">최근 신고 내역이 없습니다.</p>
                  )}
                </div>
              </CardContent>
            </Card>
          </div>
        </div>
      </div>
    </div>
  );
}
