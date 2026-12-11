import { useState, useEffect } from 'react';
import { useParams, useNavigate, Link } from 'react-router';
import { useAuth } from '../contexts/AuthContext';
import { Button } from '../components/ui/button';
import { Card, CardContent } from '../components/ui/card';
import { Badge } from '../components/ui/badge';
import { Textarea } from '../components/ui/textarea';
import {
  ArrowLeft,
  Eye,
  Heart,
  MessageCircle,
  GraduationCap,
  Trash2,
  Edit,
  Flag,
} from 'lucide-react';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from '../components/ui/dialog';
import { formatDistanceToNow } from 'date-fns';
import { ko } from 'date-fns/locale';
import { toast } from 'sonner';
import { API_BASE_URL } from '../../lib/api';
import { CommunityPost, Comment } from '../data/mockData';

export function CommunityPostDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { user } = useAuth();
  const [post, setPost] = useState<CommunityPost | null>(null);
  const [comments, setComments] = useState<Comment[]>([]);
  const [newComment, setNewComment] = useState('');
  const [likedPost, setLikedPost] = useState(false);
  const [likedComments, setLikedComments] = useState<Set<string>>(new Set());
  const [postLikes, setPostLikes] = useState(0);
  const [postViews, setPostViews] = useState(0);
  const [loading, setLoading] = useState(true);
  const [reportOpen, setReportOpen] = useState(false);
  const [reportReason, setReportReason] = useState('');

  // 게시글/댓글 로딩 + 조회수 증가 (id가 바뀔 때만 실행)
  useEffect(() => {
    const fetchData = async () => {
      setLoading(true);
      try {
        const commentsUrl = user
          ? `${API_BASE_URL}/api/posts/${id}/comments?userId=${user.id}`
          : `${API_BASE_URL}/api/posts/${id}/comments`;

        const [postRes, commentsRes] = await Promise.all([
          fetch(`${API_BASE_URL}/api/posts/${id}`),
          fetch(commentsUrl),
        ]);

        if (postRes.ok) {
          const postData = await postRes.json();
          setPost(postData);
          setPostLikes(postData.likes);
          setPostViews(postData.views);
        }
        if (commentsRes.ok) {
          const commentsData = await commentsRes.json();
          setComments(commentsData);
          const likedSet = new Set<string>(
            commentsData.filter((c: any) => c.isLiked).map((c: any) => String(c.id))
          );
          setLikedComments(likedSet);
        }

        // 조회수 1회 증가 (user 상태와 무관하게 id 기준으로만 실행)
        const viewRes = await fetch(`${API_BASE_URL}/api/posts/${id}/views`, { method: 'PATCH' });
        if (viewRes.ok) {
          const viewData = await viewRes.json();
          setPostViews(viewData.views);
        }
      } catch (error) {
        console.error('게시글 상세를 불러오는 중 에러 발생:', error);
      } finally {
        setLoading(false);
      }
    };
    fetchData();
  }, [id]);

  // 좋아요 여부는 user가 바뀔 때만 별도로 확인
  useEffect(() => {
    if (!user || !id) return;
    const fetchLikeStatus = async () => {
      try {
        const likeRes = await fetch(`${API_BASE_URL}/api/posts/${id}/like?userId=${user.id}`);
        if (likeRes.ok) {
          const likeData = await likeRes.json();
          setLikedPost(likeData.isLiked);
        }
      } catch (error) {
        console.error('좋아요 상태 조회 실패:', error);
      }
    };
    fetchLikeStatus();
  }, [id, user]);

  if (loading) {
    return <div className="py-20 text-center text-gray-500">게시글을 불러오는 중입니다...</div>;
  }

  const handleLikePost = async () => {
    if (!user) {
      toast.error('로그인이 필요합니다');
      return;
    }

    try {
      const response = await fetch(`${API_BASE_URL}/api/posts/${id}/like`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ userId: user.id }),
      });

      if (response.ok) {
        const data = await response.json();
        setLikedPost(data.isLiked);
        setPostLikes(data.likeCount);
        toast.success(data.isLiked ? '좋아요!' : '좋아요가 취소되었습니다');
      }
    } catch (error) {
      toast.error('좋아요 처리 중 오류가 발생했습니다.');
    }
  };

  const handleLikeComment = async (commentId: string) => {
    if (!user) {
      toast.error('로그인이 필요합니다');
      return;
    }
    try {
      const response = await fetch(`${API_BASE_URL}/api/comments/${commentId}/like`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ userId: user.id }),
      });
      if (response.ok) {
        const data = await response.json();
        setLikedComments((prev) => {
          const next = new Set(prev);
          if (data.isLiked) next.add(commentId);
          else next.delete(commentId);
          return next;
        });
        setComments((prev) =>
          prev.map((c) => (c.id === commentId ? { ...c, likes: data.likeCount } : c))
        );
      }
    } catch (error) {
      toast.error('댓글 좋아요 처리 중 오류가 발생했습니다.');
    }
  };

  const handleDeleteComment = async (commentId: string) => {
    if (!user) return;
    if (!window.confirm('댓글을 삭제하시겠습니까?')) return;
    try {
      const response = await fetch(`${API_BASE_URL}/api/comments/${commentId}`, {
        method: 'DELETE',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ userId: user.id }),
      });
      if (!response.ok) {
        const data = await response.json();
        throw new Error(data.error || '댓글 삭제에 실패했습니다');
      }
      setComments((prev) => prev.filter((c) => c.id !== commentId));
      toast.success('댓글이 삭제되었습니다');
    } catch (error) {
      toast.error(error instanceof Error ? error.message : '댓글 삭제 중 오류가 발생했습니다');
    }
  };

  const handleReportPost = async () => {
    if (!user || !post) {
      toast.error('로그인이 필요합니다');
      return;
    }
    if (!reportReason.trim()) {
      toast.error('신고 사유를 입력해주세요');
      return;
    }
    try {
      const response = await fetch(`${API_BASE_URL}/api/reports`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          reporterId: user.id,
          reportedUserId: post.author.id,
          postId: post.id,
          reason: reportReason.trim(),
        }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || '신고 접수에 실패했습니다');
      toast.success('신고가 접수되었습니다');
      setReportReason('');
      setReportOpen(false);
    } catch (error) {
      toast.error(error instanceof Error ? error.message : '신고 접수 중 오류가 발생했습니다');
    }
  };

  const handleSubmitComment = async () => {
    if (!user) {
      toast.error('로그인이 필요합니다');
      return;
    }
    if (!newComment.trim()) {
      toast.error('댓글 내용을 입력해주세요');
      return;
    }

    try {
      const response = await fetch(`${API_BASE_URL}/api/posts/${id}/comments`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          userId: user.id,
          content: newComment.trim(),
        }),
      });

      if (!response.ok) {
        const data = await response.json();
        throw new Error(data.error || '댓글 작성에 실패했습니다');
      }

      const savedComment = await response.json();
      setComments([...comments, savedComment]);
      setNewComment('');
      toast.success('댓글이 작성되었습니다');
    } catch (error) {
      toast.error(error instanceof Error ? error.message : '댓글 작성 중 오류가 발생했습니다');
    }
  };

  const handleDeletePost = async () => {
    if (!user || !post) return;
    if (!window.confirm('게시글을 삭제하시겠습니까?')) return;

    try {
      const res = await fetch(`${API_BASE_URL}/api/posts/${id}`, {
        method: 'DELETE',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ userId: user.id }),
      });

      if (!res.ok) {
        const data = await res.json();
        throw new Error(data.error || '게시글 삭제에 실패했습니다');
      }

      toast.success('게시글이 삭제되었습니다');
      navigate('/community');
    } catch (error) {
      toast.error(error instanceof Error ? error.message : '게시글 삭제 중 오류가 발생했습니다');
    }
  };

  const handleEditPost = () => {
    navigate(`/community/edit/${id}`);
  };

  if (!post) {
    return (
      <div className="container mx-auto px-4 py-8">
        <div className="text-center py-16">
          <p className="text-gray-500">게시글을 찾을 수 없습니다</p>
          <Button onClick={() => navigate('/community')} className="mt-4">
            목록으로 돌아가기
          </Button>
        </div>
      </div>
    );
  }

  const isAuthor = user && user.id === post.author.id;

  return (
    <div className="container mx-auto px-4 py-8 max-w-4xl">
      {/* Back Button */}
      <Button
        variant="ghost"
        onClick={() => navigate('/community')}
        className="mb-6"
      >
        <ArrowLeft className="size-4 mr-2" />
        목록으로
      </Button>

      {/* Post Content */}
      <Card className="mb-6">
        <CardContent className="pt-6">
          {/* Header */}
          <div className="flex items-start justify-between mb-4">
            <Badge variant="outline">{post.category}</Badge>
            {isAuthor ? (
              <div className="flex gap-2">
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={handleEditPost}
                  className="h-8 px-2"
                >
                  <Edit className="size-4 mr-1" />
                  수정
                </Button>
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={handleDeletePost}
                  className="h-8 px-2 text-red-600 hover:text-red-700"
                >
                  <Trash2 className="size-4 mr-1" />
                  삭제
                </Button>
              </div>
            ) : user ? (
              <Button
                variant="ghost"
                size="sm"
                onClick={() => setReportOpen(true)}
                className="h-8 px-2 text-gray-500 hover:text-red-600"
              >
                <Flag className="size-4 mr-1" />
                신고
              </Button>
            ) : null}
          </div>

          {/* Title */}
          <h1 className="text-2xl font-bold mb-4">{post.title}</h1>

          {/* Author & Stats */}
          <div className="flex items-center justify-between mb-6 pb-6 border-b">
            <div className="flex items-center gap-3">
              <div className="flex items-center justify-center size-10 rounded-full bg-blue-100 text-blue-600 font-semibold">
                {post.author.name[0]}
              </div>
              <div>
                <p className="font-medium">{post.author.name}</p>
                {post.author.university && (
                  <p className="text-sm text-blue-600 flex items-center gap-1">
                    <GraduationCap className="size-3" />
                    {post.author.university}
                  </p>
                )}
              </div>
            </div>

            <div className="text-sm text-gray-500">
              {formatDistanceToNow(new Date(post.createdAt), {
                addSuffix: true,
                locale: ko,
              })}
            </div>
          </div>

          {/* Content */}
          <div className="prose max-w-none mb-6">
            <p className="text-gray-800 whitespace-pre-wrap">{post.content}</p>
          </div>

          {/* Actions */}
          <div className="flex items-center gap-4 pt-4 border-t">
            <Button
              variant={likedPost ? 'default' : 'outline'}
              size="sm"
              onClick={handleLikePost}
              className={`gap-2 ${likedPost ? "bg-red-50 text-red-600 hover:bg-red-100 border-red-200" : ""}`}
            >
              <Heart className={`size-4 ${likedPost ? 'fill-current' : ''}`} />
              <span>좋아요 {postLikes}</span>
            </Button>
            <div className="flex items-center gap-2 text-sm text-gray-500">
              <Eye className="size-4" />
              <span>조회 {postViews}</span>
            </div>
            <div className="flex items-center gap-2 text-sm text-gray-500">
              <MessageCircle className="size-4" />
              <span>댓글 {comments.length}</span>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Comments Section */}
      <div className="space-y-4">
        <h2 className="text-xl font-bold">
          댓글 <span className="text-blue-600">{comments.length}</span>
        </h2>

        {/* Comment Input */}
        {user ? (
          <Card>
            <CardContent className="pt-6">
              <Textarea
                placeholder="댓글을 입력하세요..."
                value={newComment}
                onChange={(e) => setNewComment(e.target.value)}
                className="mb-3"
                rows={3}
              />
              <div className="flex justify-end">
                <Button onClick={handleSubmitComment}>댓글 작성</Button>
              </div>
            </CardContent>
          </Card>
        ) : (
          <Card>
            <CardContent className="pt-6">
              <p className="text-gray-500 text-center">
                댓글을 작성하려면{' '}
                <Link to="/login" className="text-blue-600 hover:underline">
                  로그인
                </Link>
                이 필요합니다
              </p>
            </CardContent>
          </Card>
        )}

        {/* Comments List */}
        {comments.length > 0 ? (
          <div className="space-y-3">
            {comments.map((comment) => (
              <Card key={comment.id}>
                <CardContent className="pt-6">
                  <div className="flex items-start justify-between mb-3">
                    <div className="flex items-center gap-3">
                      <div className="flex items-center justify-center size-8 rounded-full bg-gray-100 text-gray-600 font-semibold text-sm">
                        {comment.author.name[0]}
                      </div>
                      <div>
                        <p className="font-medium text-sm">
                          {comment.author.name}
                        </p>
                        {comment.author.university && (
                          <p className="text-xs text-blue-600 flex items-center gap-1">
                            <GraduationCap className="size-3" />
                            {comment.author.university}
                          </p>
                        )}
                      </div>
                    </div>
                    <span className="text-xs text-gray-500">
                      {formatDistanceToNow(new Date(comment.createdAt), {
                        addSuffix: true,
                        locale: ko,
                      })}
                    </span>
                  </div>

                  <p className="text-gray-800 mb-3 ml-11">{comment.content}</p>

                  <div className="flex items-center gap-2 ml-11">
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => handleLikeComment(comment.id)}
                      className={`h-7 px-2 ${likedComments.has(comment.id)
                        ? 'text-blue-600'
                        : 'text-gray-500'
                        }`}
                    >
                      <Heart
                        className={`size-3 mr-1 ${likedComments.has(comment.id) ? 'fill-current' : ''
                          }`}
                      />
                      <span className="text-xs">{comment.likes}</span>
                    </Button>
                    {user && String(user.id) === String(comment.author.id) && (
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => handleDeleteComment(comment.id)}
                        className="h-7 px-2 text-gray-400 hover:text-red-600"
                      >
                        <Trash2 className="size-3 mr-1" />
                        <span className="text-xs">삭제</span>
                      </Button>
                    )}
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        ) : (
          <Card>
            <CardContent className="pt-6">
              <p className="text-gray-500 text-center">
                첫 댓글을 작성해보세요!
              </p>
            </CardContent>
          </Card>
        )}
      </div>

      <Dialog open={reportOpen} onOpenChange={setReportOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>게시글 신고하기</DialogTitle>
            <DialogDescription>
              부적절한 게시글이나 스팸, 욕설 등을 신고해주세요.
            </DialogDescription>
          </DialogHeader>
          <Textarea
            placeholder="신고 사유를 구체적으로 입력해주세요..."
            value={reportReason}
            onChange={(e) => setReportReason(e.target.value)}
            rows={4}
          />
          <DialogFooter>
            <Button variant="outline" onClick={() => setReportOpen(false)}>
              취소
            </Button>
            <Button variant="destructive" onClick={handleReportPost}>
              신고 접수
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}