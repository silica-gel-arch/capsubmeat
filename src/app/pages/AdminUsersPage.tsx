import { useState, useEffect } from "react";
import { useAuth } from "../contexts/AuthContext";
import { useNavigate } from "react-router";
import { Card, CardContent, CardHeader, CardTitle } from "../components/ui/card";
import { Button } from "../components/ui/button";
import { Badge } from "../components/ui/badge";
import { ArrowLeft, Users, Search, Ban, CheckCircle, Edit } from "lucide-react";
import { Input } from "../components/ui/input";
import { toast } from "sonner";
import { Avatar, AvatarFallback, AvatarImage } from "../components/ui/avatar";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "../components/ui/dialog";
import { Label } from "../components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "../components/ui/select";
import { API_BASE_URL } from "../../lib/api";
import { MockUser, getStoredUsers, saveStoredUsers } from "../data/mockData";

export function AdminUsersPage() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [users, setUsers] = useState<MockUser[]>([]);
  const [searchTerm, setSearchTerm] = useState("");
  const [editingUser, setEditingUser] = useState<MockUser | null>(null);

  useEffect(() => {
    const fetchUsers = async () => {
      // 1. 로컬 저장소에 저장된 사용자 목록 우선 불러오기
      const localUsers = getStoredUsers();
      setUsers(localUsers);

      try {
        const response = await fetch(`${API_BASE_URL}/api/admin/users`);
        if (response.ok) {
          const data = await response.json();
          // API 데이터와 로컬 저장소 상태 병합
          const formatted: MockUser[] = data.map((u: any) => {
            const localMatch = localUsers.find(
              (lu) => lu.id === String(u.id) || lu.loginId === u.login_id
            );
            return {
              id: String(u.id),
              loginId: u.login_id || localMatch?.loginId || `user${u.id}`,
              name: u.name || localMatch?.name || "",
              email: u.email || localMatch?.email || "",
              role: u.login_id === "admin" ? "admin" : "user",
              status: u.status === "SUSPENDED" || u.status === "BANNED" ? "suspended" : "active",
              joinDate: u.created_at || localMatch?.joinDate || "2026-04-28",
              profileImageUrl: u.profile_image_url || localMatch?.profileImageUrl,
            };
          });
          setUsers(formatted);
          saveStoredUsers(formatted);
        }
      } catch (e) {
        console.warn("API 서버 연결 불가, 로컬 저장소 데이터를 유지합니다:", e);
      }
    };
    fetchUsers();
  }, []);

  // Edit form state
  const [editForm, setEditForm] = useState<Partial<MockUser>>({});

  // Check admin
  if (!user || user.role !== "admin") {
    navigate("/");
    return null;
  }

  const handleToggleStatus = async (userId: string) => {
    const target = users.find(u => u.id === userId);
    if (!target) return;
    if (target.role === "admin") {
      toast.error("관리자 계정은 정지할 수 없습니다.");
      return;
    }

    const newStatus: "active" | "suspended" = target.status === "active" ? "suspended" : "active";
    const updatedUsers = users.map(u => (u.id === userId ? { ...u, status: newStatus } : u));
    setUsers(updatedUsers);
    saveStoredUsers(updatedUsers);

    // 서버 API 동기화 시도
    try {
      await fetch(`${API_BASE_URL}/api/admin/users/${userId}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status: newStatus }),
      });
    } catch (e) {
      // 로컬 스토리지에 이미 안전하게 반영됨
    }

    toast.success(`사용자 상태가 ${newStatus === "active" ? "활성" : "정지"} 상태로 변경되었습니다.`);
  };

  const handleOpenEdit = (user: MockUser) => {
    setEditingUser(user);
    setEditForm({ ...user });
  };

  const handleSaveEdit = async () => {
    if (!editingUser) return;
    const updatedUsers = users.map(u => 
      u.id === editingUser.id ? ({ ...u, ...editForm } as MockUser) : u
    );
    setUsers(updatedUsers);
    saveStoredUsers(updatedUsers);

    // 서버 API 동기화 시도
    try {
      await fetch(`${API_BASE_URL}/api/admin/users/${editingUser.id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: editForm.name,
          email: editForm.email,
          role: editForm.role,
          status: editForm.status,
        }),
      });
    } catch (e) {
      // 로컬 스토리지에 이미 안전하게 반영됨
    }

    toast.success(`${editForm.name} 사용자의 정보가 수정되었습니다.`);
    setEditingUser(null);
  };

  const filteredUsers = users.filter(u => 
    u.name.includes(searchTerm) || u.email.includes(searchTerm)
  );

  return (
    <div className="container mx-auto px-4 py-8">
      <div className="max-w-5xl mx-auto">
        <Button variant="ghost" className="mb-4 -ml-2" onClick={() => navigate("/profile")}>
          <ArrowLeft className="size-4 mr-2" />
          프로필로 돌아가기
        </Button>
        <div className="flex items-center gap-3 mb-8">
          <div className="bg-blue-100 rounded-full p-3">
            <Users className="size-6 text-blue-600" />
          </div>
          <div>
            <h1 className="text-3xl font-bold">사용자 관리</h1>
            <p className="text-gray-600 mt-1">가입된 사용자를 조회하고 관리할 수 있습니다.</p>
          </div>
        </div>

        <Card className="mb-6">
          <CardContent className="pt-6">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 size-5" />
              <Input 
                className="pl-10" 
                placeholder="이름 또는 이메일로 검색" 
                value={searchTerm}
                onChange={e => setSearchTerm(e.target.value)}
              />
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>전체 사용자 ({filteredUsers.length}명)</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-gray-200">
                    <th className="py-3 px-4 font-semibold text-gray-700">이름</th>
                    <th className="py-3 px-4 font-semibold text-gray-700">이메일</th>
                    <th className="py-3 px-4 font-semibold text-gray-700">권한</th>
                    <th className="py-3 px-4 font-semibold text-gray-700">가입일</th>
                    <th className="py-3 px-4 font-semibold text-gray-700">상태</th>
                    <th className="py-3 px-4 font-semibold text-gray-700 text-right">관리</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredUsers.map(u => (
                    <tr key={u.id} className="border-b border-gray-100 hover:bg-gray-50 transition-colors">
                      <td className="py-3 px-4 font-medium flex items-center gap-3">
                        <Avatar className="size-8">
                          {u.profileImageUrl && <AvatarImage src={u.profileImageUrl} alt={u.name} className="object-cover" />}
                          <AvatarFallback>{u.name[0]}</AvatarFallback>
                        </Avatar>
                        {u.name}
                      </td>
                      <td className="py-3 px-4 text-gray-600">{u.email}</td>
                      <td className="py-3 px-4">
                        {u.role === 'admin' ? (
                          <Badge className="bg-red-100 text-red-700 border-red-200">관리자</Badge>
                        ) : (
                          <Badge variant="outline">일반 사용자</Badge>
                        )}
                      </td>
                      <td className="py-3 px-4 text-sm text-gray-500">
                        {new Date(u.joinDate).toLocaleDateString('ko-KR')}
                      </td>
                      <td className="py-3 px-4">
                        {u.status === 'active' ? (
                          <Badge className="bg-green-100 text-green-700 border-green-200">활성</Badge>
                        ) : (
                          <Badge className="bg-red-100 text-red-700 border-red-200">정지됨</Badge>
                        )}
                      </td>
                      <td className="py-3 px-4 text-right">
                        <div className="flex justify-end items-center gap-2">
                          <Button 
                            variant="ghost" 
                            size="sm"
                            onClick={() => handleOpenEdit(u)}
                            className="text-blue-600 hover:text-blue-700 hover:bg-blue-50 px-2"
                          >
                            <Edit className="size-4 mr-1" /> 수정
                          </Button>
                          {u.role !== 'admin' && (
                            <Button 
                              variant="outline" 
                              size="sm"
                              onClick={() => handleToggleStatus(u.id)}
                              className={u.status === 'active' ? 'text-red-600 hover:text-red-700 border-red-200 hover:bg-red-50 px-2' : 'text-green-600 hover:text-green-700 border-green-200 hover:bg-green-50 px-2'}
                            >
                              {u.status === 'active' ? (
                                <><Ban className="size-3 mr-1" /> 정지</>
                              ) : (
                                <><CheckCircle className="size-3 mr-1" /> 해제</>
                              )}
                            </Button>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))}
                  {filteredUsers.length === 0 && (
                    <tr>
                      <td colSpan={6} className="py-8 text-center text-gray-500">
                        검색된 사용자가 없습니다.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Edit User Dialog */}
      <Dialog open={!!editingUser} onOpenChange={(open) => !open && setEditingUser(null)}>
        <DialogContent className="sm:max-w-[425px]">
          <DialogHeader>
            <DialogTitle>사용자 정보 수정</DialogTitle>
          </DialogHeader>
          <div className="grid gap-4 py-4">
            <div className="flex items-center gap-4 mb-2">
              <Avatar className="size-16">
                {editForm.profileImageUrl && <AvatarImage src={editForm.profileImageUrl} alt={editForm.name} className="object-cover" />}
                <AvatarFallback className="text-xl">{editForm.name?.[0]}</AvatarFallback>
              </Avatar>
              <div className="text-sm text-gray-500">
                <p>프로필 이미지는 백엔드에서 일괄 관리됩니다.</p>
              </div>
            </div>
            <div className="grid grid-cols-4 items-center gap-4">
              <Label htmlFor="name" className="text-right">이름</Label>
              <Input 
                id="name" 
                value={editForm.name || ""} 
                onChange={(e) => setEditForm({ ...editForm, name: e.target.value })}
                className="col-span-3" 
              />
            </div>
            <div className="grid grid-cols-4 items-center gap-4">
              <Label htmlFor="email" className="text-right">이메일</Label>
              <Input 
                id="email" 
                value={editForm.email || ""} 
                onChange={(e) => setEditForm({ ...editForm, email: e.target.value })}
                className="col-span-3" 
              />
            </div>
            <div className="grid grid-cols-4 items-center gap-4">
              <Label className="text-right">권한</Label>
              <div className="col-span-3">
                <Select 
                  value={editForm.role} 
                  onValueChange={(val: "user" | "admin") => setEditForm({ ...editForm, role: val })}
                >
                  <SelectTrigger>
                    <SelectValue placeholder="권한 선택" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="user">일반 사용자</SelectItem>
                    <SelectItem value="admin">관리자</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>
            <div className="grid grid-cols-4 items-center gap-4">
              <Label className="text-right">계정 상태</Label>
              <div className="col-span-3">
                <Select 
                  value={editForm.status} 
                  onValueChange={(val: "active" | "suspended") => setEditForm({ ...editForm, status: val })}
                >
                  <SelectTrigger>
                    <SelectValue placeholder="상태 선택" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="active">활성 (active)</SelectItem>
                    <SelectItem value="suspended">정지 (suspended)</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setEditingUser(null)}>취소</Button>
            <Button onClick={handleSaveEdit}>저장</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
