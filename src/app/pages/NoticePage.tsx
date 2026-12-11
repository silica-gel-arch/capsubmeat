import { Card, CardContent, CardHeader, CardTitle } from '../components/ui/card';
import { Badge } from '../components/ui/badge';
import { Button } from '../components/ui/button';
import { Bell, Plus, Trash2 } from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import { useState, useEffect, useCallback } from 'react';
import { CreateNoticeDialog } from '../components/CreateNoticeDialog';
import { API_BASE_URL } from '../../lib/api';
import { toast } from 'sonner';

interface Notice {
  id: string;
  title: string;
  date: string;
  isImportant: boolean;
  content: string;
}

export function NoticePage() {
  const { user } = useAuth();
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [notices, setNotices] = useState<Notice[]>([]);
  const [loading, setLoading] = useState(true);

  const fetchNotices = useCallback(async () => {
    try {
      const response = await fetch(`${API_BASE_URL}/api/notices`);
      if (response.ok) {
        const data = await response.json();
        setNotices(
          data.map((n: any) => ({
            id: n.id,
            title: n.title,
            content: n.content,
            isImportant: Boolean(n.isImportant),
            date: new Date(n.createdAt).toLocaleDateString('ko-KR', {
              year: 'numeric',
              month: '2-digit',
              day: '2-digit',
            }),
          }))
        );
      }
    } catch (error) {
      console.error('공지사항 조회 실패:', error);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchNotices();
  }, [fetchNotices]);

  const handleDeleteNotice = async (noticeId: string) => {
    if (!window.confirm('공지사항을 삭제하시겠습니까?')) return;
    try {
      const res = await fetch(`${API_BASE_URL}/api/notices/${noticeId}`, { method: 'DELETE' });
      if (!res.ok) throw new Error('삭제 실패');
      setNotices((prev) => prev.filter((n) => n.id !== noticeId));
      toast.success('공지사항이 삭제되었습니다');
    } catch {
      toast.error('공지사항 삭제 중 오류가 발생했습니다');
    }
  };

  return (
    <div className="container mx-auto px-4 py-8">
      <div className="max-w-4xl mx-auto">
        <div className="flex items-center gap-3 mb-8">
          <div className="bg-blue-100 rounded-full p-3">
            <Bell className="size-6 text-blue-600" />
          </div>
          <div>
            <h1 className="text-3xl font-bold">공지사항</h1>
            <p className="text-gray-600 mt-1">마켓의 새로운 소식을 확인하세요</p>
          </div>
        </div>

        {user && user.role === 'admin' && (
          <div className="mb-4">
            <Button
              className="bg-blue-500 text-white"
              onClick={() => setIsDialogOpen(true)}
            >
              <Plus className="size-4 mr-2" />
              공지사항 추가
            </Button>
          </div>
        )}

        <div className="space-y-4">
          {loading ? (
            <div className="text-center py-12 text-gray-500">공지사항을 불러오는 중입니다...</div>
          ) : notices.length === 0 ? (
            <Card>
              <CardContent className="py-12 text-center text-gray-500">
                등록된 공지사항이 없습니다.
              </CardContent>
            </Card>
          ) : (
            notices.map((notice) => (
              <Card key={notice.id} className="hover:shadow-lg transition-shadow">
                <CardHeader>
                  <div className="flex items-start justify-between gap-4">
                    <div className="flex-1">
                      <div className="flex items-center gap-2 mb-2">
                        {notice.isImportant && (
                          <Badge className="bg-red-500 text-white">중요</Badge>
                        )}
                        <span className="text-sm text-gray-500">{notice.date}</span>
                      </div>
                      <CardTitle className="text-xl">{notice.title}</CardTitle>
                    </div>
                    {user?.role === 'admin' && (
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => handleDeleteNotice(notice.id)}
                        className="text-gray-400 hover:text-red-600"
                      >
                        <Trash2 className="size-4" />
                      </Button>
                    )}
                  </div>
                </CardHeader>
                <CardContent>
                  <p className="text-gray-700 whitespace-pre-wrap">{notice.content}</p>
                </CardContent>
              </Card>
            ))
          )}
        </div>

        <CreateNoticeDialog
          isOpen={isDialogOpen}
          onClose={() => setIsDialogOpen(false)}
          onCreated={fetchNotices}
        />
      </div>
    </div>
  );
}