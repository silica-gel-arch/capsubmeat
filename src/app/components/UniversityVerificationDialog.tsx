import { useState } from 'react';
import { useAuth } from '../contexts/AuthContext';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from './ui/dialog';
import { Button } from './ui/button';
import { Input } from './ui/input';
import { Label } from './ui/label';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from './ui/select';
import { toast } from 'sonner';
import { universities } from '../data/mockData';

interface UniversityVerificationDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export function UniversityVerificationDialog({
  open,
  onOpenChange,
}: UniversityVerificationDialogProps) {
  const { verifyUniversity } = useAuth();
  const [university, setUniversity] = useState('');
  const [studentId, setStudentId] = useState('');

  const handleVerify = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!university || !studentId) {
      toast.error('모든 항목을 입력해주세요');
      return;
    }

    try {
      await verifyUniversity(university, studentId);
      toast.success('대학 인증이 완료되었습니다!');
      onOpenChange(false);
      setUniversity('');
      setStudentId('');
    } catch (error) {
      toast.error('인증에 실패했습니다');
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>대학교 인증</DialogTitle>
          <DialogDescription>
            대학교를 인증하면 캠퍼스 전용 거래를 이용할 수 있습니다
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleVerify} className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="university">대학교</Label>
            <Select value={university} onValueChange={setUniversity}>
              <SelectTrigger>
                <SelectValue placeholder="대학교를 선택하세요" />
              </SelectTrigger>
              <SelectContent>
                {universities.map((uni) => (
                  <SelectItem key={uni} value={uni}>
                    {uni}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="space-y-2">
            <Label htmlFor="student-id">학번</Label>
            <Input
              id="student-id"
              type="text"
              placeholder="학번을 입력하세요"
              value={studentId}
              onChange={(e) => setStudentId(e.target.value)}
              required
            />
          </div>

          <div className="bg-blue-50 border border-blue-200 rounded-lg p-3">
            <p className="text-sm text-blue-800">
              💡 실제 서비스에서는 학교 이메일 인증이나 학생증 인증이 필요합니다.
              현재는 데모 버전으로 간단하게 인증됩니다.
            </p>
          </div>

          <Button type="submit" className="w-full">
            인증하기
          </Button>
        </form>
      </DialogContent>
    </Dialog>
  );
}
