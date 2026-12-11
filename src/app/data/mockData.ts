export interface Product {
  id: string;
  title: string;
  price: number;
  description: string;
  category: string;
  images: string[];
  seller: {
    id: string;
    name: string;
    avatar?: string;
    university?: string;
  };
  status: 'available' | 'reserved' | 'sold';
  createdAt: string;
  isCampusOnly: boolean;
  location: string;
  views: number;
  likes: number;
}

export interface CommunityPost {
  id: string;
  title: string;
  content: string;
  author: {
    id: string;
    name: string;
    avatar?: string;
    university?: string;
  };
  category: string;
  createdAt: string;
  views: number;
  likes: number;
  comments: number;
}

export interface Comment {
  id: string;
  postId: string;
  author: {
    id: string;
    name: string;
    avatar?: string;
    university?: string;
  };
  content: string;
  createdAt: string;
  likes: number;
}

export interface Review {
  id: string;
  reviewerId: string;
  reviewerName: string;
  reviewerUniversity?: string;
  revieweeId: string;
  revieweeName: string;
  rating: number;
  content: string;
  productTitle: string;
  createdAt: string;
  tradeType: 'buyer' | 'seller';
}

export const universities = [
  '서울대학교',
  '연세대학교',
  '고려대학교',
  '성균관대학교',
  '한양대학교',
  '중앙대학교',
  '경희대학교',
  '이화여자대학교',
  '서강대학교',
  '카이스트',
];

export const mockReviews: Review[] = [
  {
    id: 'r1',
    reviewerId: 'student1',
    reviewerName: '대학생',
    reviewerUniversity: '연세대학교',
    revieweeId: 'admin',
    revieweeName: '관리자',
    rating: 5,
    content: '친절하고 물건 상태도 설명 그대로였습니다. 거래 시간도 잘 지켜주셨어요. 믿고 거래할 수 있는 분입니다!',
    productTitle: 'MacBook Pro 14" M1 Pro',
    createdAt: '2026-03-25T14:20:00Z',
    tradeType: 'buyer',
  },
  {
    id: 'r2',
    reviewerId: 'user1',
    reviewerName: '일반사용자',
    reviewerUniversity: undefined,
    revieweeId: 'admin',
    revieweeName: '관리자',
    rating: 4,
    content: '물건 상태 좋았고 거래도 깔끔하게 진행되었습니다. 감사합니다.',
    productTitle: '무선 이어폰',
    createdAt: '2026-03-20T10:15:00Z',
    tradeType: 'buyer',
  },
  {
    id: 'r3',
    reviewerId: 'admin',
    reviewerName: '관리자',
    reviewerUniversity: '서울대학교',
    revieweeId: 'student1',
    revieweeName: '대학생',
    rating: 5,
    content: '빠른 응답과 약속 시간 잘 지켜주셔서 감사했습니다. 다음에도 거래하고 싶네요!',
    productTitle: '전공 교재 세트 (경영학)',
    createdAt: '2026-03-28T16:30:00Z',
    tradeType: 'buyer',
  },
  {
    id: 'r4',
    reviewerId: 'user1',
    reviewerName: '일반사용자',
    reviewerUniversity: undefined,
    revieweeId: 'student1',
    revieweeName: '대학생',
    rating: 5,
    content: '매너가 좋으시고 물건도 꼼꼼하게 포장해주셨어요. 추천합니다!',
    productTitle: '아이패드 에어 5세대',
    createdAt: '2026-04-01T11:00:00Z',
    tradeType: 'buyer',
  },
  {
    id: 'r5',
    reviewerId: 'admin',
    reviewerName: '관리자',
    reviewerUniversity: '서울대학교',
    revieweeId: 'user1',
    revieweeName: '일반사용자',
    rating: 4,
    content: '자전거 상태도 좋고 설명도 자세히 해주셨습니다. 좋 거래였어요.',
    productTitle: '자전거 (삼천리 하이브리드)',
    createdAt: '2026-03-29T09:45:00Z',
    tradeType: 'buyer',
  },
  {
    id: 'r6',
    reviewerId: 'student1',
    reviewerName: '대학생',
    reviewerUniversity: '연세대학교',
    revieweeId: 'user1',
    revieweeName: '일반사용자',
    rating: 5,
    content: '신속한 답변과 약속 시간 잘 지켜주셔서 좋았습니다. 감사합니다!',
    productTitle: '스탠드 조명',
    createdAt: '2026-04-02T14:00:00Z',
    tradeType: 'seller',
  },
  {
    id: 'r7',
    reviewerId: 'user1',
    reviewerName: '일반사용자',
    reviewerUniversity: undefined,
    revieweeId: 'admin',
    revieweeName: '관리자',
    rating: 3,
    content: '물건은 괜찮았는데 약속 시간에 조금 늦으셨어요. 그래도 거래는 잘 마무리됐습니다.',
    productTitle: '무선 키보드 마우스',
    createdAt: '2026-03-31T17:20:00Z',
    tradeType: 'buyer',
  },
  {
    id: 'r8',
    reviewerId: 'student1',
    reviewerName: '대학생',
    reviewerUniversity: '연세대학교',
    revieweeId: 'admin',
    revieweeName: '관리자',
    rating: 5,
    content: '최고의 판매자입니다! 물건 상태 완벽하고 응대도 친절하셨어요.',
    productTitle: '게이밍 키보드',
    createdAt: '2026-03-26T13:30:00Z',
    tradeType: 'buyer',
  },
];

