import { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '../components/ui/card';
import { HelpCircle, ChevronDown, ChevronUp } from 'lucide-react';

interface FAQ {
  id: string;
  category: string;
  question: string;
  answer: string;
}

const mockFAQs: FAQ[] = [
  {
    id: '1',
    category: '회원가입',
    question: '회원가입은 어떻게 하나요?',
    answer: '상단 로그인/회원가입 버튼을 클릭하시면 간편하게 회원가입을 진행하실 수 있습니다. 이메일과 비밀번호만 있으면 바로 가입 가능합니다.',
  },
  {
    id: '2',
    category: '대학 인증',
    question: '대학 인증은 어떻게 하나요?',
    answer: '프로필 페이지에서 "대학 인증하기" 버튼을 클릭하여 학교 이메일 또는 학생증을 통해 인증하실 수 있습니다. 인증 후 캠퍼스 전용 거래를 이용하실 수 있습니다.',
  },
  {
    id: '3',
    category: '거래',
    question: '거래는 어떻게 진행되나요?',
    answer: '원하는 물품의 상세 페이지에서 "판매자에게 문의하기" 버튼을 클릭하여 채팅을 시작하실 수 있습니다. 판매자와 직접 소통하여 거래 장소와 시간을 정하세요.',
  },
  {
    id: '4',
    category: '거래',
    question: '안전한 거래를 위한 팁이 있나요?',
    answer: '공개된 장소에서 직거래하고, 상품을 직접 확인한 후 거래하세요. 선입금이나 계좌이체는 사기의 위험이 있으니 주의하시기 바랍니다. 캠퍼스 전용 거래는 학교 내에서 만나면 더욱 안전합니다.',
  },
  {
    id: '5',
    category: '캠퍼스 전용',
    question: '캠퍼스 전용 거래는 무엇인가요?',
    answer: '대학 인증을 완료한 학생들끼리만 이용할 수 있는 거래 서비스입니다. 같은 학교 학생들과 교재, 자전거 등을 안전하게 거래할 수 있습니다.',
  },
  {
    id: '6',
    category: '물품 등록',
    question: '물품은 몇 개까지 등록할 수 있나요?',
    answer: '물품 등록 개수에는 제한이 없습니다. 다만, 허위 매물이나 부적절한 물품을 등록하실 경우 제재를 받으실 수 있습니다.',
  },
  {
    id: '7',
    category: '게시판',
    question: '게시판에서는 어떤 활동을 할 수 있나요?',
    answer: '게시판에서는 자유롭게 글을 작성하고 다른 사용자들과 소통할 수 있습니다. 맛집 추천, 스터디 모집, 정보 공유 등 다양한 주제로 활동하실 수 있습니다.',
  },
  {
    id: '8',
    category: '결제',
    question: '결제는 어떻게 하나요?',
    answer: '마켓은 중개 플랫폼으로, 직접 결제 시스템을 제공하지 않습니다. 판매자와 구매자가 직접 만나 현금 거래하는 것을 권장합니다.',
  },
];

export function FAQPage() {
  const [openId, setOpenId] = useState<string | null>(null);
  const [selectedCategory, setSelectedCategory] = useState<string>('전체');

  const toggleFAQ = (id: string) => {
    setOpenId(openId === id ? null : id);
  };

  const categories = ['전체', ...Array.from(new Set(mockFAQs.map((faq) => faq.category)))];

  const filteredFAQs =
    selectedCategory === '전체'
      ? mockFAQs
      : mockFAQs.filter((faq) => faq.category === selectedCategory);

  return (
    <div className="container mx-auto px-4 py-8">
      <div className="max-w-4xl mx-auto">
        <div className="flex items-center gap-3 mb-8">
          <div className="bg-blue-100 rounded-full p-3">
            <HelpCircle className="size-6 text-blue-600" />
          </div>
          <div>
            <h1 className="text-3xl font-bold">자주 묻는 질문</h1>
            <p className="text-gray-600 mt-1">궁금하신 내용을 빠르게 찾아보세요</p>
          </div>
        </div>

        <div className="mb-6">
          <div className="flex flex-wrap gap-2">
            {categories.map((category) => (
              <button
                key={category}
                onClick={() => {
                  setSelectedCategory(category);
                  setOpenId(null);
                }}
                className={`px-3 py-1 rounded-full text-sm font-medium transition-colors cursor-pointer ${
                  selectedCategory === category
                    ? 'bg-blue-600 text-white'
                    : 'bg-blue-50 text-blue-600 hover:bg-blue-100'
                }`}
              >
                {category}
              </button>
            ))}
          </div>
        </div>

        <div className="space-y-3">
          {filteredFAQs.map((faq) => (
            <Card
              key={faq.id}
              className="cursor-pointer hover:shadow-md transition-shadow"
              onClick={() => toggleFAQ(faq.id)}
            >
              <CardHeader className="pb-3">
                <div className="flex items-start justify-between gap-4">
                  <div className="flex-1">
                    <div className="flex items-center gap-2 mb-1">
                      <span className="text-xs font-medium text-blue-600 bg-blue-50 px-2 py-1 rounded">
                        {faq.category}
                      </span>
                    </div>
                    <CardTitle className="text-lg font-semibold flex items-center gap-2">
                      <span className="text-blue-600">Q.</span>
                      {faq.question}
                    </CardTitle>
                  </div>
                  {openId === faq.id ? (
                    <ChevronUp className="size-5 text-gray-500 flex-shrink-0" />
                  ) : (
                    <ChevronDown className="size-5 text-gray-500 flex-shrink-0" />
                  )}
                </div>
              </CardHeader>
              {openId === faq.id && (
                <CardContent className="pt-0">
                  <div className="bg-gray-50 rounded-lg p-4">
                    <p className="text-gray-700 flex gap-2">
                      <span className="text-green-600 font-semibold">A.</span>
                      <span>{faq.answer}</span>
                    </p>
                  </div>
                </CardContent>
              )}
            </Card>
          ))}
        </div>
      </div>
    </div>
  );
}