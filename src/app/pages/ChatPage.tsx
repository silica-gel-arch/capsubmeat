import { io, Socket } from 'socket.io-client';
import { useState, useEffect, useRef, useCallback } from 'react';
import { useSearchParams } from 'react-router';
import { useAuth } from '../contexts/AuthContext';
import { Card, CardContent, CardHeader } from '../components/ui/card';
import { Avatar, AvatarImage, AvatarFallback } from '../components/ui/avatar';
import { Button } from '../components/ui/button';
import { Input } from '../components/ui/input';
import { Badge } from '../components/ui/badge';
import { Send, Search, MoreVertical, GraduationCap, LogOut } from 'lucide-react';
import { format } from 'date-fns';
import { ko } from 'date-fns/locale';
import { API_BASE_URL } from '../../lib/api';

interface ChatRoom {
  id: string;
  partnerId: string;
  partnerName: string;
  partnerUniversity?: string;
  lastMessage: string;
  lastMessageTime: string;
  unreadCount: number;
  productTitle?: string;
  partnerAvatar?: string;
  productImage?: string;
  transactionStatus?: '거래중' | '예약중' | '거래완료' | '판매중' | '판매완료';
  productId?: string;
}

interface Message {
  id: string;
  senderId: string;
  roomId: string;
  content: string;
  timestamp: string;
  isRead: boolean;
}

