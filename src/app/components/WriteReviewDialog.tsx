import { useState } from 'react';
import { useAuth } from '../contexts/AuthContext';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from './ui/dialog';
import { Button } from './ui/button';
import { Input } from './ui/input';
import { Label } from './ui/label';
import { Textarea } from './ui/textarea';
import { Star } from 'lucide-react';
import { toast } from 'sonner';
import { API_BASE_URL } from '../../lib/api';

interface WriteReviewDialogProps {
  open: boolean;
  onClose: (open: boolean) => void;
  onSubmit: (review: any) => void;
}

export function WriteReviewDialog({ open, onClose, onSubmit }: WriteReviewDialogProps) {
  const { user } = useAuth();
  const [rating, setRating] = useState(5);
  const [hoveredRating, setHoveredRating] = useState(0);
  const [revieweeName, setRevieweeName] = useState('');
  const [productTitle, setProductTitle] = useState('');
  const [content, setContent] = useState('');
  const [tradeType, setTradeType] = useState<'buyer' | 'seller'>('buyer');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!user) {
      toast.error('로그인이 필요합니다');
      return;
    }

    if (!revieweeName || !productTitle || !content) {
      toast.error('모든 항목을 입력해주세요');
      return;
    }

    try {
      const response = await fetch(`${API_BASE_URL}/api/reviews`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          reviewerId: user.id,
          revieweeName,
          productTitle,
          rating,
          content,
        }),
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.error || '리뷰 작성에 실패했습니다');
      }

      const savedData = await response.json();
      
      const newReview = {
        id: savedData.id,
        reviewerId: user.id,
        reviewerName: user.name,
        reviewerUniversity: user.university,
        revieweeId: 'unknown',
        revieweeName,
        rating,
        content,
        productTitle,
        createdAt: new Date().toISOString(),
        tradeType,
      };

      onSubmit(newReview);
      toast.success('후기가 작성되었습니다');
      
      // Reset form
      setRating(5);
      setRevieweeName('');
      setProductTitle('');
      setContent('');
      setTradeType('buyer');
      onClose(false);
    } catch (error) {
      toast.error(error instanceof Error ? error.message : '리뷰 작성 중 오류가 발생했습니다.');
    }
  };

  return (
    <Dialog open={open} onOpenChange={onClose}>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>거래 후기 작성</DialogTitle>
          <DialogDescription>
            거래 상대방에 대한 솔직한 후기를 남겨주세요
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-4">
          {/* Trade Type */}
          <div className="space-y-2">
            <Label>거래 유형</Label>
            <div className="flex gap-2">
              <Button
                type="button"
                variant={tradeType === 'buyer' ? 'default' : 'outline'}
                className="flex-1"
                onClick={() => setTradeType('buyer')}
              >
                구매자로 거래
              </Button>
              <Button
                type="button"
                variant={tradeType === 'seller' ? 'default' : 'outline'}
                className="flex-1"
                onClick={() => setTradeType('seller')}
              >
                판매자로 거래
              </Button>
            </div>
          </div>

          {/* Reviewee Name */}
          <div className="space-y-2">
            <Label htmlFor="reviewee-name">거래 상대방 이름</Label>
            <Input
              id="reviewee-name"
              placeholder="거래 상대방의 이름을 입력하세요"
              value={revieweeName}
              onChange={(e) => setRevieweeName(e.target.value)}
              required
            />
          </div>

          {/* Product Title */}
          <div className="space-y-2">
            <Label htmlFor="product-title">거래 상품명</Label>
            <Input
              id="product-title"
              placeholder="거래한 상품명을 입력하세요"
              value={productTitle}
              onChange={(e) => setProductTitle(e.target.value)}
              required
            />
          </div>

          {/* Rating */}
          <div className="space-y-2">
            <Label>별점</Label>
            <div className="flex items-center gap-2">
              {[1, 2, 3, 4, 5].map((star) => (
                <button
                  key={star}
                  type="button"
                  onClick={() => setRating(star)}
                  onMouseEnter={() => setHoveredRating(star)}
                  onMouseLeave={() => setHoveredRating(0)}
                  className="transition-transform hover:scale-110"
                >
                  <Star
                    className={`size-8 ${
                      star <= (hoveredRating || rating)
                        ? 'fill-yellow-400 text-yellow-400'
                        : 'text-gray-300'
                    }`}
                  />
                </button>
              ))}
              <span className="ml-2 text-lg font-semibold">{rating}.0</span>
            </div>
          </div>

          {/* Content */}
          <div className="space-y-2">
            <Label htmlFor="content">후기 내용</Label>
            <Textarea
              id="content"
              placeholder="거래 경험을 자세히 작성해주세요&#10;(예: 시간 약속, 물건 상태, 매너 등)"
              value={content}
              onChange={(e) => setContent(e.target.value)}
              rows={4}
              required
            />
          </div>

          {/* Submit Button */}
          <div className="flex gap-2 pt-2">
            <Button
              type="button"
              variant="outline"
              className="flex-1"
              onClick={() => onClose(false)}
            >
              취소
            </Button>
            <Button type="submit" className="flex-1">
              후기 작성
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}