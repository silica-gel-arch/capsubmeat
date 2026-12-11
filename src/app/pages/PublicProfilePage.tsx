import { useParams, useNavigate } from 'react-router';
import { Card, CardContent, CardHeader, CardTitle } from '../components/ui/card';
import { Button } from '../components/ui/button';
import { Avatar, AvatarImage, AvatarFallback } from '../components/ui/avatar';
import { Badge } from '../components/ui/badge';
import { 
  GraduationCap, 
  ShoppingBag,
  Star,
  ArrowLeft,
  MessageCircle
} from 'lucide-react';
import { useEffect, useState } from 'react';
import { format } from 'date-fns';
import { ko } from 'date-fns/locale';
import { API_BASE_URL } from '../../lib/api';
import { Review, CommunityPost } from '../data/mockData';

interface PublicProfile {
  id: string;
  name: string;
  university?: string;
  avatar?: string;
  isUniversityVerified: boolean;
}

export function PublicProfilePage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [profile, setProfile] = useState<PublicProfile | null>(null);
  const [reviews, setReviews] = useState<Review[]>([]);
  const [products, setProducts] = useState<any[]>([]);
  const [posts, setPosts] = useState<CommunityPost[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!id) return;

    const fetchProfileData = async () => {
      try {
        const [profileRes, reviewsRes, productsRes, postsRes] = await Promise.all([
          fetch(`${API_BASE_URL}/api/users/${id}/profile`),
          fetch(`${API_BASE_URL}/api/users/${id}/reviews`),
          fetch(`${API_BASE_URL}/api/products?sellerId=${id}`),
          fetch(`${API_BASE_URL}/api/users/${id}/posts`)
        ]);

        if (profileRes.ok) {
          setProfile(await profileRes.json());
        }
        if (reviewsRes.ok) {
          setReviews(await reviewsRes.json());
        }
        if (productsRes.ok) {
          setProducts(await productsRes.json());
        }
        if (postsRes.ok) {
          setPosts(await postsRes.json());
        }
      } catch (error) {
        console.error('프로필 정보를 불러오는 중 에러 발생:', error);
      } finally {
        setLoading(false);
      }
    };
    fetchProfileData();
  }, [id]);

  if (loading) {
    return <div className="py-20 text-center text-gray-500">프로필을 불러오는 중입니다...</div>;
  }

  if (!profile) {
    return (
      <div className="container mx-auto px-4 py-16 text-center">
        <h2 className="text-2xl font-bold mb-4">프로필을 찾을 수 없습니다</h2>
        <Button onClick={() => navigate(-1)}>
          <ArrowLeft className="size-4 mr-2" />
          돌아가기
        </Button>
      </div>
    );
  }

  const averageRating = reviews.length > 0
    ? (reviews.reduce((sum, review) => sum + review.rating, 0) / reviews.length).toFixed(1)
    : '0.0';

  return (
    <div className="container mx-auto px-4 py-8">
      <div className="max-w-4xl mx-auto">
        <Button variant="ghost" onClick={() => navigate(-1)} className="mb-4 -ml-2">
          <ArrowLeft className="size-4 mr-2" />
          돌아가기
        </Button>
        <h1 className="text-3xl font-bold mb-8">판매자 프로필</h1>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <div className="md:col-span-1">
            <Card>
              <CardContent className="pt-6">
                <div className="flex flex-col items-center text-center">
                  <Avatar className="size-24 mb-4">
                    <AvatarImage src={profile.avatar} alt={profile.name} className="object-cover" />
                    <AvatarFallback className="text-2xl">
                      {profile.name[0]}
                    </AvatarFallback>
                  </Avatar>
                  <h2 className="text-xl font-bold mb-2">{profile.name}</h2>
                  
                  {profile.isUniversityVerified && profile.university && (
                    <div className="mb-3">
                      <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-lg bg-blue-600 text-white text-sm font-medium">
                        <GraduationCap className="size-4" />
                        {profile.university}
                      </div>
                    </div>
                  )}
                  
                  {reviews.length > 0 && (
                    <div className="flex items-center gap-1 mb-2">
                      <Star className="size-4 fill-yellow-400 text-yellow-400" />
                      <span className="font-semibold text-yellow-600">{averageRating}</span>
                      <span className="text-sm text-gray-500">({reviews.length}개의 후기)</span>
                    </div>
                  )}
                  
                  <div className="w-full mt-4 mb-4">
                    <Button className="w-full" onClick={() => navigate(`/chat?partnerId=${profile.id}`)}>
                      <MessageCircle className="size-4 mr-2" />
                      채팅하기
                    </Button>
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>

          <div className="md:col-span-2 space-y-6">
            <Card>
              <CardHeader>
                <CardTitle>활동 통계</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="grid grid-cols-3 gap-4">
                  <div className="text-center">
                    <div className="rounded-full bg-blue-100 size-12 mx-auto flex items-center justify-center mb-2">
                      <ShoppingBag className="size-6 text-blue-600" />
                    </div>
                    <p className="text-2xl font-bold">{products.length}</p>
                    <p className="text-sm text-gray-600">판매 상품</p>
                  </div>
                  <div className="text-center">
                    <div className="rounded-full bg-purple-100 size-12 mx-auto flex items-center justify-center mb-2">
                      <MessageCircle className="size-6 text-purple-600" />
                    </div>
                    <p className="text-2xl font-bold">{posts.length}</p>
                    <p className="text-sm text-gray-600">작성 글</p>
                  </div>
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>판매 상품 ({products.length})</CardTitle>
              </CardHeader>
              <CardContent>
                {products.length === 0 ? (
                  <div className="text-center py-8 text-gray-500">
                    <ShoppingBag className="size-12 mx-auto mb-3 opacity-50" />
                    <p>등록한 상품이 없습니다</p>
                  </div>
                ) : (
                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-4">
                    {products.map(product => (
                      <div 
                        key={product.id} 
                        className="group cursor-pointer"
                        onClick={() => navigate(`/product/${product.id}`)}
                      >
                        <div className="aspect-square bg-gray-100 rounded-lg mb-2 overflow-hidden">
                          <img 
                            src={product.images[0]} 
                            alt={product.title}
                            className="w-full h-full object-cover group-hover:scale-105 transition-transform"
                          />
                        </div>
                        <h3 className="font-medium text-sm truncate">{product.title}</h3>
                        <p className="font-bold text-sm">{Number(product.price).toLocaleString()}원</p>
                        <div className="flex items-center gap-2 mt-1">
                          {product.status === 'available' ? (
                            <Badge variant="outline" className="text-[10px] px-1 py-0 border-green-200 text-green-700 bg-green-50">판매중</Badge>
                          ) : product.status === 'reserved' ? (
                            <Badge variant="outline" className="text-[10px] px-1 py-0 border-yellow-200 text-yellow-700 bg-yellow-50">예약중</Badge>
                          ) : (
                            <Badge variant="outline" className="text-[10px] px-1 py-0 border-gray-200 text-gray-700 bg-gray-50">판매완료</Badge>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </CardContent>
            </Card>

            <div className="mt-8">
              <h2 className="text-2xl font-bold mb-6">받은 후기</h2>
              {reviews.length === 0 ? (
                <Card>
                  <CardContent className="py-12 text-center text-gray-500">
                    <Star className="size-12 mx-auto mb-3 opacity-50" />
                    <p>아직 받은 후기가 없습니다</p>
                  </CardContent>
                </Card>
              ) : (
                <div className="space-y-4">
                  {reviews.map((review) => (
                    <Card key={review.id}>
                      <CardContent className="pt-6">
                        <div className="flex items-start gap-4">
                          <Avatar className="size-12">
                            <AvatarFallback>{review.reviewerName[0]}</AvatarFallback>
                          </Avatar>
                          <div className="flex-1">
                            <div className="flex items-center justify-between mb-2">
                              <div>
                                <div className="flex items-center gap-2 mb-1">
                                  <span className="font-semibold">{review.reviewerName}</span>
                                  {review.reviewerUniversity && (
                                    <Badge variant="outline" className="text-xs">
                                      <GraduationCap className="size-3 mr-1" />
                                      {review.reviewerUniversity}
                                    </Badge>
                                  )}
                                </div>
                                <div className="flex items-center gap-1 mb-1">
                                  {[1, 2, 3, 4, 5].map((star) => (
                                    <Star
                                      key={star}
                                      className={`size-4 ${
                                        star <= review.rating
                                          ? 'fill-yellow-400 text-yellow-400'
                                          : 'text-gray-300'
                                      }`}
                                    />
                                  ))}
                                </div>
                              </div>
                              <span className="text-sm text-gray-500">
                                {format(new Date(review.createdAt), 'yyyy.MM.dd', { locale: ko })}
                              </span>
                            </div>
                            <p className="text-sm text-gray-600 mb-2">
                              {review.productTitle} 거래
                            </p>
                            <p className="text-gray-700">{review.content}</p>
                          </div>
                        </div>
                      </CardContent>
                    </Card>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
