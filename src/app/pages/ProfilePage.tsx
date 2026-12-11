import { useAuth } from '../contexts/AuthContext';
import { useNavigate } from 'react-router';
import { Card, CardContent, CardHeader, CardTitle } from '../components/ui/card';
import { Button } from '../components/ui/button';
import { Avatar, AvatarImage, AvatarFallback } from '../components/ui/avatar';
import { Badge } from '../components/ui/badge';
import {
  Mail,
  GraduationCap,
  ShoppingBag,
  Heart,
  MessageCircle,
  Settings,
  Star,
  MoreVertical,
  Trash2
} from 'lucide-react';
import { useEffect, useState } from 'react';
import { Review, CommunityPost, Product } from '../data/mockData';
import { format } from 'date-fns';
import { ko } from 'date-fns/locale';
import { WriteReviewDialog } from '../components/WriteReviewDialog';
import { AdminProfilePage } from './AdminProfilePage';
import { API_BASE_URL } from '../../lib/api';

export function ProfilePage() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [reviews, setReviews] = useState<Review[]>([]);
  const [products, setProducts] = useState<any[]>([]);
  const [likedProducts, setLikedProducts] = useState<Product[]>([]);
  const [myPosts, setMyPosts] = useState<CommunityPost[]>([]);
  const [writeDialogOpen, setWriteDialogOpen] = useState(false);
  const [loading, setLoading] = useState(true);
  const [openMenuId, setOpenMenuId] = useState<string | null>(null);

  useEffect(() => {
    if (!user) {
      navigate('/');
      return;
    }

    const fetchData = async () => {
      try {
        const [reviewsRes, productsRes, likesRes, postsRes] = await Promise.all([
          fetch(`${API_BASE_URL}/api/users/${user.id}/reviews`),
          fetch(`${API_BASE_URL}/api/products?sellerId=${user.id}`),
          fetch(`${API_BASE_URL}/api/users/${user.id}/likes`),
          fetch(`${API_BASE_URL}/api/users/${user.id}/posts`),
        ]);

        if (reviewsRes.ok) {
          const data = await reviewsRes.json();
          setReviews(data);
        }
        if (productsRes.ok) {
          const data = await productsRes.json();
          setProducts(data);
        }
        if (likesRes.ok) {
          const data = await likesRes.json();
          setLikedProducts(data);
        }
        if (postsRes.ok) {
          const data = await postsRes.json();
          setMyPosts(data);
        }
      } catch (error) {
        console.error('데이터를 불러오는 중 에러 발생:', error);
      } finally {
        setLoading(false);
      }
    };
    fetchData();
  }, [user, navigate]);

  if (!user) {
    return null;
  }

  // 관리자인 경우 관리자 전용 프로필 페이지 표시
  if (user.role === 'admin') {
    return <AdminProfilePage />;
  }

  const myReviews = reviews;

  // 평균 별점 계산
  const averageRating = myReviews.length > 0
    ? (myReviews.reduce((sum, review) => sum + review.rating, 0) / myReviews.length).toFixed(1)
    : '0.0';

  const handleReviewSubmit = (newReview: Review) => {
    setReviews([newReview, ...reviews]);
  };
  const handleDeleteProduct = async (productId: string) => {
    if (!user) return;

    if (!window.confirm('상품을 삭제하시겠습니까?')) return;

    try {
      const res = await fetch(`${API_BASE_URL}/api/products/${productId}`, {
        method: 'DELETE',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          sellerId: user.id,
        }),
      });

      if (res.ok) {
        setProducts(prev =>
          prev.filter(product => product.id !== productId)
        );

        setOpenMenuId(null);
      } else {
        alert('삭제 실패');
      }
    } catch (error) {
      console.error(error);
      alert('삭제 중 오류 발생');
    }
  };

  return (
    <div className="container mx-auto px-4 py-8">
      <div className="max-w-4xl mx-auto">
        <h1 className="text-3xl font-bold mb-8">내 프로필</h1>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {/* Profile Info */}
          <div className="md:col-span-1">
            <Card>
              <CardContent className="pt-6">
                <div className="flex flex-col items-center text-center">
                  <Avatar className="size-24 mb-4">
                    <AvatarImage src={user.avatar} alt={user.name} className="object-cover" />
                    <AvatarFallback className="text-2xl">
                      {user.name[0]}
                    </AvatarFallback>
                  </Avatar>
                  <h2 className="text-xl font-bold mb-2">{user.name}</h2>

                  {/* University Badge */}
                  {user.isUniversityVerified && user.university && (
                    <div className="mb-3">
                      <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-lg bg-blue-600 text-white text-sm font-medium">
                        <GraduationCap className="size-4" />
                        {user.university}
                      </div>
                    </div>
                  )}

                  {/* Average Rating */}
                  {myReviews.length > 0 && (
                    <div className="flex items-center gap-1 mb-2">
                      <Star className="size-4 fill-yellow-400 text-yellow-400" />
                      <span className="font-semibold text-yellow-600">{averageRating}</span>
                      <span className="text-sm text-gray-500">({myReviews.length}개의 후기)</span>
                    </div>
                  )}

                  <div className="w-full space-y-2 text-left mt-4 mb-4">
                    <div className="flex items-center gap-3 text-gray-700">
                      <Mail className="size-5" />
                      <span>{user.email}</span>
                    </div>
                    {user.isUniversityVerified ? (
                      <div className="flex items-center gap-3 text-green-600">
                        <GraduationCap className="size-5" />
                        <span className="font-medium">대학 인증 완료</span>
                      </div>
                    ) : (
                      <div className="flex items-center gap-3 text-gray-500">
                        <GraduationCap className="size-5" />
                        <span>대학 미인증</span>
                      </div>
                    )}
                  </div>
                  <Button variant="outline" className="w-full" onClick={() => navigate('/profile/settings')}>
                    <Settings className="size-4 mr-2" />
                    설정
                  </Button>
                </div>
              </CardContent>
            </Card>
          </div>

          {/* Activity Stats */}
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
                    <div className="rounded-full bg-green-100 size-12 mx-auto flex items-center justify-center mb-2">
                      <Heart className="size-6 text-green-600" />
                    </div>
                    <p className="text-2xl font-bold">{likedProducts.length}</p>
                    <p className="text-sm text-gray-600">관심 목록</p>
                  </div>
                  <div className="text-center">
                    <div className="rounded-full bg-purple-100 size-12 mx-auto flex items-center justify-center mb-2">
                      <MessageCircle className="size-6 text-purple-600" />
                    </div>
                    <p className="text-2xl font-bold">{myPosts.length}</p>
                    <p className="text-sm text-gray-600">작성 글</p>
                  </div>
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>내 판매 상품 ({products.length})</CardTitle>
              </CardHeader>
              <CardContent>
                {products.length === 0 ? (
                  <div className="text-center py-8 text-gray-500">
                    <ShoppingBag className="size-12 mx-auto mb-3 opacity-50" />
                    <p>등록한 상품이 없습니다</p>
                    <Button variant="outline" className="mt-4" onClick={() => navigate('/product/create')}>
                      상품 등록하기
                    </Button>
                  </div>
                ) : (
                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-4">
                    {products.map(product => (
                      <div
                        key={product.id}
                        className="group relative"
                      >
                        <div className="absolute top-2 right-2 z-20">
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();

                              setOpenMenuId(
                                openMenuId === product.id
                                  ? null
                                  : product.id
                              );
                            }}
                            className="bg-white rounded-full p-1 shadow hover:bg-gray-100"
                          >
                            <MoreVertical className="size-4" />
                          </button>

                          {openMenuId === product.id && (
                            <div className="absolute right-0 mt-1 bg-white border rounded-lg shadow-lg w-28">
                              <button
                                type="button"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  handleDeleteProduct(product.id);
                                }}
                                className="flex items-center gap-2 w-full px-3 py-2 text-sm text-red-600 hover:bg-red-50"
                              >
                                <Trash2 className="size-4" />
                                삭제하기
                              </button>
                            </div>
                          )}
                        </div>

                        <div
                          className="cursor-pointer"
                          onClick={() => navigate(`/product/${product.id}`)}
                        >
                          <div className="aspect-square bg-gray-100 rounded-lg mb-2 overflow-hidden">
                            <img
                              src={product.images[0]}
                              alt={product.title}
                              className="w-full h-full object-cover group-hover:scale-105 transition-transform"
                            />
                          </div>

                          <h3 className="font-medium text-sm truncate">
                            {product.title}
                          </h3>

                          <p className="font-bold text-sm">
                            {Number(product.price).toLocaleString()}원
                          </p>

                          <div className="flex items-center gap-2 mt-1">
                            {product.status === 'available' ? (
                              <Badge
                                variant="outline"
                                className="text-[10px] px-1 py-0 border-green-200 text-green-700 bg-green-50"
                              >
                                판매중
                              </Badge>
                            ) : product.status === 'reserved' ? (
                              <Badge
                                variant="outline"
                                className="text-[10px] px-1 py-0 border-yellow-200 text-yellow-700 bg-yellow-50"
                              >
                                예약중
                              </Badge>
                            ) : (
                              <Badge
                                variant="outline"
                                className="text-[10px] px-1 py-0 border-gray-200 text-gray-700 bg-gray-50"
                              >
                                판매완료
                              </Badge>
                            )}
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>관심 목록 ({likedProducts.length})</CardTitle>
              </CardHeader>
              <CardContent>
                {likedProducts.length === 0 ? (
                  <div className="text-center py-8 text-gray-500">
                    <Heart className="size-12 mx-auto mb-3 opacity-50" />
                    <p>관심 상품이 없습니다</p>
                  </div>
                ) : (
                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-4">
                    {likedProducts.map(product => (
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
                        <div className="flex items-center gap-1 mt-1">
                          <Heart className="size-3 fill-red-500 text-red-500" />
                          <span className="text-xs text-gray-500">{product.likes}</span>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>내가 작성한 게시글 ({myPosts.length})</CardTitle>
              </CardHeader>
              <CardContent>
                {myPosts.length === 0 ? (
                  <div className="text-center py-8 text-gray-500">
                    <MessageCircle className="size-12 mx-auto mb-3 opacity-50" />
                    <p>작성한 게시글이 없습니다</p>
                    <Button variant="outline" className="mt-4" onClick={() => navigate('/community/create')}>
                      게시글 작성하기
                    </Button>
                  </div>
                ) : (
                  <div className="space-y-3">
                    {myPosts.map(post => (
                      <div
                        key={post.id}
                        className="flex items-start justify-between gap-3 p-3 rounded-lg hover:bg-gray-50 cursor-pointer transition-colors"
                        onClick={() => navigate(`/community/post/${post.id}`)}
                      >
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center gap-2 mb-1">
                            <Badge variant="outline" className="text-xs shrink-0">{post.category}</Badge>
                            <h4 className="font-medium text-sm truncate">{post.title}</h4>
                          </div>
                          <p className="text-xs text-gray-500 truncate">{post.content}</p>
                        </div>
                        <div className="flex flex-col items-end gap-1 shrink-0 text-xs text-gray-400">
                          <span>댓글 {post.comments}</span>
                          <span>좋아요 {post.likes}</span>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </CardContent>
            </Card>

          </div>
        </div>

        <div className="mt-12">
          <div className="flex items-center justify-between mb-6">
            <h2 className="text-2xl font-bold">받은 후기</h2>
            <Button size="sm" className="bg-blue-600 hover:bg-blue-700" onClick={() => setWriteDialogOpen(true)}>
              후기 작성하기
            </Button>
          </div>

          {myReviews.length === 0 ? (
            <Card>
              <CardContent className="py-12 text-center text-gray-500">
                <Star className="size-12 mx-auto mb-3 opacity-50" />
                <p>아직 받은 후기가 없습니다</p>
              </CardContent>
            </Card>
          ) : (
            <div className="space-y-4">
              {myReviews.map((review) => (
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
                                  className={`size-4 ${star <= review.rating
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
      <WriteReviewDialog
        open={writeDialogOpen}
        onClose={(open) => setWriteDialogOpen(open)}
        onSubmit={handleReviewSubmit}
      />
    </div>
  );
}