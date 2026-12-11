import { Link } from 'react-router';
import { Card, CardContent } from './ui/card';
import { Badge } from './ui/badge';
import { Product } from '../data/mockData';
import { Eye, Heart, GraduationCap } from 'lucide-react';
interface ProductCardProps {
  product: Product;
  onClick?: () => void;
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

export function ProductCard({ product, onClick }: ProductCardProps) {

  const cardProps = { 
    to: `/product/${product.id}`, 
    className: "block h-full" 
  };

  return (
    <Link {...cardProps} onClick={onClick}>
      <Card className="flex flex-col h-full overflow-hidden hover:shadow-lg transition-shadow cursor-pointer">
        <div className="relative aspect-[4/5] shrink-0 bg-gray-100">
          <img
            src={product.images[0]}
            alt={product.title}
            className="w-full h-full object-cover"
          />
        </div>
        <CardContent className="px-4 pb-4 pt-3 flex flex-col flex-1 relative">
          <div className="flex items-center gap-2 mb-3 shrink-0">
            <Badge className={`${statusColor[product.status]} text-white`}>
              {statusText[product.status]}
            </Badge>
          </div>
          <h3 className="font-semibold text-lg mb-1 line-clamp-1 shrink-0">
            {product.title}
          </h3>
          
          <div className="flex flex-col flex-1 mt-1">
            <p className="text-2xl font-bold text-blue-600 mb-2 shrink-0">
              {product.price.toLocaleString()}원
            </p>
            <div className="mt-auto">
              <p className="text-sm text-gray-600 mb-1 line-clamp-1">{product.location}</p>
              {product.seller.university && (
                <p className="flex items-center text-sm text-blue-600 mb-1 line-clamp-1">
                  <GraduationCap className="size-3.5 mr-1 shrink-0" />
                  {product.seller.university}
                </p>
              )}
            </div>
          </div>
          
          <div className="flex items-center gap-4 text-sm text-gray-500 mt-3 pt-3 border-t border-gray-100 shrink-0">
            <div className="flex items-center gap-1">
              <Eye className="size-4" />
              <span>{product.views}</span>
            </div>
            <div className="flex items-center gap-1">
              <Heart className="size-4" />
              <span>{product.likes}</span>
            </div>
          </div>
        </CardContent>
      </Card>
    </Link>
  );
}