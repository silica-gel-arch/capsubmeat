import { useParams, useNavigate } from 'react-router';
import { useState, useEffect } from 'react';
import { Product } from '../data/mockData';
import { Button } from '../components/ui/button';
import { Card, CardContent } from '../components/ui/card';
import { Badge } from '../components/ui/badge';
import { Avatar, AvatarImage, AvatarFallback } from '../components/ui/avatar';
import { 
  ArrowLeft, 
  Eye, 
  Heart, 
  MapPin, 
  MessageCircle,
  Share2,
  Flag,
  Trash2
} from 'lucide-react';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from '../components/ui/dialog';
import { Textarea } from '../components/ui/textarea';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '../components/ui/select';
import { toast } from 'sonner';
import { useAuth } from '../contexts/AuthContext';
import { API_BASE_URL } from '../../lib/api';

export function ProductDetailPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user } = useAuth();
  
  const [product, setProduct] = useState<Product | null>(null);
  const [loading, setLoading] = useState(true);
  const [isLiked, setIsLiked] = useState(false);
  const [likeCount, setLikeCount] = useState(0);
  const [selectedImageIdx, setSelectedImageIdx] = useState(0);
  const [reportOpen, setReportOpen] = useState(false);
  const [reportReason, setReportReason] = useState('');

  useEffect(() => {
    const fetchProduct = async () => {
      setLoading(true);
      setSelectedImageIdx(0);
      try {
        const response = await fetch(`${API_BASE_URL}/api/products/${id}`);
        if (response.ok) {
          const data = await response.json();
          setProduct(data);
          setLikeCount(data.likes || 0);

          const viewRes = await fetch(`${API_BASE_URL}/api/products/${id}/views`, { method: 'PATCH' });
          if (viewRes.ok) {
            const viewData = await viewRes.json();
            setProduct((prev) => (prev ? { ...prev, views: viewData.views } : prev));
          }
        }
      } catch (error) {
        console.error('상품 정보를 불러오는 중 에러 발생:', error);
      } finally {
        setLoading(false);
      }
    };
    fetchProduct();
  }, [id]);

  useEffect(() => {
    if (!user || !id) return;
    const fetchLikeStatus = async () => {
      try {
        const likeRes = await fetch(`${API_BASE_URL}/api/products/${id}/like?userId=${user.id}`);
        if (likeRes.ok) {
          const likeData = await likeRes.json();
          setIsLiked(likeData.isLiked);
        }
      } catch (error) {
        console.error('찜 여부 조회 실패:', error);
      }
    };
    fetchLikeStatus();
  }, [id, user]);

  if (loading) {
    return <div className="py-20 text-center text-gray-500">상품 정보를 불러오는 중입니다...</div>;
  }

  if (!product) {
    return (
      <div className="container mx-auto px-4 py-16 text-center">
        <h2 className="text-2xl font-bold mb-4">상품을 찾을 수 없습니다</h2>
        <Button onClick={() => navigate(-1)}>
          <ArrowLeft className="size-4 mr-2" />
          돌아가기
        </Button>
      </div>
    );
  }

  const statusText = {
    available: '판매중',
    reserved: '예약중',
    sold: '판매완료',
  };

  const statusColor = {
    available: 'bg-green-500',
    reserved: 'bg-yellow-500',
    sold: 'bg-gray-500',
  };

  const isSeller = Boolean(user && String(user.id) === String(product.seller.id));

  const handleContact = () => {
    if (!user) {
      toast.error('로그인이 필요한 서비스입니다', {
        duration: 3000,
        action: {
          label: '로그인',
          onClick: () => navigate('/login'),
        },
      });
      return;
    }
    if (isSeller) {
      toast.info('본인이 등록한 상품입니다.');
      return;
    }
    const params = new URLSearchParams({
      partnerId: product.seller.id,
      productId: product.id,
      productTitle: product.title,
      productImage: product.images[0] || '',
    });
    navigate(`/chat?${params.toString()}`);
  };

  const handleStatusChange = async (newStatus: 'available' | 'reserved' | 'sold') => {
    if (!user || !isSeller) return;
    try {
      const response = await fetch(`${API_BASE_URL}/api/products/${id}/status`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ sellerId: user.id, status: newStatus }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || '상태 변경에 실패했습니다');
      setProduct((prev) => (prev ? { ...prev, status: data.status } : prev));
      toast.success('상품 상태가 변경되었습니다');
    } catch (error) {
      toast.error(error instanceof Error ? error.message : '상태 변경 중 오류가 발생했습니다');
    }
  };

  const handleDeleteProduct = async () => {
    if (!user || !isSeller) return;
    if (!window.confirm('상품을 삭제하시겠습니까?')) return;
    try {
      const response = await fetch(`${API_BASE_URL}/api/products/${id}`, {
        method: 'DELETE',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ sellerId: user.id }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || '상품 삭제에 실패했습니다');
      toast.success('상품이 삭제되었습니다');
      navigate('/marketplace');
    } catch (error) {
      toast.error(error instanceof Error ? error.message : '상품 삭제 중 오류가 발생했습니다');
    }
  };

  const handleReportSubmit = async () => {
    if (!user) {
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
          reportedUserId: product.seller.id,
          productId: product.id,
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

  const handleLike = async () => {
    if (!user) {
      toast.error('로그인이 필요한 서비스입니다', {
        duration: 3000,
        action: {
          label: '로그인',
          onClick: () => navigate('/login'),
        },
      });
      return;
    }
    
    try {
      const response = await fetch(`${API_BASE_URL}/api/products/${id}/like`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ userId: user.id }),
      });
      
      if (response.ok) {
        const data = await response.json();
        setIsLiked(data.isLiked);
        setLikeCount(data.likeCount);
        toast.success(data.isLiked ? '관심 목록에 추가되었습니다' : '관심 목록에서 제거되었습니다');
      }
    } catch (error) {
      toast.error('찜하기 처리 중 오류가 발생했습니다.');
    }
  };

  const handleShare = async () => {
    try {
      const currentUrl = window.location.href;
      await navigator.clipboard.writeText(currentUrl);
      toast.success('링크가 복사되었습니다');
    } catch (error) {
      console.error('클립보드 복사 실패:', error);
      toast.error('링크 복사에 실패했습니다');
    }
  };

  return (
    <div className="container mx-auto px-4 py-8">
      <Button
        variant="ghost"
        onClick={() => navigate(-1)}
        className="mb-4"
      >
        <ArrowLeft className="size-4 mr-2" />
        돌아가기
      </Button>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        <div>
          <div className="rounded-lg overflow-hidden border border-gray-200 mb-4">
            <img
              src={product.images[selectedImageIdx] || product.images[0]}
              alt={product.title}
              className="w-full aspect-square object-cover"
            />
          </div>
          {product.images.length > 1 && (
            <div className="grid grid-cols-4 gap-2">
              {product.images.map((image, index) => (
                <button
                  type="button"
                  key={index}
                  onClick={() => setSelectedImageIdx(index)}
                  className={`rounded-lg overflow-hidden border-2 transition-colors ${
                    selectedImageIdx === index ? 'border-blue-600' : 'border-gray-200'
                  }`}
                >
                  <img
                    src={image}
                    alt={`${product.title} ${index + 1}`}
                    className="w-full aspect-square object-cover"
                  />
                </button>
              ))}
            </div>
          )}
        </div>

        <div>
          <div className="flex items-center justify-between gap-2 mb-4">
            <div className="flex items-center gap-2">
              <Badge className={`${statusColor[product.status]} text-white`}>
                {statusText[product.status]}
              </Badge>
              <Badge variant="outline">{product.category}</Badge>
            </div>
            {user && !isSeller && (
              <Button
                variant="ghost"
                size="sm"
                onClick={() => setReportOpen(true)}
                className="text-gray-500 hover:text-red-600"
              >
                <Flag className="size-4 mr-1" />
                신고하기
              </Button>
            )}
          </div>

          <h1 className="text-3xl font-bold mb-4">{product.title}</h1>
          
          <p className="text-4xl font-bold text-blue-600 mb-6">
            {product.price.toLocaleString()}원
          </p>

          <div className="space-y-4 mb-6">
            <div className="flex items-center gap-2 text-gray-600">
              <MapPin className="size-5" />
              <span>{product.location}</span>
            </div>
            <div className="flex items-center gap-4 text-gray-600">
              <div className="flex items-center gap-1">
                <Eye className="size-5" />
                <span>조회 {product.views}</span>
              </div>
              <div className="flex items-center gap-1">
                <Heart className={`size-5 ${isLiked ? 'fill-red-500 text-red-500' : ''}`} />
                <span>관심 {likeCount}</span>
              </div>
            </div>
          </div>

          <Card className="mb-6">
            <CardContent className="pt-6">
              <h3 className="font-semibold mb-3">판매자 정보</h3>
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <Avatar>
                    <AvatarImage src={product.seller.avatar} alt={product.seller.name} className="object-cover" />
                    <AvatarFallback>
                      {product.seller.name[0]}
                    </AvatarFallback>
                  </Avatar>
                  <div>
                    <p className="font-medium">{product.seller.name}</p>
                  </div>
                </div>
                <Button variant="outline" size="sm" onClick={() => navigate(`/profile/${product.seller.id}`)}>
                  프로필 보기
                </Button>
              </div>
            </CardContent>
          </Card>

          <div className="mb-6 bg-white border border-gray-200 rounded-xl p-6 shadow-sm">
            <h3 className="font-semibold text-lg mb-4 pb-3 border-b border-gray-100 text-gray-900">상품 설명</h3>
            <p className="text-gray-800 whitespace-pre-line leading-relaxed">
              {product.description}
            </p>
          </div>

          <div className="flex gap-3">
            <Button
              variant={isLiked ? "default" : "outline"}
              size="lg"
              onClick={handleLike}
              className={`flex-1 ${isLiked ? "bg-red-50 text-red-600 hover:bg-red-100 border-red-200" : ""}`}
            >
              <Heart className={`size-5 mr-2 ${isLiked ? "fill-current" : ""}`} />
              관심
            </Button>
            <Button
              variant="outline"
              size="lg"
              onClick={handleShare}
              className="flex-1"
            >
              <Share2 className="size-5 mr-2" />
              공유
            </Button>
          </div>
          {isSeller ? (
            <div className="mt-3 flex gap-3 items-center">
              <Select
                value={product.status}
                onValueChange={(val) => handleStatusChange(val as 'available' | 'reserved' | 'sold')}
              >
                <SelectTrigger className="flex-1">
                  <SelectValue placeholder="거래 상태 변경" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="available">판매중</SelectItem>
                  <SelectItem value="reserved">예약중</SelectItem>
                  <SelectItem value="sold">판매완료</SelectItem>
                </SelectContent>
              </Select>
              <Button
                variant="destructive"
                size="lg"
                onClick={handleDeleteProduct}
              >
                <Trash2 className="size-4 mr-2" />
                상품 삭제
              </Button>
            </div>
          ) : (
            <Button
              size="lg"
              onClick={handleContact}
              className="w-full mt-3"
              disabled={product.status === 'sold'}
            >
              <MessageCircle className="size-5 mr-2" />
              {product.status === 'sold' ? '판매 완료' : '판매자에게 문의하기'}
            </Button>
          )}
        </div>
      </div>

      <Card className="mt-8">
        <CardContent className="pt-6">
          <h3 className="font-semibold text-lg mb-4">안전 거래 팁</h3>
          <ul className="space-y-2 text-sm text-gray-700">
            <li className="flex items-start gap-2">
              <span className="text-blue-600">•</span>
              <span>직거래를 원칙으로 하고, 공개된 장소에서 만나세요</span>
            </li>
            <li className="flex items-start gap-2">
              <span className="text-blue-600">•</span>
              <span>상품을 직접 확인한 후 거래하세요</span>
            </li>
            <li className="flex items-start gap-2">
              <span className="text-blue-600">•</span>
              <span>선입금이나 계좌이체는 사기의 위험이 있으니 주의하세요</span>
            </li>
            <li className="flex items-start gap-2">
              <span className="text-blue-600">•</span>
              <span>의심스러운 거래는 즉시 신고하세요</span>
            </li>
          </ul>
        </CardContent>
      </Card>

      <Dialog open={reportOpen} onOpenChange={setReportOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>상품 신고하기</DialogTitle>
            <DialogDescription>
              부적절한 상품이나 사기 의심 거래를 신고해주세요.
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
            <Button variant="destructive" onClick={handleReportSubmit}>
              신고 접수
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}