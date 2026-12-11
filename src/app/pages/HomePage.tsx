import { Link } from 'react-router';
import { Button } from '../components/ui/button';
import { ProductCard } from '../components/ProductCard';
import { Product } from '../data/mockData';
import { useEffect, useState } from 'react';
import { ShoppingBag } from 'lucide-react';
import { API_BASE_URL } from '../../lib/api';

export function HomePage() {

  const [popularProducts, setPopularProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchProducts = async () => {
      try {
        // 백엔드 API에서 실제 DB 상품 데이터 가져오기
        const response = await fetch(`${API_BASE_URL}/api/products`);
        if (response.ok) {
          const data = await response.json();
          // 가져온 데이터 중 최대 8개만 홈 화면에 표시
          setPopularProducts(data.slice(0, 8));
        } else {
          console.error('API 응답 에러:', response.status);
        }
      } catch (error) {
        console.error('상품 목록을 불러오는 중 에러 발생:', error);
      } finally {
        setLoading(false);
      }
    };

    fetchProducts();
  }, []);


  return (
    <div>
      {/* Hero Section */}
      <section className="bg-gradient-to-br from-blue-600 to-blue-800 text-white">
        <div className="container mx-auto px-4 py-20">
          <div className="max-w-3xl mx-auto text-center">
            <h1 className="text-4xl md:text-5xl font-bold mb-6">
              안전한 중고거래 플랫폼
            </h1>
            <p className="text-xl mb-8 text-blue-100">
              안전하게 거래하고, 다양한 게시판 활동에 참여하세요
            </p>
            <div className="flex justify-center">
              <Link to="/marketplace">
                <Button size="lg" className="w-full sm:w-auto bg-gray-100 text-gray-900 hover:bg-gray-200 font-medium">
                  <ShoppingBag className="size-5 mr-2" />
                  거래 시작하기
                </Button>
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* General Products Section */}
      <section className="py-16">
        <div className="container mx-auto px-4">
          <div className="flex items-center justify-between mb-8">
            <div>
              <h2 className="text-3xl font-bold mb-2">인기 거래 상품</h2>
              <p className="text-gray-600">지금 가장 인기 있는 중고거래 상품들</p>
            </div>
            <Link to="/marketplace">
              <Button variant="outline">
                전체보기
              </Button>
            </Link>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {loading ? (
              <div className="col-span-full text-center py-10 text-gray-500">
                실제 데이터를 불러오는 중입니다...
              </div>
            ) : popularProducts.length === 0 ? (
              <div className="col-span-full text-center py-10 text-gray-500">
                등록된 상품이 없습니다.
              </div>
            ) : (
              popularProducts.map((product) => (
                <ProductCard 
                  key={product.id} 
                  product={{ ...product, isCampusOnly: product.isCampusOnly || false }} 
                />
              ))
            )}
          </div>
        </div>
      </section>



    </div>
  );
}