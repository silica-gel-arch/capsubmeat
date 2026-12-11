import { useState, useEffect } from "react";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "../components/ui/card";
import { Button } from "../components/ui/button";
import { Badge } from "../components/ui/badge";
import { Textarea } from "../components/ui/textarea";
import { FileText, MessageCircleQuestion, ArrowLeft } from "lucide-react";
import { toast } from "sonner";
import { useAuth } from "../contexts/AuthContext";
import { useNavigate } from "react-router";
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

export function AdminInquiriesPage() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [inquiries, setInquiries] = useState<Inquiry[]>([]);
  const [replyText, setReplyText] = useState<{ [key: string]: string }>({});

  useEffect(() => {
    if (!user || user.role !== "admin") {
      navigate("/");
      return;
    }
    const fetchInquiries = async () => {
      try {
        const res = await fetch(`${API_BASE_URL}/api/inquiries`);
        if (res.ok) {
          setInquiries(await res.json());
        }
      } catch (err) {
        console.error("문의 목록 조회 실패:", err);
      }
    };
    fetchInquiries();
  }, [user, navigate]);

  const handleReplySubmit = async (inquiryId: string) => {
    const text = replyText[inquiryId];
    if (!text || text.trim() === "") {
      toast.error("답변을 입력해주세요.");
      return;
    }

    try {
      const res = await fetch(`${API_BASE_URL}/api/inquiries/${inquiryId}/reply`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ reply: text.trim() }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "답변 등록에 실패했습니다.");

      const updatedInquiries = inquiries.map((inquiry) => {
        if (inquiry.id === inquiryId) {
          return {
            ...inquiry,
            status: "replied" as const,
            reply: text.trim(),
          };
        }
        return inquiry;
      });

      setInquiries(updatedInquiries);
      toast.success("답변이 등록되었습니다.");

      // Clear the reply text for this specific inquiry
      setReplyText((prev) => ({ ...prev, [inquiryId]: "" }));
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "답변 등록 중 오류가 발생했습니다.");
    }
  };

  const getStatusText = (status: string) => {
    return status === "pending" ? "답변대기" : "답변완료";
  };

  const getStatusColor = (status: string) => {
    return status === "pending" ? "bg-yellow-500" : "bg-green-500";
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

  // 대기 중인 문의를 먼저 보여주고, 그 다음 최신 순으로 정렬
  const sortedInquiries = [...inquiries].sort((a, b) => {
    if (a.status === "pending" && b.status === "replied") return -1;
    if (a.status === "replied" && b.status === "pending") return 1;
    return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
  });

  return (
    <div className="container mx-auto px-4 py-8">
      <div className="max-w-4xl mx-auto">
        <Button variant="ghost" className="mb-4 -ml-2" onClick={() => navigate("/profile")}>
          <ArrowLeft className="size-4 mr-2" />
          프로필로 돌아가기
        </Button>
        <div className="flex items-center gap-3 mb-8">
          <div className="bg-red-100 rounded-full p-3">
            <MessageCircleQuestion className="size-6 text-red-600" />
          </div>
          <div>
            <h1 className="text-3xl font-bold">문의 내역 관리</h1>
            <p className="text-gray-600 mt-1">사용자들의 문의를 확인하고 답변할 수 있습니다.</p>
          </div>
        </div>

        <div className="space-y-4">
          {sortedInquiries.length === 0 ? (
            <Card>
              <CardContent className="pt-12 pb-12 text-center">
                <FileText className="size-16 text-gray-300 mx-auto mb-4" />
                <h3 className="text-xl font-semibold text-gray-600 mb-2">등록된 문의 내역이 없습니다</h3>
              </CardContent>
            </Card>
          ) : (
            sortedInquiries.map((inquiry) => (
              <Card key={inquiry.id} className="hover:shadow-md transition-shadow">
                <CardHeader>
                  <div className="flex items-start justify-between gap-4">
                    <div className="flex-1">
                      <div className="flex items-center gap-2 mb-2">
                        <Badge className={`${getStatusColor(inquiry.status)} text-white`}>
                          {getStatusText(inquiry.status)}
                        </Badge>
                        <span className="text-xs font-medium text-blue-600 bg-blue-50 px-2 py-1 rounded">
                          {inquiry.category}
                        </span>
                        <span className="text-sm text-gray-500">{formatDate(inquiry.createdAt)}</span>
                        <span className="text-sm font-medium text-gray-700 ml-2 border-l pl-2 border-gray-300">
                          {inquiry.name} ({inquiry.email})
                        </span>
                      </div>
                      <CardTitle className="text-xl">{inquiry.subject}</CardTitle>
                    </div>
                  </div>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="bg-gray-50 rounded-lg p-4">
                    <p className="text-sm text-gray-600 mb-1">문의 내용</p>
                    <p className="text-gray-900 whitespace-pre-wrap">{inquiry.message}</p>
                  </div>
                  
                  {inquiry.status === "pending" ? (
                    <div className="border border-gray-200 rounded-lg p-4 bg-white">
                      <p className="text-sm text-gray-800 font-semibold mb-2">답변 작성</p>
                      <Textarea 
                        placeholder="답변을 입력해주세요..."
                        value={replyText[inquiry.id] || ""}
                        onChange={(e) => setReplyText(prev => ({ ...prev, [inquiry.id]: e.target.value }))}
                        className="mb-3"
                        rows={4}
                      />
                      <div className="flex justify-end">
                        <Button onClick={() => handleReplySubmit(inquiry.id)} className="bg-blue-600 hover:bg-blue-700">
                          답변 등록
                        </Button>
                      </div>
                    </div>
                  ) : (
                    <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
                      <p className="text-sm text-blue-800 font-semibold mb-2">등록된 답변</p>
                      <p className="text-gray-900 whitespace-pre-wrap">{inquiry.reply}</p>
                    </div>
                  )}
                </CardContent>
              </Card>
            ))
          )}
        </div>
      </div>
    </div>
  );
}
