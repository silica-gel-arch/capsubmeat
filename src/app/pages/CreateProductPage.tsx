import { useState, useRef, useEffect } from 'react';
import { useAuth } from '../contexts/AuthContext';
import { useNavigate, useLocation } from 'react-router';
import { Button } from '../components/ui/button';
import { Input } from '../components/ui/input';
import { Label } from '../components/ui/label';
import { Textarea } from '../components/ui/textarea';
import { categories } from '../data/mockData';
import { Upload, X, ArrowLeft } from 'lucide-react';
import { toast } from 'sonner';
import { API_BASE_URL } from '../../lib/api';

export function CreateProductPage() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const searchParams = new URLSearchParams(location.search);
  const isCampusOnly = searchParams.get('campus') === 'true';
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [formData, setFormData] = useState({
    title: '',
    price: '',
    category: '전자기기',
    tradeMethod: '직거래',
    description: '',
    location: '',
  });
  const [images, setImages] = useState<string[]>([]);
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    if (!user) {
      navigate('/login');
    }
  }, [user, navigate]);

  if (!user) {
    return null;
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isSubmitting) return;

    if (!formData.title.trim()) {
      toast.error('상품명을 입력해주세요');
      return;
    }
    if (!formData.price || Number(formData.price) <= 0) {
      toast.error('올바른 가격을 입력해주세요');
      return;
    }
    if (Number(formData.price) > 999999999999) {
      toast.error('가격은 9,999억 원 이하로 입력해주세요');
      return;
    }
    if (formData.tradeMethod === '직거래' && !formData.location.trim()) {
      toast.error('거래 희망 장소를 입력해주세요');
      return;
    }
    if (!formData.description.trim()) {
      toast.error('상품 설명을 입력해주세요');
      return;
    }

    setIsSubmitting(true);
    try {
      const response = await fetch(`${API_BASE_URL}/api/products`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          sellerId: user.id,
          category: formData.category,
          title: formData.title.trim(),
          price: Number(formData.price),
          description: formData.description.trim(),
          location: formData.tradeMethod === '택배거래' ? '택배거래' : formData.location.trim(),
          images,
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || '상품 등록에 실패했습니다');
      }

      toast.success('상품이 등록되었습니다!');
      navigate(`/product/${data.id}`);
    } catch (error) {
      toast.error(error instanceof Error ? error.message : '상품 등록 중 오류가 발생했습니다');
    } finally {
      setIsSubmitting(false);
    }
  };

  const MAX_FILE_SIZE = 10 * 1024 * 1024; // 10MB

  const handleImageUpload = () => {
    fileInputRef.current?.click();
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files) return;

    const remainingSlots = 10 - images.length;
    const filesToProcess = Array.from(files).slice(0, remainingSlots);

    filesToProcess.forEach((file) => {
      if (!file.type.startsWith('image/')) {
        toast.error(`"${file.name}"은(는) 이미지 파일이 아닙니다.`, {
          action: { label: '확인', onClick: () => {} },
        });
        return;
      }

      if (file.size > MAX_FILE_SIZE) {
        toast.error(`"${file.name}"의 크기가 10MB를 초과합니다.`, {
          action: { label: '확인', onClick: () => {} },
        });
        return;
      }

      const reader = new FileReader();
      reader.onload = (event) => {
        const result = event.target?.result as string;
        setImages((prev) => {
          if (prev.length >= 10) return prev;
          return [...prev, result];
        });
      };
      reader.readAsDataURL(file);
    });

    // 같은 파일을 다시 선택할 수 있도록 초기화
    e.target.value = '';
  };

  const removeImage = (index: number) => {
    setImages(images.filter((_, i) => i !== index));
  };

  return (
    <div className="container mx-auto px-4 py-8">
      <div className="max-w-2xl mx-auto">
        <Button variant="ghost" className="mb-6 -ml-2" onClick={() => navigate(-1)}>
          <ArrowLeft className="size-4 mr-2" />
          돌아가기
        </Button>
        
        <div className="mb-8">
          <h1 className="text-3xl font-bold">
            {isCampusOnly ? '캠퍼스 전용 물품 등록' : '물품 등록'}
          </h1>
          <p className="text-gray-600 mt-2">
            {isCampusOnly 
              ? '같은 대학교 학생들에게만 공개되는 물품을 등록합니다.' 
              : '판매할 물품의 정보를 입력해주세요.'}
          </p>
        </div>

        <div className="bg-white rounded-lg border border-gray-200 p-6 shadow-sm">
          <form onSubmit={handleSubmit} className="space-y-6">
            {/* 이미지 업로드 */}
            <div>
              <Label>상품 이미지</Label>
              <input
                ref={fileInputRef}
                type="file"
                accept="image/*"
                multiple
                onChange={handleFileChange}
                className="hidden"
              />
              <div className="mt-2">
                <div className="grid grid-cols-4 gap-4">
                  {images.map((image, index) => (
                    <div key={index} className="relative aspect-square rounded-lg overflow-hidden border">
                      <img src={image} alt={`상품 이미지 ${index + 1}`} className="w-full h-full object-cover" />
                      <button
                        type="button"
                        onClick={() => removeImage(index)}
                        className="absolute top-1 right-1 bg-black/50 rounded-full p-1 hover:bg-black/70"
                      >
                        <X className="size-4 text-white" />
                      </button>
                    </div>
                  ))}
                  {images.length < 10 && (
                    <button
                      type="button"
                      onClick={handleImageUpload}
                      className="aspect-square border-2 border-dashed border-gray-300 rounded-lg flex flex-col items-center justify-center hover:border-blue-500 hover:bg-blue-50 transition-colors"
                    >
                      <Upload className="size-6 text-gray-400" />
                      <span className="text-xs text-gray-500 mt-1">
                        {images.length}/10
                      </span>
                    </button>
                  )}
                </div>
                <p className="text-sm text-gray-500 mt-2">
                  * 이미지는 최대 10장, 개당 10MB까지 등록 가능합니다.
                </p>
              </div>
            </div>

            {/* 제목 */}
            <div>
              <Label htmlFor="title">제목 *</Label>
              <Input
                id="title"
                value={formData.title}
                onChange={(e) => setFormData({ ...formData, title: e.target.value })}
                placeholder="상품 제목을 입력하세요"
                required
                className="mt-2"
              />
            </div>

            {/* 카테고리 */}
            <div>
              <Label htmlFor="category">카테고리 *</Label>
              <select
                id="category"
                value={formData.category}
                onChange={(e) => setFormData({ ...formData, category: e.target.value })}
                required
                className="mt-2 w-full border border-gray-300 rounded-md px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500"
              >
                {categories.filter(cat => cat !== '전체').map((category) => (
                  <option key={category} value={category}>
                    {category}
                  </option>
                ))}
              </select>
            </div>

            {/* 가격 */}
            <div>
              <Label htmlFor="price">가격 *</Label>
              <div className="relative mt-2">
                <Input
                  id="price"
                  type="number"
                  min="1"
                  max="999999999999"
                  value={formData.price}
                  onChange={(e) => setFormData({ ...formData, price: e.target.value })}
                  placeholder="가격을 입력하세요"
                  required
                  className="pr-8 [appearance:textfield] [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none"
                />
                <span className="absolute right-3 top-1/2 transform -translate-y-1/2 text-gray-500">
                  원
                </span>
              </div>
            </div>

            {/* 거래 방식 */}
            <div>
              <Label>거래 방식 *</Label>
              <div className="grid grid-cols-2 gap-3 mt-2">
                <button
                  type="button"
                  onClick={() => setFormData({ ...formData, tradeMethod: '직거래' })}
                  className={`py-3 rounded-lg border-2 text-center transition-all ${
                    formData.tradeMethod === '직거래'
                      ? 'border-blue-600 bg-blue-50 text-blue-700 font-semibold shadow-sm'
                      : 'border-gray-200 bg-white text-gray-600 hover:border-blue-200 hover:bg-gray-50'
                  }`}
                >
                  직거래
                </button>
                <button
                  type="button"
                  onClick={() => setFormData({ ...formData, tradeMethod: '택배거래', location: '' })}
                  className={`py-3 rounded-lg border-2 text-center transition-all ${
                    formData.tradeMethod === '택배거래'
                      ? 'border-blue-600 bg-blue-50 text-blue-700 font-semibold shadow-sm'
                      : 'border-gray-200 bg-white text-gray-600 hover:border-blue-200 hover:bg-gray-50'
                  }`}
                >
                  택배거래
                </button>
              </div>
            </div>

            {/* 거래 장소 */}
            {formData.tradeMethod === '직거래' && (
              <div>
                <Label htmlFor="location">거래 희망 장소 *</Label>
                <Input
                  id="location"
                  value={formData.location}
                  onChange={(e) => setFormData({ ...formData, location: e.target.value })}
                  placeholder={isCampusOnly ? '학교 내 장소를 입력하세요' : '거래 희망 장소를 입력하세요'}
                  required
                  className="mt-2"
                />
              </div>
            )}

            {/* 상세 설명 */}
            <div>
              <Label htmlFor="description">상품 설명 *</Label>
              <Textarea
                id="description"
                value={formData.description}
                onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                placeholder="상품에 대한 자세한 설명을 입력하세요&#10;(상품 상태, 구매 시기, 하자 유무 등)"
                required
                rows={6}
                className="mt-2"
              />
            </div>

            {isCampusOnly && (
              <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
                <p className="text-sm text-blue-800">
                  <strong>캠퍼스 전용 거래</strong>
                  <br />
                  같은 대학교 인증 학생들에게만 노출됩니다.
                </p>
              </div>
            )}

            {/* 버튼 */}
            <div className="flex gap-3 justify-end pt-4">
              <Button
                type="button"
                variant="outline"
                onClick={() => navigate(-1)}
              >
                취소
              </Button>
              <Button
                type="submit"
                disabled={isSubmitting}
                className="bg-blue-600 hover:bg-blue-700 w-32"
              >
                {isSubmitting ? '등록 중...' : '등록하기'}
              </Button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
}