export function ChatPage() {
  const { user } = useAuth();
  const [searchParams] = useSearchParams();
  const [selectedChat, setSelectedChat] = useState<ChatRoom | null>(null);
  const [messageInput, setMessageInput] = useState('');
  const [searchQuery, setSearchQuery] = useState('');
  const [dynamicChatRooms, setDynamicChatRooms] = useState<ChatRoom[]>([]);
  const [dynamicMessages, setDynamicMessages] = useState<{ [key: string]: Message[] }>({});
  const [menuOpen, setMenuOpen] = useState(false);

  const socketRef = useRef<Socket | null>(null);
  const messagesContainerRef = useRef<HTMLDivElement | null>(null);
  const selectedChatRef = useRef(selectedChat);
  selectedChatRef.current = selectedChat;
  
  const chatRoomsRef = useRef(dynamicChatRooms);
  chatRoomsRef.current = dynamicChatRooms;

  const fetchRooms = useCallback(async () => {
    if (!user) return;
    try {
      const res = await fetch(`${API_BASE_URL}/api/chat/rooms?userId=${user.id}`);
      if (res.ok) {
        const data = await res.json();
        setDynamicChatRooms(data);
      }
    } catch (e) {
      console.error('채팅방 목록 조회 실패:', e);
    }
  }, [user]);

  const fetchMessages = useCallback(async (roomId: string, scrollToBottom = false) => {
    if (!user || roomId.startsWith('new_')) return;
    try {
      const res = await fetch(`${API_BASE_URL}/api/chat/rooms/${roomId}/messages?userId=${user.id}`);
      if (res.ok) {
        const data = await res.json();
        // 배열을 완전히 덮어씌워서 깔끔하게 동기화
        setDynamicMessages(prev => ({ ...prev, [roomId]: data }));
        if (scrollToBottom) {
          setTimeout(() => {
            const container = messagesContainerRef.current;
            if (container) container.scrollTop = container.scrollHeight;
          }, 0);
        }
      }
    } catch (e) {
      console.error('메시지 조회 실패:', e);
    }
  }, [user]);

  useEffect(() => {
    if (!user?.id) return;

    const socket = io(API_BASE_URL);
    socketRef.current = socket;

    socket.on('receiveMessage', (message: Message) => {
      // 내가 보낸 메시지는 로컬에서 이미 처리하므로 무시
      if (String(message.senderId) === String(user.id)) return;

      setDynamicMessages(prev => ({
        ...prev,
        [message.roomId]: [...(prev[message.roomId] || []), message],
      }));

      setDynamicChatRooms(prev => {
        const isRoomExist = prev.some(r => r.id === message.roomId);
        if (!isRoomExist) {
          fetchRooms();
          return prev;
        }

        return prev.map(room => {
          if (room.id !== message.roomId) return room;
          const isCurrentRoom = room.id === selectedChatRef.current?.id;
          return {
            ...room,
            lastMessage: message.content,
            lastMessageTime: message.timestamp,
            unreadCount: isCurrentRoom ? 0 : room.unreadCount + 1,
          };
        });
      });
    });

    return () => {
      socket.off('receiveMessage');
      socket.disconnect();
      socketRef.current = null;
    };
  }, [user?.id, fetchRooms]);

  useEffect(() => {
    fetchRooms();
  }, [fetchRooms]);

  useEffect(() => {
    if (!selectedChat) return;
    
    const socket = socketRef.current;
    if (socket) socket.emit('joinRoom', selectedChat.id);
    fetchMessages(selectedChat.id, true);

    const interval = setInterval(() => {
      if (!selectedChat.id.startsWith('new_')) {
        fetchMessages(selectedChat.id);
        fetchRooms();
      }
    }, 5000);

    return () => {
      clearInterval(interval);
      if (socket) socket.emit('leaveRoom', selectedChat.id);
    };
  }, [selectedChat, fetchMessages, fetchRooms]);

  const messages = selectedChat ? dynamicMessages[selectedChat.id] || [] : [];

  useEffect(() => {
    const container = messagesContainerRef.current;
    if (!container) return;
    container.scrollTop = container.scrollHeight;
  }, [selectedChat?.id]);

  useEffect(() => {
    const container = messagesContainerRef.current;
    if (!container) return;
    const { scrollTop, scrollHeight, clientHeight } = container;
    const isNearBottom = scrollHeight - scrollTop - clientHeight < 100;
    if (isNearBottom) {
      container.scrollTop = scrollHeight;
    }
  }, [messages]);

  useEffect(() => {
    const partnerId = searchParams.get('partnerId');
    if (!partnerId || !user) return;

    const productIdParam = searchParams.get('productId');

    const initNewRoom = async () => {
      try {
        const roomsRes = await fetch(`${API_BASE_URL}/api/chat/rooms?userId=${user.id}`);
        let roomsList: ChatRoom[] = chatRoomsRef.current;
        if (roomsRes.ok) {
          roomsList = await roomsRes.json();
          setDynamicChatRooms(roomsList);
        }

        const existingRoom = roomsList.find(
          (r) =>
            String(r.partnerId) === String(partnerId) &&
            (!productIdParam || !r.productId || String(r.productId) === String(productIdParam))
        );
        if (existingRoom) {
          setSelectedChat(existingRoom);
          return;
        }

        const res = await fetch(`${API_BASE_URL}/api/users/${partnerId}/profile`);
        if (res.ok) {
          const profile = await res.json();
          const newMockRoom: ChatRoom = {
            id: `new_${partnerId}`,
            partnerId,
            partnerName: profile.name,
            partnerAvatar: profile.avatar || undefined,
            partnerUniversity: profile.university || undefined,
            lastMessage: '',
            lastMessageTime: new Date().toISOString(),
            unreadCount: 0,
            productId: productIdParam || undefined,
            productTitle: searchParams.get('productTitle') || undefined,
            productImage: searchParams.get('productImage') || undefined,
          };

          setDynamicChatRooms((prev) => {
            if (prev.some((r) => String(r.partnerId) === String(partnerId))) return prev;
            return [newMockRoom, ...prev];
          });
          setSelectedChat(newMockRoom);
        }
      } catch (error) {
        console.error('상대방 프로필 정보 로딩 실패:', error);
      }
    };

    initNewRoom();
  }, [searchParams, user]);

  // ✨ REST API(fetch)를 사용하여 진짜 방 ID를 즉시 받아오도록 교체
  const handleSendMessage = async () => {
    if (!messageInput.trim() || !selectedChat || !user) return;
    
    const contentToSend = messageInput;
    setMessageInput('');

    // 1. 프론트엔드 화면에 내가 쓴 메시지 즉시 띄우기 (반응성 향상)
    const tempMessage: Message = {
      id: `temp_${Date.now()}`,
      roomId: selectedChat.id,
      senderId: String(user.id),
      content: contentToSend,
      timestamp: new Date().toISOString(),
      isRead: false,
    };

    setDynamicMessages(prev => ({
      ...prev,
      [selectedChat.id]: [...(prev[selectedChat.id] || []), tempMessage],
    }));

    setDynamicChatRooms(prev =>
      prev.map(room =>
        room.id === selectedChat.id
          ? { ...room, lastMessage: contentToSend, lastMessageTime: tempMessage.timestamp, unreadCount: 0 }
          : room
      )
    );

    // 2. 서버의 메시지 전송 API 호출
    try {
      const res = await fetch(`${API_BASE_URL}/api/chat/messages`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          roomId: selectedChat.id,
          senderId: user.id,
          receiverId: selectedChat.partnerId,
          productId: selectedChat.productId,
          content: contentToSend,
        })
      });

      if (res.ok) {
        const data = await res.json();
        
        // 3. ✨ 방금 처음으로 대화를 시작해서 진짜 방이 생성되었다면
        if (selectedChat.id.startsWith('new_')) {
          const realRoomId = String(data.roomId);
          
          // 임시 방(new_)에 있던 메시지를 진짜 방 번호로 이관
          setDynamicMessages(prev => {
            const oldMessages = prev[selectedChat.id] || [];
            return {
              ...prev,
              [realRoomId]: oldMessages,
            };
          });
          
          // 화면의 '현재 방'을 진짜 방 번호로 갈아끼움 -> 방 나가기 바로 가능해짐
          setSelectedChat(prev => prev ? { ...prev, id: realRoomId } : prev);
          fetchRooms(); // 왼쪽 채팅방 목록 동기화
        }
      }
    } catch (e) {
      console.error('메시지 전송 실패:', e);
    }
  };

  const handleLeaveRoom = async () => {
    // new_ 인 상태에서는 서버에 방이 없으므로 무시
    if (!selectedChat || !user || selectedChat.id.startsWith('new_')) return;
    if (!confirm('채팅방을 나가시겠습니까? 대화 내용이 삭제됩니다.')) return;

    try {
      const res = await fetch(`${API_BASE_URL}/api/chat/rooms/${selectedChat.id}?userId=${user.id}`, {
        method: 'DELETE',
      });
      if (res.ok) {
        setDynamicChatRooms(prev => prev.filter(r => r.id !== selectedChat.id));
        setSelectedChat(null);
        setMenuOpen(false);
      }
    } catch (e) {
      console.error(e);
    }
  };

  const filteredChatRooms = dynamicChatRooms.filter(room =>
    room.partnerName.toLowerCase().includes(searchQuery.toLowerCase()) ||
    room.productTitle?.toLowerCase().includes(searchQuery.toLowerCase())
  );

  if (!user) {
    return (
      <div className="container mx-auto px-4 py-8">
        <Card>
          <CardContent className="py-12 text-center">
            <p className="text-gray-500">로그인이 필요한 서비스입니다.</p>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="container mx-auto px-4 py-6">
      <h1 className="text-3xl font-bold mb-6">채팅</h1>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 h-[calc(100vh-180px)] min-h-0">
        {/* 채팅방 목록 */}
        <Card className="lg:col-span-1 flex flex-col">
          <CardHeader className="pb-3">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 size-4 text-gray-400" />
              <Input
                placeholder="대화 검색..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="pl-9"
              />
            </div>
          </CardHeader>
          <CardContent className="flex-1 overflow-y-auto p-0">
            <div className="divide-y">
              {filteredChatRooms.map((room) => (
                <button
                  key={room.id}
                  onClick={() => setSelectedChat(room)}
                  className={`w-full p-4 text-left hover:bg-gray-50 transition-colors ${
                    selectedChat?.id === room.id ? 'bg-blue-50' : ''
                  }`}
                >
                  <div className="flex items-start gap-3">
                    <Avatar className="size-12 flex-shrink-0">
                      <AvatarImage src={room.partnerAvatar} alt={room.partnerName} className="object-cover" />
                      <AvatarFallback>{room.partnerName[0]}</AvatarFallback>
                    </Avatar>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center justify-between mb-1">
                        <div className="flex items-center gap-2">
                          <span className="font-semibold text-sm">{room.partnerName}</span>
                          {room.transactionStatus && (
                            <Badge variant="outline" className={`text-[10px] h-5 px-1.5 ${
                              room.transactionStatus === '거래중' || room.transactionStatus === '판매중' ? 'text-green-600 border-green-200 bg-green-50'
                              : room.transactionStatus === '예약중' ? 'text-orange-600 border-orange-200 bg-orange-50'
                              : 'text-gray-600 border-gray-200 bg-gray-50'
                            }`}>
                              {room.transactionStatus}
                            </Badge>
                          )}
                          {room.partnerUniversity && <GraduationCap className="size-3 text-blue-600 ml-1" />}
                        </div>
                        <span className="text-xs text-gray-500">
                          {format(new Date(room.lastMessageTime), 'MM월 dd일', { locale: ko })}
                        </span>
                      </div>
                      <div className="flex items-center justify-between mt-1">
                        <div className="flex-1 min-w-0 pr-2">
                          {room.productTitle && <p className="text-xs text-blue-600 mb-1 truncate">{room.productTitle}</p>}
                          <p className="text-sm text-gray-600 truncate">{room.lastMessage}</p>
                        </div>
                        <div className="flex items-center gap-2 flex-shrink-0">
                          {room.unreadCount > 0 && (
                            <Badge className="bg-red-500 text-white text-xs px-1.5 min-w-5 h-5 flex items-center justify-center rounded-full">
                              {room.unreadCount}
                            </Badge>
                          )}
                          {room.productImage && (
                            <img src={room.productImage} alt="product" className="size-10 rounded-md object-cover border border-gray-100" />
                          )}
                        </div>
                      </div>
                    </div>
                  </div>
                </button>
              ))}
            </div>
          </CardContent>
        </Card>

        {/* 채팅 메시지 영역 */}
        <Card className="lg:col-span-2 flex flex-col min-h-0">
          {selectedChat ? (
            <>
              <CardHeader className="border-b py-4">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <Avatar>
                      <AvatarImage src={selectedChat.partnerAvatar} alt={selectedChat.partnerName} className="object-cover" />
                      <AvatarFallback>{selectedChat.partnerName[0]}</AvatarFallback>
                    </Avatar>
                    <div>
                      <div className="flex items-center gap-2">
                        <h3 className="font-semibold text-lg">{selectedChat.partnerName}</h3>
                        {selectedChat.partnerUniversity && (
                          <Badge variant="outline" className="text-xs">
                            <GraduationCap className="size-3 mr-1" />
                            {selectedChat.partnerUniversity}
                          </Badge>
                        )}
                      </div>
                    </div>
                  </div>

                  {/* 햄버거 메뉴 */}
                  <div className="relative">
                    <Button variant="ghost" size="sm" onClick={() => setMenuOpen(prev => !prev)}>
                      <MoreVertical className="size-5" />
                    </Button>
                    {menuOpen && (
                      <div className="absolute right-0 top-8 z-10 bg-white border border-gray-200 rounded-lg shadow-lg w-36">
                        <button
                          onClick={handleLeaveRoom}
                          className="w-full flex items-center gap-2 px-4 py-2 text-sm text-red-600 hover:bg-red-50 rounded-lg"
                        >
                          <LogOut className="size-4" />
                          방 나가기
                        </button>
                      </div>
                    )}
                  </div>
                </div>
              </CardHeader>

              {/* 상품 정보 카드 배너 */}
              {(selectedChat.productTitle || selectedChat.productImage) && (
                <div className="flex items-center gap-3 px-4 py-3 border-b bg-gray-50/50">
                  {selectedChat.productImage ? (
                    <img 
                      src={selectedChat.productImage} 
                      alt={selectedChat.productTitle} 
                      className="size-12 rounded-md object-cover border border-gray-200 flex-shrink-0" 
                    />
                  ) : (
                    <div className="size-12 rounded-md bg-gray-100 flex items-center justify-center border border-gray-200 flex-shrink-0">
                      <span className="text-[10px] text-gray-400">사진 없음</span>
                    </div>
                  )}
                  <div className="flex flex-col flex-1 min-w-0">
                    <p className="text-sm font-semibold text-gray-900 truncate">
                      {selectedChat.productTitle || '등록된 상품명 없음'}
                    </p>
                    {selectedChat.transactionStatus && (
                      <p className={`text-xs mt-0.5 font-bold ${
                        selectedChat.transactionStatus === '거래중' || selectedChat.transactionStatus === '판매중' ? 'text-green-600'
                        : selectedChat.transactionStatus === '예약중' ? 'text-orange-600'
                        : 'text-gray-500'
                      }`}>
                        {selectedChat.transactionStatus}
                      </p>
                    )}
                  </div>
                </div>
              )}

              {/* 메시지 목록 */}
              <CardContent className="flex-1 overflow-hidden p-0 min-h-0">
                <div ref={messagesContainerRef} className="h-full overflow-y-auto p-4">
                  <div className="space-y-4">
                    {messages.map((message) => {
                      const isMyMessage = message.senderId === String(user.id) || message.senderId === 'current';
                      return (
                        <div key={message.id} className={`flex ${isMyMessage ? 'justify-end' : 'justify-start'}`}>
                          <div className={`max-w-[70%] rounded-lg px-4 py-2 ${isMyMessage ? 'bg-blue-600 text-white' : 'bg-gray-100 text-gray-900'}`}>
                            <p className="text-sm">{message.content}</p>
                            <p className={`text-xs mt-1 ${isMyMessage ? 'text-blue-100' : 'text-gray-500'}`}>
                              {format(new Date(message.timestamp), 'HH:mm', { locale: ko })}
                            </p>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              </CardContent>

              {/* 메시지 입력 */}
              <div className="border-t p-4">
                <div className="flex gap-2">
                  <Input
                    placeholder="메시지를 입력하세요..."
                    value={messageInput}
                    onChange={(e) => setMessageInput(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' && !e.nativeEvent.isComposing) {
                        e.preventDefault();
                        handleSendMessage();
                      }
                    }}
                    className="flex-1"
                  />
                  <Button onClick={handleSendMessage} className="bg-blue-600 hover:bg-blue-700">
                    <Send className="size-4" />
                  </Button>
                </div>
              </div>
            </>
          ) : (
            <CardContent className="flex-1 flex items-center justify-center">
              <p className="text-gray-500">대화를 선택해주세요</p>
            </CardContent>
          )}
        </Card>
      </div>
    </div>
  );
}