export const mockProducts: Product[] = [
  {
    id: '1',
    title: 'MacBook Pro 14\" M1 Pro',
    price: 1800000,
    description: '2021년 모델, 16GB RAM, 512GB SSD. 사용감 거의 없고 상태 매우 좋습니다. 케이스와 충전기 포함.',
    category: '전자기기',
    images: ['https://images.unsplash.com/photo-1517336714731-489689fd1ca8?w=800&h=800&fit=crop'],
    seller: {
      id: 'u1',
      name: '김철수',
      university: '서울대학교',
    },
    status: 'available',
    createdAt: '2026-04-01T10:00:00Z',
    isCampusOnly: true,
    location: '서울대학교 정문',
    views: 124,
    likes: 15,
  },
  {
    id: '2',
    title: '전공 교재 세트 (경영학)',
    price: 45000,
    description: '경영학 원론, 마케팅 관리, 재무관리 교재 세트입니다. 밑줄 약간 있지만 깨끗합니다.',
    category: '도서',
    images: ['https://images.unsplash.com/photo-1544947950-fa07a98d237f?w=800&h=800&fit=crop'],
    seller: {
      id: 'u2',
      name: '이영희',
      university: '연세대학교',
    },
    status: 'available',
    createdAt: '2026-03-30T14:30:00Z',
    isCampusOnly: true,
    location: '연세대 도서관 앞',
    views: 89,
    likes: 8,
  },
  {
    id: '3',
    title: '아이패드 에어 5세대 + 애플펜슬',
    price: 650000,
    description: '올해 초 구매한 아이패드 에어입니다. 애플펜슬 2세대 포함. 스크린 보호필름 부착되어 있습니다.',
    category: '전자기기',
    images: ['https://images.unsplash.com/photo-1544244015-0df4b3ffc6b0?w=800&h=800&fit=crop'],
    seller: {
      id: 'u3',
      name: '박민수',
    },
    status: 'available',
    createdAt: '2026-04-02T09:15:00Z',
    isCampusOnly: false,
    location: '강남구',
    views: 256,
    likes: 32,
  },
  {
    id: '4',
    title: '자전거 (삼천리 하이브리드)',
    price: 120000,
    description: '1년 사용한 자전거입니다. 정기 점검 받았고 상태 좋습니다. 학교 통학용으로 딱입니다.',
    category: '스포츠/레저',
    images: ['https://images.unsplash.com/photo-1485965120184-e220f721d03e?w=800&h=800&fit=crop'],
    seller: {
      id: 'u4',
      name: '최지훈',
      university: '고려대학교',
    },
    status: 'reserved',
    createdAt: '2026-03-28T16:20:00Z',
    isCampusOnly: true,
    location: '고려대 후문',
    views: 145,
    likes: 12,
  },
  {
    id: '5',
    title: '무선 키보드 + 마우스 세트',
    price: 35000,
    description: '로지텍 무선 키보드와 마우스 세트입니다. 거의 새것이고 배터리 포함입니다.',
    category: '전자기기',
    images: ['https://images.unsplash.com/photo-1587829741301-dc798b83add3?w=800&h=800&fit=crop'],
    seller: {
      id: 'u5',
      name: '정수진',
    },
    status: 'available',
    createdAt: '2026-04-03T08:00:00Z',
    isCampusOnly: false,
    location: '서울 전지역',
    views: 67,
    likes: 5,
  },
  {
    id: '6',
    title: '스탠드 조명 (학습용)',
    price: 25000,
    description: 'LED 스탠드 조명입니다. 밝기 조절 가능하고 USB 충전 포트도 있습니다.',
    category: '가구/인테리어',
    images: ['https://images.unsplash.com/photo-1507473885765-e6ed057f782c?w=800&h=800&fit=crop'],
    seller: {
      id: 'u6',
      name: '강민지',
      university: '성균관대학교',
    },
    status: 'available',
    createdAt: '2026-04-01T12:45:00Z',
    isCampusOnly: true,
    location: '성균관대 기숙사',
    views: 45,
    likes: 3,
  },
];

