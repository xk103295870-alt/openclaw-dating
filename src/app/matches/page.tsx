'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { motion, AnimatePresence } from 'framer-motion';
import { Heart, Sparkles, MessageCircle, X, Check, Loader2, User } from 'lucide-react';

interface Match {
  id: string;
  partner: {
    id: string;
    name: string;
    avatar?: string;
    age?: number;
    location?: string;
    bio?: string;
    mbtiType?: string;
    romanticStyle?: string;
  };
  compatibilityScore: number;
  aiReason: string;
  status: string;
  chatRoomId?: string;
}

export default function MatchesPage() {
  const router = useRouter();
  const [matches, setMatches] = useState<Match[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isGenerating, setIsGenerating] = useState(false);
  const [userId, setUserId] = useState<string | null>(null);
  const [selectedMatch, setSelectedMatch] = useState<Match | null>(null);

  useEffect(() => {
    const storedUserId = localStorage.getItem('userId');
    if (!storedUserId) {
      router.push('/register');
      return;
    }
    setUserId(storedUserId);
    loadMatches(storedUserId);
  }, [router]);

  const loadMatches = async (uid: string) => {
    try {
      const response = await fetch(`/api/matches?userId=${uid}`);
      const data = await response.json();
      if (response.ok) {
        setMatches(data.matches);
      }
    } catch (error) {
      console.error('Failed to load matches:', error);
    } finally {
      setIsLoading(false);
    }
  };

  const generateMatches = async () => {
    if (!userId) return;
    
    setIsGenerating(true);
    try {
      const response = await fetch('/api/matches', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ userId })
      });
      
      const data = await response.json();
      if (response.ok) {
        setMatches(prev => [...data.matches, ...prev]);
      } else {
        alert(data.error || '生成匹配失败');
      }
    } catch (error) {
      console.error('Failed to generate matches:', error);
      alert('生成匹配失败，请重试');
    } finally {
      setIsGenerating(false);
    }
  };

  const handleMatchAction = async (matchId: string, action: 'accepted' | 'rejected') => {
    if (!userId) return;

    try {
      const response = await fetch(`/api/matches/${matchId}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ userId, status: action })
      });

      const data = await response.json();
      
      if (response.ok) {
        if (action === 'accepted' && data.chatRoom) {
          // 跳转到聊天室
          router.push(`/chat/${data.chatRoom.id}`);
        } else {
          // 更新本地状态
          setMatches(prev => prev.map(m => 
            m.id === matchId ? { ...m, status: action } : m
          ));
          setSelectedMatch(null);
        }
      }
    } catch (error) {
      console.error('Failed to update match:', error);
    }
  };

  const getRomanticStyleLabel = (style?: string) => {
    const labels: Record<string, string> = {
      passionate: '激情型',
      stable: '稳定型',
      adventurous: '冒险型',
      romantic: '浪漫型',
      practical: '务实型'
    };
    return labels[style || ''] || style;
  };

  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <Loader2 className="w-8 h-8 animate-spin text-pink-500" />
      </div>
    );
  }

  const pendingMatches = matches.filter(m => m.status === 'pending');
  const acceptedMatches = matches.filter(m => m.status === 'accepted');

  return (
    <main className="min-h-screen py-8 px-4">
      <div className="max-w-4xl mx-auto">
        {/* Header */}
        <header className="text-center mb-10">
          <div className="flex items-center justify-center gap-2 mb-4">
            <Heart className="w-8 h-8 text-pink-500 fill-pink-500" />
            <h1 className="text-2xl font-bold text-gray-900">你的匹配</h1>
          </div>
          <p className="text-gray-600">
            AI为你精心挑选的潜在伴侣
          </p>
        </header>

        {/* Generate Button */}
        {pendingMatches.length === 0 && (
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="text-center mb-10"
          >
            <button
              onClick={generateMatches}
              disabled={isGenerating}
              className="px-8 py-4 bg-gradient-to-r from-pink-500 to-purple-600 text-white font-semibold rounded-full shadow-lg shadow-pink-500/30 hover:shadow-pink-500/50 transition-all duration-300 disabled:opacity-70 flex items-center gap-2 mx-auto"
            >
              {isGenerating ? (
                <>
                  <Loader2 className="w-5 h-5 animate-spin" />
                  AI分析中...
                </>
              ) : (
                <>
                  <Sparkles className="w-5 h-5" />
                  寻找匹配
                </>
              )}
            </button>
          </motion.div>
        )}

        {/* Pending Matches */}
        {pendingMatches.length > 0 && (
          <section className="mb-10">
            <h2 className="text-lg font-semibold text-gray-900 mb-4 flex items-center gap-2">
              <Sparkles className="w-5 h-5 text-pink-500" />
              待确认的匹配
            </h2>
            <div className="grid gap-4">
              {pendingMatches.map((match, index) => (
                <motion.div
                  key={match.id}
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: index * 0.1 }}
                  onClick={() => setSelectedMatch(match)}
                  className="bg-white rounded-2xl shadow-sm p-6 cursor-pointer hover:shadow-md transition-shadow"
                >
                  <div className="flex items-start gap-4">
                    <div className="w-16 h-16 bg-gradient-to-br from-pink-100 to-purple-100 rounded-full flex items-center justify-center flex-shrink-0">
                      {match.partner.avatar ? (
                        <img
                          src={match.partner.avatar}
                          alt={match.partner.name}
                          className="w-full h-full rounded-full object-cover"
                        />
                      ) : (
                        <User className="w-8 h-8 text-pink-400" />
                      )}
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 mb-1">
                        <h3 className="text-lg font-semibold text-gray-900">
                          {match.partner.name}
                        </h3>
                        {match.partner.age && (
                          <span className="text-sm text-gray-500">{match.partner.age}岁</span>
                        )}
                      </div>
                      {match.partner.location && (
                        <p className="text-sm text-gray-500 mb-2">{match.partner.location}</p>
                      )}
                      <div className="flex items-center gap-2 mb-3">
                        <span className="px-2 py-1 bg-pink-100 text-pink-700 text-xs rounded-full">
                          匹配度 {match.compatibilityScore}%
                        </span>
                        {match.partner.mbtiType && (
                          <span className="px-2 py-1 bg-purple-100 text-purple-700 text-xs rounded-full">
                            {match.partner.mbtiType}
                          </span>
                        )}
                        {match.partner.romanticStyle && (
                          <span className="px-2 py-1 bg-indigo-100 text-indigo-700 text-xs rounded-full">
                            {getRomanticStyleLabel(match.partner.romanticStyle)}
                          </span>
                        )}
                      </div>
                      <p className="text-sm text-gray-600 line-clamp-2">
                        {match.aiReason}
                      </p>
                    </div>
                    <div className="flex flex-col gap-2">
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          handleMatchAction(match.id, 'accepted');
                        }}
                        className="p-2 bg-green-100 text-green-600 rounded-full hover:bg-green-200 transition-colors"
                      >
                        <Check className="w-5 h-5" />
                      </button>
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          handleMatchAction(match.id, 'rejected');
                        }}
                        className="p-2 bg-red-100 text-red-600 rounded-full hover:bg-red-200 transition-colors"
                      >
                        <X className="w-5 h-5" />
                      </button>
                    </div>
                  </div>
                </motion.div>
              ))}
            </div>
          </section>
        )}

        {/* Accepted Matches */}
        {acceptedMatches.length > 0 && (
          <section>
            <h2 className="text-lg font-semibold text-gray-900 mb-4 flex items-center gap-2">
              <MessageCircle className="w-5 h-5 text-green-500" />
              已匹配
            </h2>
            <div className="grid gap-4">
              {acceptedMatches.map((match, index) => (
                <motion.div
                  key={match.id}
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: index * 0.1 }}
                  onClick={() => match.chatRoomId && router.push(`/chat/${match.chatRoomId}`)}
                  className="bg-white rounded-2xl shadow-sm p-6 cursor-pointer hover:shadow-md transition-shadow"
                >
                  <div className="flex items-center gap-4">
                    <div className="w-14 h-14 bg-gradient-to-br from-green-100 to-teal-100 rounded-full flex items-center justify-center">
                      {match.partner.avatar ? (
                        <img
                          src={match.partner.avatar}
                          alt={match.partner.name}
                          className="w-full h-full rounded-full object-cover"
                        />
                      ) : (
                        <User className="w-7 h-7 text-green-500" />
                      )}
                    </div>
                    <div className="flex-1">
                      <h3 className="font-semibold text-gray-900">{match.partner.name}</h3>
                      <p className="text-sm text-gray-500">点击开始聊天</p>
                    </div>
                    <MessageCircle className="w-5 h-5 text-gray-400" />
                  </div>
                </motion.div>
              ))}
            </div>
          </section>
        )}

        {/* Match Detail Modal */}
        <AnimatePresence>
          {selectedMatch && (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="fixed inset-0 bg-black/50 flex items-center justify-center p-4 z-50"
              onClick={() => setSelectedMatch(null)}
            >
              <motion.div
                initial={{ scale: 0.9, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
                exit={{ scale: 0.9, opacity: 0 }}
                onClick={e => e.stopPropagation()}
                className="bg-white rounded-2xl p-8 max-w-md w-full"
              >
                <div className="text-center mb-6">
                  <div className="w-20 h-20 bg-gradient-to-br from-pink-100 to-purple-100 rounded-full flex items-center justify-center mx-auto mb-4">
                    {selectedMatch.partner.avatar ? (
                      <img
                        src={selectedMatch.partner.avatar}
                        alt={selectedMatch.partner.name}
                        className="w-full h-full rounded-full object-cover"
                      />
                    ) : (
                      <User className="w-10 h-10 text-pink-400" />
                    )}
                  </div>
                  <h2 className="text-2xl font-bold text-gray-900 mb-1">
                    {selectedMatch.partner.name}
                  </h2>
                  <div className="flex items-center justify-center gap-2 text-sm text-gray-500">
                    {selectedMatch.partner.age && <span>{selectedMatch.partner.age}岁</span>}
                    {selectedMatch.partner.location && (
                      <>
                        <span>·</span>
                        <span>{selectedMatch.partner.location}</span>
                      </>
                    )}
                  </div>
                </div>

                <div className="flex items-center justify-center gap-2 mb-6">
                  <span className="px-3 py-1 bg-pink-100 text-pink-700 rounded-full text-sm font-medium">
                    匹配度 {selectedMatch.compatibilityScore}%
                  </span>
                  {selectedMatch.partner.mbtiType && (
                    <span className="px-3 py-1 bg-purple-100 text-purple-700 rounded-full text-sm font-medium">
                      {selectedMatch.partner.mbtiType}
                    </span>
                  )}
                </div>

                <div className="bg-gray-50 rounded-xl p-4 mb-6">
                  <h3 className="text-sm font-medium text-gray-700 mb-2">AI推荐理由</h3>
                  <p className="text-gray-600 text-sm leading-relaxed">
                    {selectedMatch.aiReason}
                  </p>
                </div>

                {selectedMatch.partner.bio && (
                  <div className="mb-6">
                    <h3 className="text-sm font-medium text-gray-700 mb-2">个人简介</h3>
                    <p className="text-gray-600 text-sm">{selectedMatch.partner.bio}</p>
                  </div>
                )}

                <div className="flex gap-3">
                  <button
                    onClick={() => handleMatchAction(selectedMatch.id, 'rejected')}
                    className="flex-1 py-3 border-2 border-gray-200 text-gray-700 font-medium rounded-xl hover:bg-gray-50 transition-colors"
                  >
                    不合适
                  </button>
                  <button
                    onClick={() => handleMatchAction(selectedMatch.id, 'accepted')}
                    className="flex-1 py-3 bg-gradient-to-r from-pink-500 to-purple-600 text-white font-medium rounded-xl hover:shadow-lg transition-all"
                  >
                    开始聊天
                  </button>
                </div>
              </motion.div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </main>
  );
}
