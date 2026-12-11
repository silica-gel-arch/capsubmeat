import { useState } from "react";
import { useAuth } from "../contexts/AuthContext";
import { useNavigate } from "react-router";
import { Card, CardContent, CardHeader, CardTitle } from "../components/ui/card";
import { Button } from "../components/ui/button";
import { Badge } from "../components/ui/badge";
import { ArrowLeft, AlertTriangle } from "lucide-react";
import { toast } from "sonner";

interface ReportModel {
  id: string;
  reporter: string;
  targetId: string;
  targetType: "user" | "post" | "product";
  reason: string;
  status: "pending" | "resolved" | "dismissed";
  date: string;
}

import { useEffect } from "react";
import { API_BASE_URL } from "../../lib/api";

export function AdminReportsPage() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [reports, setReports] = useState<ReportModel[]>([]);

  useEffect(() => {
    const fetchReports = async () => {
      try {
        const response = await fetch(`${API_BASE_URL}/api/admin/reports`);
        if (response.ok) {
          const data = await response.json();
          const formatted = data.map((r: any) => ({
            id: r.id,
            reporter: r.reporterName,
            targetId: r.reportedName, // To display who/what was reported
            targetType: r.type === '상품' ? 'product' : r.type === '게시글' ? 'post' : 'user',
            reason: r.content,
            status: r.status === 'PENDING' ? 'pending' : r.status === 'RESOLVED' ? 'resolved' : 'dismissed',
            date: r.createdAt,
          }));
          setReports(formatted);
        }
      } catch (e) {
        console.error(e);
      }
    };
    fetchReports();
  }, []);

  if (!user || user.role !== "admin") {
    navigate("/");
    return null;
  }

  const handleUpdateStatus = async (reportId: string, newStatus: "resolved" | "dismissed") => {
    try {
      const response = await fetch(`${API_BASE_URL}/api/admin/reports/${reportId}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status: newStatus, adminUserId: user?.id }),
      });
      if (!response.ok) {
        const data = await response.json();
        throw new Error(data.error || "신고 상태 업데이트에 실패했습니다.");
      }
      setReports(reports.map(r => r.id === reportId ? { ...r, status: newStatus } : r));
      toast.success(`신고가 ${newStatus === "resolved" ? "처리 완료" : "반려"} 처리되었습니다.`);
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "신고 처리 중 오류가 발생했습니다.");
    }
  };

  const pendingReports = reports.filter(r => r.status === "pending");
  const otherReports = reports.filter(r => r.status !== "pending");

  return (
    <div className="container mx-auto px-4 py-8">
      <div className="max-w-5xl mx-auto">
        <Button variant="ghost" className="mb-4 -ml-2" onClick={() => navigate("/profile")}>
          <ArrowLeft className="size-4 mr-2" />
          프로필로 돌아가기
        </Button>
        <div className="flex items-center gap-3 mb-8">
          <div className="bg-yellow-100 rounded-full p-3">
            <AlertTriangle className="size-6 text-yellow-600" />
          </div>
          <div>
            <h1 className="text-3xl font-bold">신고 관리</h1>
            <p className="text-gray-600 mt-1">접수된 신고 내역을 확인하고 처리합니다.</p>
          </div>
        </div>

        <div className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>대기 중인 신고 ({pendingReports.length}건)</CardTitle>
            </CardHeader>
            <CardContent>
              {pendingReports.length === 0 ? (
                <p className="py-4 text-center text-gray-500">대기 중인 신고가 없습니다.</p>
              ) : (
                <div className="space-y-4">
                  {pendingReports.map(report => (
                    <div key={report.id} className="border border-gray-200 rounded-lg p-4 flex flex-col md:flex-row gap-4 items-start md:items-center justify-between">
                      <div>
                        <div className="flex gap-2 items-center mb-2">
                          <Badge className="bg-yellow-100 text-yellow-700 hover:bg-yellow-100">대기중</Badge>
                          <span className="text-sm text-gray-500">{new Date(report.date).toLocaleString('ko-KR')}</span>
                        </div>
                        <h4 className="font-semibold text-lg">{report.reason}</h4>
                        <div className="text-sm text-gray-600 mt-1">
                          <p>신고자: {report.reporter}</p>
                          <p>신고 대상 ({report.targetType}): {report.targetId}</p>
                        </div>
                      </div>
                      <div className="flex gap-2">
                        <Button variant="outline" onClick={() => handleUpdateStatus(report.id, "dismissed")}>반려</Button>
                        <Button className="bg-red-600 hover:bg-red-700" onClick={() => handleUpdateStatus(report.id, "resolved")}>처리 완료</Button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>처리된 신고</CardTitle>
            </CardHeader>
            <CardContent>
              {otherReports.length === 0 ? (
                <p className="py-4 text-center text-gray-500">처리된 신고가 없습니다.</p>
              ) : (
                <div className="space-y-4">
                  {otherReports.map(report => (
                    <div key={report.id} className="border border-gray-200 rounded-lg p-4 opacity-75">
                      <div className="flex gap-2 items-center mb-2">
                        {report.status === "resolved" ? (
                          <Badge className="bg-green-100 text-green-700 hover:bg-green-100">처리 완료</Badge>
                        ) : (
                          <Badge className="bg-gray-100 text-gray-700 hover:bg-gray-100">반려됨</Badge>
                        )}
                        <span className="text-sm text-gray-500">{new Date(report.date).toLocaleString('ko-KR')}</span>
                      </div>
                      <h4 className="font-semibold text-lg">{report.reason}</h4>
                      <div className="text-sm text-gray-600 mt-1">
                        <p>신고자: {report.reporter}</p>
                        <p>신고 대상 ({report.targetType}): {report.targetId}</p>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
