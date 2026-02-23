'use client';

import { useState, useEffect, useRef } from 'react';
import { useRouter } from 'next/navigation';
import { motion, AnimatePresence } from 'framer-motion';
import { 
  ArrowLeft, 
  Send, 
  Sparkles, 
  Heart,
  Loader2,
  Bot
} from 'lucide-react';

interface Message {
  id: string;
  content: string;
  type: string;
  senderId?: string;
  senderName?: string;
  senderAvatar?: string;
  isAiMessage: boolean;
  aiName?: string;
  createdAt: string;
}

interface ChatRoom {
  id: string;
  partner: {
    id: string;
    name: string;
    avatar?: string;
    isOnline: boolean;
  };
  aiAssistant: {
    name: string;
  };
}

export default function ChatPage({ params }: { params: Promise<{ roomId: string }> }) {
  const router = useRouter();
  const [roomId, setRoomId] = useState<string>('');
  const [userId, setUserId] = useState<string>('');
  const [userName, setUserName] = useState<string>('');
  const [room, setRoom] = useState<ChatRoom | null>(null);
  const [messages, setMessages] = useState<Message[]>([]);
  const [inputMessage, setInputMessage] = useState('');
  const [isLoading, setIsLoading] = useState(true);
  const [isSending, setIsSending] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const [isAiTyping, setIsAiTyping] = useState(false);

  useEffect(() => {
    params.then(p => setRoomId(p.roomId));
  }, [params]);

  useEffect(() => {
    const storedUserId = localStorage.getItem('userId');
    const storedUserName = localStorage.getItem('userName');
    if (!storedUserId) {
      router.push('/register');
      return;
    }
    setUserId(storedUserId);
    setUserName(storedUserName || '我');
  }, [router]);

  useEffect(() => {
    if (roomId && userId) {
      loadRoom();
      loadMessages();
      // 轮询新消息
      const interval = setInterval(loadMessages, 3000);
      return () => clearInterval(interval);
    }
  }, [roomId, userId]);

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  const loadRoom = async () => {
    try {
      const response = await fetch(`/api/chat/rooms?userId=${userId}`);
      const data = await response.json();
      if (response.ok) {
        const currentRoom = data.rooms.find((r: ChatRoom) => r.id === roomId);
        if (currentRoom) {
          setRoom(currentRoom);
        }
      }
    } catch (error) {
      console.error('Failed to load room:', error);
    }
  };

  const loadMessages = async () => {
    if (!roomId || !userId) return;
    
    try {
      const response = await fetch(`/api/chat/${roomId}?userId=${userId}`);
      const data = await response.json();
      if (response.ok) {
        setMessages(data.messages);
      }
    } catch (error) {
      console.error('Failed to load messages:', error);
    } finally {
      setIsLoading(false);
    }
  };

  const sendMessage = async () => {
    if (!inputMessage.trim() || !roomId || !userId || isSending) return;

    setIsSending(true);
    setIsAiTyping(true);
    
    try {
      const response = await fetch(`/api/chat/${roomId}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          userId,
          content: inputMessage.trim(),
          type: 'text'
        })
      });

      if (response.ok) {
        setInputMessage('');
        await loadMessages();
        
        // 模拟AI正在输入的延迟
        setTimeout(() => {
          loadMessages();
          setIsAiTyping(false);
        }, 2000);
      }
    } catch (error) {
      console.error('Failed to send message:', error);
    } finally {
      setIsSending(false);
    }
  };

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  const formatTime = (dateString: string) => {
    const date = new Date(dateString);
    return date.toLocaleTimeString('zh-CN', { 
      hour: '2-digit', 
      minute: '2-digit' 
    });
  };

  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <Loader2 className="w-8 h-8 animate-spin text-pink-500" />
      </div>
    );
  }

  return (
    <main className="min-h-screen flex flex-col bg-gray-50">
      {/* Header */}
      <header className="bg-white border-b border-gray-100 px-4 py-3 flex items-center gap-3 sticky top-0 z-10">
        <button
          onClick={() => router.push('/matches')}
          className="p-2 hover:bg-gray-100 rounded-full transition-colors"
        >
          <ArrowLeft className="w-5 h-5 text-gray-600" />
        </button>
        
        {room && (
          <div className="flex items-center gap-3 flex-1">
            <div className="relative">
              <div className="w-10 h-10 bg-gradient-to-br from-pink-100 to-purple-100 rounded-full flex items-center justify-center">
                {room.partner.avatar ? (
                  <img
                    src={room.partner.avatar}
                    alt={room.partner.name}
                    className="w-full h-full rounded-full object-cover"
                  />
                ) : (
                  <Heart className="w-5 h-5 text-pink-400" />
                )}
              </div>
              {room.partner.isOnline && (
                <div className="absolute bottom-0 right-0 w-3 h-3 bg-green-500 rounded-full border-2 border-white" />
              )}
            </div>
            <div className="flex-1">
              <h1 className="font-semibold text-gray-900">{room.partner.name}</h1>
              <p className="text-xs text-gray-500">
                {room.partner.isOnline ? '在线' : '离线'}
              </p>
            </div>
          </div>
        )}
      </header>

      {/* Messages */}
      <div className="flex-1 overflow-y-auto p-4 space-y-4">
        <AnimatePresence>
          {messages.map((message, index) => {
            const isMe = message.senderId === userId;
            const isSystem = message.type === 'system';
            
            if (isSystem) {
              return (
                <motion.div
                  key={message.id}
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  className="flex justify-center"
                >
                  <span className="px-4 py-2 bg-gradient-to-r from-pink-100 to-purple-100 text-pink-700 text-sm rounded-full">
                    {message.content}
                  </span>
                </motion.div>
              );
            }

            if (message.isAiMessage) {
              return (
                <motion.div
                  key={message.id}
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  className="flex justify-center"
                >
                  <div className="max-w-[80%] bg-gradient-to-r from-indigo-50 to-purple-50 rounded-2xl px-4 py-3">
                    <div className="flex items-center gap-2 mb-1">
                      <Bot className="w-4 h-4 text-indigo-500" />
                      <span className="text-xs font-medium text-indigo-600">
                        {message.aiName || 'AI助手'}
                      </span>
                    </div>
                    <p className="text-sm text-gray-700">{message.content}</p>
                    <span className="text-xs text-gray-400 mt-1 block">
                      {formatTime(message.createdAt)}
                    </span>
                  </div>
                </motion.div>
              );
            }

            return (
              <motion.div
                key={message.id}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                className={`flex ${isMe ? 'justify-end' : 'justify-start'}`}
              >
                <div className={`max-w-[70%] ${isMe ? 'order-2' : 'order-1'}`}>
                  {!isMe && (
                    <p className="text-xs text-gray-500 mb-1 ml-1">
                      {message.senderName}
                    </p>
                  )}
                  <div
                    className={`px-4 py-3 rounded-2xl ${
                      isMe
                        ? 'bg-gradient-to-r from-pink-500 to-purple-600 text-white'
                        : 'bg-white shadow-sm text-gray-900'
                    }`}
                  >
                    <p className="text-sm">{message.content}</p>
                  </div>
                  <span className={`text-xs text-gray-400 mt-1 block ${isMe ? 'text-right' : 'text-left'}`}>
                    {formatTime(message.createdAt)}
                  </span>
                </div>
              </motion.div>
            );
          })}
        </AnimatePresence>

        {/* AI Typing Indicator */}
        {isAiTyping && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            className="flex justify-center"
          >
            <div className="bg-gradient-to-r from-indigo-50 to-purple-50 rounded-2xl px-4 py-3 flex items-center gap-2">
              <Bot className="w-4 h-4 text-indigo-500" />
              <div className="flex gap-1">
                <span className="w-2 h-2 bg-indigo-400 rounded-full animate-bounce" style={{ animationDelay: '0ms' }} />
                <span className="w-2 h-2 bg-indigo-400 rounded-full animate-bounce" style={{ animationDelay: '150ms' }} />
                <span className="w-2 h-2 bg-indigo-400 rounded-full animate-bounce" style={{ animationDelay: '300ms' }} />
              </div>
            </div>
          </motion.div>
        )}

        <div ref={messagesEndRef} />
      </div>

      {/* Input */}
      <div className="bg-white border-t border-gray-100 p-4">
        <div className="flex items-center gap-3 max-w-4xl mx-auto">
          <div className="flex-1 relative">
            <input
              type="text"
              value={inputMessage}
              onChange={e => setInputMessage(e.target.value)}
              onKeyDown={e => e.key === 'Enter' && sendMessage()}
              placeholder="输入消息..."
              className="w-full px-4 py-3 bg-gray-100 rounded-full focus:ring-2 focus:ring-pink-500 focus:bg-white outline-none transition-all"
            />
            <div className="absolute right-2 top-1/2 -translate-y-1/2">
              <Sparkles className="w-5 h-5 text-gray-400" />
            </div>
          </div>
          <button
            onClick={sendMessage}
            disabled={!inputMessage.trim() || isSending}
            className="p-3 bg-gradient-to-r from-pink-500 to-purple-600 text-white rounded-full hover:shadow-lg hover:shadow-pink-500/30 transition-all duration-300 disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {isSending ? (
              <Loader2 className="w-5 h-5 animate-spin" />
            ) : (
              <Send className="w-5 h-5" />
            )}
          </button>
        </div>
        <p className="text-center text-xs text-gray-400 mt-2">
          AI恋爱小助手正在为你们提供聊天建议
        </p>
      </div>
    </main>
  );
}
