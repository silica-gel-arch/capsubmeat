import { useState, useEffect } from "react";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "../components/ui/card";
import { Button } from "../components/ui/button";
import { Input } from "../components/ui/input";
import { Label } from "../components/ui/label";
import { Textarea } from "../components/ui/textarea";
import { Badge } from "../components/ui/badge";
import { MessageCircleQuestion, FileText } from "lucide-react";
import { toast } from "sonner";
import { useAuth } from "../contexts/AuthContext";
import { API_BASE_URL } from "../../lib/api";

interface Inquiry {
  id: string;
  name: string;
  email: string;
  category: string;
  subject: string;
  message: string;
  status: "pending" | "replied";
  createdAt: string;
  reply?: string;
}

export function InquiryPage() {
  const { user } = useAuth();
  const [activeTab, setActiveTab] = useState<"write" | "list">(
    "write",
  );
  const [inquiries, setInquiries] = useState<Inquiry[]>([]);
  const [formData, setFormData] = useState({
    name: user?.name || "",
    email: user?.email || "",
    category: "일반 문의",
    subject: "",
    message: "",
  });

  const categories = [
    "일반 문의",
    "회원/계정",
    "거래 관련",
    "대학 인증",
    "신고/제재",
    "기타",
  ];

  // Load inquiries from backend API
  useEffect(() => {
    const fetchInquiries = async () => {
      try {
        const params = new URLSearchParams();
        if (user?.id) params.append("userId", user.id);
        if (user?.email) params.append("email", user.email);
        const queryStr = params.toString() ? `?${params.toString()}` : "";
        const res = await fetch(`${API_BASE_URL}/api/inquiries${queryStr}`);
        if (res.ok) {
          setInquiries(await res.json());
        }
      } catch (err) {
        console.error("문의 내역 조회 실패:", err);
      }
    };
    fetchInquiries();
  }, [user]);

  // Update form when user changes
  useEffect(() => {
    if (user) {
      setFormData((prev) => ({
        ...prev,
        name: user.name,
        email: user.email,
      }));
    }
  }, [user]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    try {
      const response = await fetch(`${API_BASE_URL}/api/inquiries`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          userId: user?.id,
          ...formData,
        }),
      });
      const data = await response.json();
      if (!response.ok) {
        throw new Error(data.error || "문의 등록에 실패했습니다");
      }

      setInquiries((prev) => [data, ...prev]);

      toast.success("문의가 접수되었습니다", {
        duration: 3000,
      });

      // 폼 초기화
      setFormData({
        name: user?.name || "",
        email: user?.email || "",
        category: "일반 문의",
        subject: "",
        message: "",
      });

      // Switch to list tab
      setActiveTab("list");
    } catch (error) {
      toast.error(
        error instanceof Error ? error.message : "문의 등록 중 오류가 발생했습니다",
      );
    }
  };

  const getStatusText = (status: string) => {
    return status === "pending" ? "답변대기" : "답변완료";
  };

  const getStatusColor = (status: string) => {
    return status === "pending"
      ? "bg-yellow-500"
      : "bg-green-500";
  };

  const formatDate = (dateString: string) => {
    const date = new Date(dateString);
    return date.toLocaleDateString("ko-KR", {
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
      hour: "2-digit",
      minute: "2-digit",
    });
  };

  return (
    <div className="container mx-auto px-4 py-8">
      <div className="max-w-4xl mx-auto">
        <div className="flex items-center gap-3 mb-8">
          <div className="bg-blue-100 rounded-full p-3">
            <MessageCircleQuestion className="size-6 text-blue-600" />
          </div>
          <div>
            <h1 className="text-3xl font-bold">문의하기</h1>
            <p className="text-gray-600 mt-1">
              무엇을 도와드릴까요?
            </p>
          </div>
        </div>

        {/* Tabs */}
        <div className="flex gap-2 mb-6 border-b border-gray-200">
          <button
            onClick={() => setActiveTab("write")}
            className={`px-6 py-3 font-semibold transition-colors relative ${
              activeTab === "write"
                ? "text-blue-600"
                : "text-gray-600 hover:text-gray-900"
            }`}
          >
            문의 작성
            {activeTab === "write" && (
              <div className="absolute bottom-0 left-0 right-0 h-0.5 bg-blue-600" />
            )}
          </button>
          <button
            onClick={() => setActiveTab("list")}
            className={`px-6 py-3 font-semibold transition-colors relative ${
              activeTab === "list"
                ? "text-blue-600"
                : "text-gray-600 hover:text-gray-900"
            }`}
          >
            내 문의
            {inquiries.length > 0 && (
              <Badge className="ml-2 bg-blue-600 text-white">
                {inquiries.length}
              </Badge>
            )}
            {activeTab === "list" && (
              <div className="absolute bottom-0 left-0 right-0 h-0.5 bg-blue-600" />
            )}
          </button>
        </div>

        {/* Write Tab */}
        {activeTab === "write" && (
          <>
            <Card>
              <CardHeader>
                <CardTitle>문의 작성</CardTitle>
              </CardHeader>
              <CardContent>
                <form
                  onSubmit={handleSubmit}
                  className="space-y-6"
                >
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div>
                      <Label htmlFor="name">이름 *</Label>
                      <Input
                        id="name"
                        value={formData.name}
                        onChange={(e) =>
                          setFormData({
                            ...formData,
                            name: e.target.value,
                          })
                        }
                        placeholder="홍길동"
                        required
                        className="mt-2"
                      />
                    </div>
                    <div>
                      <Label htmlFor="email">이메일 *</Label>
                      <Input
                        id="email"
                        type="email"
                        value={formData.email}
                        onChange={(e) =>
                          setFormData({
                            ...formData,
                            email: e.target.value,
                          })
                        }
                        placeholder="example@email.com"
                        required
                        className="mt-2"
                      />
                    </div>
                  </div>

                  <div>
                    <Label htmlFor="category">
                      문의 유형 *
                    </Label>
                    <select
                      id="category"
                      value={formData.category}
                      onChange={(e) =>
                        setFormData({
                          ...formData,
                          category: e.target.value,
                        })
                      }
                      required
                      className="mt-2 w-full border border-gray-300 rounded-md px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500"
                    >
                      {categories.map((category) => (
                        <option key={category} value={category}>
                          {category}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <Label htmlFor="subject">제목 *</Label>
                    <Input
                      id="subject"
                      value={formData.subject}
                      onChange={(e) =>
                        setFormData({
                          ...formData,
                          subject: e.target.value,
                        })
                      }
                      placeholder="문의 제목을 입력하세요"
                      required
                      className="mt-2"
                    />
                  </div>

                  <div>
                    <Label htmlFor="message">문의 내용 *</Label>
                    <Textarea
                      id="message"
                      value={formData.message}
                      onChange={(e) =>
                        setFormData({
                          ...formData,
                          message: e.target.value,
                        })
                      }
                      placeholder="문의하실 내용을 상세히 작성해주세요"
                      required
                      rows={8}
                      className="mt-2"
                    />
                  </div>

                  <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
                    <p className="text-sm text-blue-800">
                      <strong>답변 안내</strong>
                      <br />
                      문의 접수 후 영업일 기준 1~2일 내에
                      입력하신 이메일로 답변드립니다.
                    </p>
                  </div>

                  <div className="flex gap-3 justify-end">
                    <Button
                      type="button"
                      variant="outline"
                      onClick={() =>
                        setFormData({
                          name: user?.name || "",
                          email: user?.email || "",
                          category: "일반 문의",
                          subject: "",
                          message: "",
                        })
                      }
                    >
                      초기화
                    </Button>
                    <Button
                      type="submit"
                      className="bg-blue-600 hover:bg-blue-700"
                    >
                      문의 접수
                    </Button>
                  </div>
                </form>
              </CardContent>
            </Card>

            <Card className="mt-6 bg-gray-50">
              <CardContent className="pt-6">
                <h3 className="font-semibold text-lg mb-3">
                  다른 문의 방법
                </h3>
                <div className="space-y-2 text-sm text-gray-700">
                  <p>
                    <strong>이메일:</strong> support@market.com
                  </p>
                  <p>
                    <strong>운영 시간:</strong> 평일 09:00 -
                    18:00 (주말 및 공휴일 휴무)
                  </p>
                  <p className="text-xs text-gray-500 mt-4">
                    * 자주 묻는 질문(FAQ)에서 빠르게 답변을
                    찾으실 수도 있습니다.
                  </p>
                </div>
              </CardContent>
            </Card>
          </>
        )}

        {/* List Tab */}
        {activeTab === "list" && (
          <div className="space-y-4">
            {inquiries.length === 0 ? (
              <Card>
                <CardContent className="pt-12 pb-12 text-center">
                  <FileText className="size-16 text-gray-300 mx-auto mb-4" />
                  <h3 className="text-xl font-semibold text-gray-600 mb-2">
                    문의 내역이 없습니다
                  </h3>
                  <p className="text-gray-500 mb-6">
                    궁금한 점이 있으시면 문의를 작성해주세요
                  </p>
                  <Button
                    onClick={() => setActiveTab("write")}
                    className="bg-blue-600 hover:bg-blue-700"
                  >
                    문의 작성하기
                  </Button>
                </CardContent>
              </Card>
            ) : (
              inquiries.map((inquiry) => (
                <Card
                  key={inquiry.id}
                  className="hover:shadow-md transition-shadow"
                >
                  <CardHeader>
                    <div className="flex items-start justify-between gap-4">
                      <div className="flex-1">
                        <div className="flex items-center gap-2 mb-2">
                          <Badge
                            className={`${getStatusColor(inquiry.status)} text-white`}
                          >
                            {getStatusText(inquiry.status)}
                          </Badge>
                          <span className="text-xs font-medium text-blue-600 bg-blue-50 px-2 py-1 rounded">
                            {inquiry.category}
                          </span>
                          <span className="text-sm text-gray-500">
                            {formatDate(inquiry.createdAt)}
                          </span>
                        </div>
                        <CardTitle className="text-xl">
                          {inquiry.subject}
                        </CardTitle>
                      </div>
                    </div>
                  </CardHeader>
                  <CardContent className="space-y-4">
                    <div className="bg-gray-50 rounded-lg p-4">
                      <p className="text-sm text-gray-600 mb-1">
                        문의 내용
                      </p>
                      <p className="text-gray-900 whitespace-pre-wrap">
                        {inquiry.message}
                      </p>
                    </div>
                    {inquiry.reply && (
                      <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
                        <p className="text-sm text-blue-800 font-semibold mb-2">
                          답변
                        </p>
                        <p className="text-gray-900 whitespace-pre-wrap">
                          {inquiry.reply}
                        </p>
                      </div>
                    )}
                  </CardContent>
                </Card>
              ))
            )}
          </div>
        )}
      </div>
    </div>
  );
}