export const mockCommunityPosts: CommunityPost[] = [
  {
    id: '1',
    title: '서울대 맛집 추천해주세요!',
    content: '학교 근처에서 혼밥하기 좋은 맛집 있을까요? 가격대는 만원 이하면 좋겠습니다.',
    author: {
      id: 'u1',
      name: '김철수',
      university: '서울대학교',
    },
    category: '자유게시판',
    createdAt: '2026-04-03T09:30:00Z',
    views: 342,
    likes: 28,
    comments: 15,
  },
  {
    id: '2',
    title: '기말고사 스터디 모집합니다',
    content: '경영학 원론 과목 같이 공부하실 분 구합니다. 주 2-3회 정도 모여서 스터디 하려고 합니다.',
    author: {
      id: 'u2',
      name: '이영희',
      university: '연세대학교',
    },
    category: '자유게시판',
    createdAt: '2026-04-02T15:20:00Z',
    views: 189,
    likes: 12,
    comments: 8,
  },
  {
    id: '3',
    title: '중고 거래 사기 조심하세요',
    content: '최근 캠퍼스 중고거래에서 사기 당했습니다. 직거래 원칙을 지키시고, 계좌이체는 절대 하지 마세요.',
    author: {
      id: 'u7',
      name: '홍길동',
    },
    category: '자유게시판',
    createdAt: '2026-04-01T18:00:00Z',
    views: 567,
    likes: 45,
    comments: 23,
  },
  {
    id: '4',
    title: '동아리 신입 회원 모집',
    content: '코딩 동아리에서 신입 회원을 모집합니다. 프로그래밍에 관심 있는 분들은 누구나 환영합니다!',
    author: {
      id: 'u8',
      name: '박서준',
      university: '고려대학교',
    },
    category: '자유게시판',
    createdAt: '2026-03-31T14:30:00Z',
    views: 234,
    likes: 18,
    comments: 11,
  },
  {
    id: '5',
    title: '기숙사 Wi-Fi가 너무 느려요',
    content: '최근 기숙사에서 인터넷 속도가 너무 느린데 저만 그런가요? 같은 증상 있으신 분 계신가요?',
    author: {
      id: 'u9',
      name: '최민수',
      university: '서울대학교',
    },
    category: '질문게시판',
    createdAt: '2026-04-04T10:15:00Z',
    views: 156,
    likes: 9,
    comments: 12,
  },
  {
    id: '6',
    title: '수강신청 팁 좀 알려주세요',
    content: '다음 학기 수강신청 처음인데 어떻게 준비해야 하나요? 선배님들 조언 부탁드립니다.',
    author: {
      id: 'u10',
      name: '정유진',
      university: '연세대학교',
    },
    category: '질문게시판',
    createdAt: '2026-04-03T16:40:00Z',
    views: 278,
    likes: 22,
    comments: 18,
  },
  {
    id: '7',
    title: '공학수학 시험 범위 어디까지인가요?',
    content: '중간고사 범위가 3장까지인가요 4장까지인가요? 교수님께서 말씀하신 게 헷갈려서요.',
    author: {
      id: 'u11',
      name: '강태현',
      university: '고려대학교',
    },
    category: '질문게시판',
    createdAt: '2026-04-02T09:20:00Z',
    views: 123,
    likes: 7,
    comments: 5,
  },
  {
    id: '8',
    title: '학생증 분실 재발급 절차 안내',
    content: '학생증 분실 시 학생지원팀(본관 2층)에서 재발급 가능합니다. 신분증과 재발급 수수료 5,000원 필요하며, 당일 발급됩니다.',
    author: {
      id: 'u12',
      name: '김나영',
      university: '성균관대학교',
    },
    category: '정보게시판',
    createdAt: '2026-04-04T08:30:00Z',
    views: 445,
    likes: 38,
    comments: 6,
  },
  {
    id: '9',
    title: '2026년 1학기 학사일정 총정리',
    content: '중간고사: 4/15-4/19, 기말고사: 6/10-6/14, 방학: 6/20부터. 수강신청 정정기간은 3/4-3/8까지입니다.',
    author: {
      id: 'u13',
      name: '이준호',
      university: '한양대학교',
    },
    category: '정보게시판',
    createdAt: '2026-04-03T11:00:00Z',
    views: 892,
    likes: 76,
    comments: 15,
  },
  {
    id: '10',
    title: '교내 무료 프린트 가능한 곳 정리',
    content: '중앙도서관 2층, 학생회관 1층, 각 단과대학 학생회실에서 무료 프린트 가능합니다. 학기당 200장까지 무료입니다.',
    author: {
      id: 'u14',
      name: '박지원',
      university: '이화여자대학교',
    },
    category: '정보게시판',
    createdAt: '2026-04-01T13:45:00Z',
    views: 634,
    likes: 52,
    comments: 9,
  },
  {
    id: '11',
    title: '대학원 진학 vs 취업 고민',
    content: '4학년인데 대학원 갈지 취업할지 너무 고민됩니다. 같은 고민하시는 분들 의견 나눠요.',
    author: {
      id: 'u15',
      name: '조민석',
      university: '서강대학교',
    },
    category: '질문게시판',
    createdAt: '2026-03-30T19:25:00Z',
    views: 412,
    likes: 31,
    comments: 27,
  },
  {
    id: '12',
    title: '장학금 신청 꿀팁 공유합니다',
    content: '교내 장학금, 교외 장학금 신청 방법과 합격 팁을 정리했습니다. 필요하신 분들께 도움이 되길 바랍니다.',
    author: {
      id: 'u16',
      name: '한서연',
      university: '중앙대학교',
    },
    category: '정보게시판',
    createdAt: '2026-03-29T14:10:00Z',
    views: 756,
    likes: 68,
    comments: 21,
  },
];

