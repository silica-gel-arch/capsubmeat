import { useState, useEffect } from 'react';
import { ProductCard } from '../components/ProductCard';
import { categories, Product } from '../data/mockData';
import { Button } from '../components/ui/button';
import { Input } from '../components/ui/input';
import { Search, Plus } from 'lucide-react';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '../components/ui/select';
import { Card, CardContent } from '../components/ui/card';
import { Switch } from '../components/ui/switch';
import { Label } from '../components/ui/label';
import { GraduationCap } from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import { useNavigate } from 'react-router';
import { API_BASE_URL } from '../../lib/api';

type SortOrder = 'latest' | 'oldest' | 'views' | 'likes';

export function MarketplacePage() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [selectedCategory, setSelectedCategory] = useState('전체');
  const [sortOrder, setSortOrder] = useState<SortOrder>('latest');
  const [searchQuery, setSearchQuery] = useState('');
  const [isCampusOnly, setIsCampusOnly] = useState(false);

  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    const fetchProducts = async () => {
      setLoading(true);
      try {
        const queryParams = new URLSearchParams();
        if (selectedCategory !== '전체') queryParams.append('category', selectedCategory);
        if (searchQuery) queryParams.append('search', searchQuery);
        queryParams.append('sort', sortOrder);

        const response = await fetch(`${API_BASE_URL}/api/products?${queryParams.toString()}`);
        if (response.ok) {
          let data = await response.json();
          if (isCampusOnly && user?.university) {
            data = data.filter((p: Product) => p.seller.university === user.university);
          }
          setProducts(data);
        } else {
          console.error('API 응답 에러:', response.status);
        }
      } catch (error) {
        console.error('상품 목록을 불러오는 중 에러 발생:', error);
      } finally {
        setLoading(false);
      }
    };

    // 검색어 입력 시 너무 잦은 API 호출을 막기 위해 약간의 딜레이(Debounce) 적용
    const timer = setTimeout(() => {
      fetchProducts();
    }, 300);

    return () => clearTimeout(timer);
  }, [selectedCategory, searchQuery, sortOrder, isCampusOnly, user]);

  return (
    <div className="container mx-auto px-4 py-8">
      <div className="mb-8 flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold mb-2">중고거래</h1>
          <p className="text-gray-600">
            안전하고 편리한 중고거래 플랫폼
          </p>
        </div>
        {user && (
          <Button
            onClick={() => navigate('/product/create')}
            className="bg-blue-600 hover:bg-blue-700"
          >
            <Plus className="size-4 mr-2" />
            물품 등록
          </Button>
        )}
      </div>

      {/* Filters */}
      <div className="bg-white rounded-lg border border-gray-200 p-4 mb-6">
        <div className="flex flex-col md:flex-row gap-4">
          <div className="flex-1">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 size-4 text-gray-400" />
              <Input
                placeholder="상품 검색..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="pl-10"
              />
            </div>
          </div>
          <div className="w-full md:w-48">
            <Select value={selectedCategory} onValueChange={setSelectedCategory}>
              <SelectTrigger>
                <SelectValue placeholder="카테고리" />
              </SelectTrigger>
              <SelectContent>
                {categories.map((category) => (
                  <SelectItem key={category} value={category}>
                    {category}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div className="w-full md:w-48">
            <Select value={sortOrder} onValueChange={(value) => setSortOrder(value as SortOrder)}>
              <SelectTrigger>
                <SelectValue placeholder="정렬" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="latest">최신순</SelectItem>
                <SelectItem value="oldest">오래된순</SelectItem>
                <SelectItem value="views">조회순</SelectItem>
                <SelectItem value="likes">인기순</SelectItem>
              </SelectContent>
            </Select>
          </div>
          {user && user.isUniversityVerified && (
            <div className="flex items-center space-x-2 bg-blue-50 px-4 py-2 rounded-md border border-blue-100">
              <Switch
                id="campus-mode"
                checked={isCampusOnly}
                onCheckedChange={setIsCampusOnly}
              />
              <Label htmlFor="campus-mode" className="flex items-center text-blue-700 font-medium cursor-pointer">
                <GraduationCap className="size-4 mr-1" />
                우리 대학만 보기
              </Label>
            </div>
          )}
        </div>
      </div>

      {/* Product Grid */}
      {loading ? (
        <div className="py-20 text-center">
          <p className="text-gray-500 text-lg">상품을 검색하고 있습니다...</p>
        </div>
      ) : products.length > 0 ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
          {products.map((product) => (
            <ProductCard key={product.id} product={{ ...product, isCampusOnly: product.isCampusOnly || false }} />
          ))}
        </div>
      ) : (
        <Card>
          <CardContent className="py-16 text-center">
            <p className="text-gray-500">검색 결과가 없습니다</p>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
