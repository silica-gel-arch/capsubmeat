import { Card, CardContent } from './ui/card';
import { Badge } from './ui/badge';
import { CommunityPost } from '../data/mockData';
import { Eye, Heart, MessageCircle } from 'lucide-react';
import { formatDistanceToNow } from 'date-fns';
import { ko } from 'date-fns/locale';
import { Link } from 'react-router';

interface CommunityPostCardProps {
  post: CommunityPost;
}

export function CommunityPostCard({ post }: CommunityPostCardProps) {
  return (
    <Link to={`/community/post/${post.id}`} className="block">
      <Card className="hover:shadow-md transition-shadow cursor-pointer">
        <CardContent className="pt-4">
          <div className="flex items-start justify-between mb-2">
            <Badge variant="outline">{post.category}</Badge>
            <span className="text-sm text-gray-500">
              {formatDistanceToNow(new Date(post.createdAt), {
                addSuffix: true,
                locale: ko,
              })}
            </span>
          </div>

          <h3 className="font-semibold text-lg mb-3 line-clamp-2">
            {post.title}
          </h3>

          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <div className="flex items-center justify-center size-8 rounded-full bg-blue-100 text-blue-600 font-semibold text-sm">
                {post.author.name[0]}
              </div>
              <div>
                <p className="text-sm font-medium">{post.author.name}</p>
                {post.author.university && (
                  <p className="text-xs text-blue-600 flex items-center gap-1">
                    {post.author.university}
                  </p>
                )}
              </div>
            </div>

            <div className="flex items-center gap-3 text-sm text-gray-500">
              <div className="flex items-center gap-1">
                <Eye className="size-4" />
                <span>{post.views}</span>
              </div>
              <div className="flex items-center gap-1">
                <Heart className="size-4" />
                <span>{post.likes}</span>
              </div>
              <div className="flex items-center gap-1">
                <MessageCircle className="size-4" />
                <span>{post.comments}</span>
              </div>
            </div>
          </div>
        </CardContent>
      </Card>
    </Link>
  );
}