export const mockComments: Comment[] = [
  {
    id: 'c1',
    postId: '1',
    author: {
      id: 'u3',
      name: '박민수',
      university: '서울대학교',
    },
    content: '후문 쪽에 있는 김밥천국 추천드려요! 가성비 최고입니다.',
    createdAt: '2026-04-03T10:15:00Z',
    likes: 5,
  },
  {
    id: 'c2',
    postId: '1',
    author: {
      id: 'u4',
      name: '최지훈',
    },
    content: '정문 근처 돈까스 집도 괜찮아요. 8천원에 양도 많습니다.',
    createdAt: '2026-04-03T11:30:00Z',
    likes: 3,
  },
  {
    id: 'c3',
    postId: '1',
    author: {
      id: 'u5',
      name: '정수진',
      university: '서울대학교',
    },
    content: '학생회관 3층 식당 추천합니다. 학생식당이라 저렴하고 맛있어요!',
    createdAt: '2026-04-03T14:20:00Z',
    likes: 8,
  },
  {
    id: 'c4',
    postId: '2',
    author: {
      id: 'u6',
      name: '강민지',
      university: '연세대학교',
    },
    content: '저도 같은 과목 듣는데 참여하고 싶어요! 연락 부탁드립니다.',
    createdAt: '2026-04-02T16:00:00Z',
    likes: 2,
  },
  {
    id: 'c5',
    postId: '2',
    author: {
      id: 'u7',
      name: '홍길동',
    },
    content: '스터디 인원은 몇 명 정도 생각하시나요?',
    createdAt: '2026-04-02T17:45:00Z',
    likes: 1,
  },
  {
    id: 'c6',
    postId: '3',
    author: {
      id: 'u8',
      name: '박서준',
      university: '고려대학교',
    },
    content: '저도 비슷한 경험 있어요. 꼭 직거래 하세요. 안전거래가 최우선입니다.',
    createdAt: '2026-04-01T19:30:00Z',
    likes: 12,
  },
  {
    id: 'c7',
    postId: '3',
    author: {
      id: 'u9',
      name: '최민수',
    },
    content: '신고는 하셨나요? 다른 피해자가 생기지 않도록 신고하시는 게 좋을 것 같아요.',
    createdAt: '2026-04-01T20:15:00Z',
    likes: 7,
  },
  {
    id: 'c8',
    postId: '5',
    author: {
      id: 'u10',
      name: '정유진',
      university: '서울대학교',
    },
    content: '저희 층도 똑같아요. 기숙사 관리실에 문의 넣었는데 곧 개선된대요.',
    createdAt: '2026-04-04T11:00:00Z',
    likes: 4,
  },
  {
    id: 'c9',
    postId: '6',
    author: {
      id: 'u11',
      name: '강태현',
    },
    content: '인기 강의는 정각에 바로 클릭해야 해요. 미리 장바구니에 담아두는 것도 팁입니다.',
    createdAt: '2026-04-03T17:20:00Z',
    likes: 6,
  },
  {
    id: 'c10',
    postId: '6',
    author: {
      id: 'u12',
      name: '김나영',
      university: '연세대학교',
    },
    content: '에브리타임에서 강의평 미리 확인하시는 것도 추천드려요!',
    createdAt: '2026-04-03T18:00:00Z',
    likes: 9,
  },
  {
    id: 'c11',
    postId: '8',
    author: {
      id: 'u13',
      name: '이준호',
    },
    content: '유용한 정보 감사합니다! 혹시 사진이 필요한가요?',
    createdAt: '2026-04-04T09:00:00Z',
    likes: 3,
  },
  {
    id: 'c12',
    postId: '9',
    author: {
      id: 'u14',
      name: '박지원',
      university: '한양대학교',
    },
    content: '정리해주셔서 감사합니다! 캘린더에 저장했어요.',
    createdAt: '2026-04-03T12:30:00Z',
    likes: 5,
  },
];

export const categories = [
  '전체',
  '교재',
  '전공서적',
  '학용품',
  '전자기기',
  '도서',
  '가구/인테리어',
  '의류/잡화',
  '스포츠/레저',
  '생활용품',
  '기타',
];

export interface MockUser {
  id: string;
  loginId: string;
  name: string;
  email: string;
  role: 'user' | 'admin';
  status: 'active' | 'suspended';
  joinDate: string;
  profileImageUrl?: string;
}

export const initialUsers: MockUser[] = [
  { id: '1', loginId: 'user1', name: '김철수', email: 'user1@test.com', role: 'user', status: 'active', joinDate: '2026-04-28', profileImageUrl: '/images/profiles/kim.png' },
  { id: '2', loginId: 'user2', name: '이영희', email: 'user2@test.com', role: 'user', status: 'active', joinDate: '2026-04-28', profileImageUrl: '/images/profiles/lee.png' },
  { id: '3', loginId: 'user3', name: '박민수', email: 'user3@test.com', role: 'user', status: 'active', joinDate: '2026-04-28', profileImageUrl: '/images/profiles/park.png' },
  { id: '4', loginId: 'user4', name: '최지훈', email: 'user4@test.com', role: 'user', status: 'active', joinDate: '2026-04-28', profileImageUrl: '/images/profiles/choi.png' },
  { id: '5', loginId: 'user5', name: '정수진', email: 'user5@test.com', role: 'user', status: 'active', joinDate: '2026-04-28' },
  { id: '6', loginId: 'user6', name: '강민지', email: 'user6@test.com', role: 'user', status: 'active', joinDate: '2026-04-28' },
  { id: '7', loginId: 'admin', name: '관리자', email: 'admin@test.com', role: 'admin', status: 'active', joinDate: '2026-04-28' },
];

export const getStoredUsers = (): MockUser[] => {
  try {
    const saved = localStorage.getItem('admin_users');
    if (saved) {
      const parsed = JSON.parse(saved);
      if (Array.isArray(parsed) && parsed.length > 0) {
        return parsed;
      }
    }
  } catch (e) {
    console.error('Failed to parse admin_users from localStorage', e);
  }
  return initialUsers;
};

export const saveStoredUsers = (users: MockUser[]) => {
  try {
    localStorage.setItem('admin_users', JSON.stringify(users));
  } catch (e) {
    console.error('Failed to save admin_users to localStorage', e);
  }
};
