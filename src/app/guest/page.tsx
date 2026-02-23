'use client';

import { useEffect, useState, Suspense } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { motion } from 'framer-motion';
import { Heart, Loader2, Sparkles, CheckCircle, User, ArrowRight, AlertCircle } from 'lucide-react';

interface GuestData {
  id: string;
  name: string;
  profile: {
    mbtiType: string;
    romanticStyle: string;
    loveLanguage: string;
    description: string;
  };
  mockMatches: any[];
}

function GuestContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [status, setStatus] = useState<'loading' | 'success' | 'error'>('loading');
  const [message, setMessage] = useState('正在生成体验环境...');
  const [guestData, setGuestData] = useState<GuestData | null>(null);
  const [step, setStep] = useState(0);

  useEffect(() => {
    const locale = searchParams.get('locale') || 'zh';
    createGuestExperience(locale);
  }, [searchParams]);

  const createGuestExperience = async (locale: string) => {
    try {
      const response = await fetch('/api/guest', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ locale })
      });

      const data = await response.json();

      if (response.ok && data.success) {
        setGuestData(data.user);
        setStatus('success');
        setMessage(data.message);

        // 保存游客信息到本地存储
        localStorage.setItem('guestId', data.user.id);
        localStorage.setItem('guestName', data.user.name);
        localStorage.setItem('isGuest', 'true');
        localStorage.setItem('guestMatches', JSON.stringify(data.mockMatches));

        // 延迟后进入下一步
        setTimeout(() => setStep(1), 1500);
      } else {
        setStatus('error');
        setMessage(data.error || '创建体验环境失败');
      }
    } catch (error) {
      setStatus('error');
      setMessage('网络错误，请检查连接后重试');
    }
  };

  const enterExperience = () => {
    router.push('/matches?mode=guest');
  };

  const getStyleLabel = (style: string) => {
    const labels: Record<string, string> = {
      passionate: '激情型',
      stable: '稳定型',
      adventurous: '冒险型',
      romantic: '浪漫型',
      practical: '务实型'
    };
    return labels[style] || style;
  };

  const getLanguageLabel = (lang: string) => {
    const labels: Record<string, string> = {
      words: '肯定言辞',
      acts: '服务行动',
      gifts: '接受礼物',
      time: '优质时间',
      touch: '身体接触'
    };
    return labels[lang] || lang;
  };

  return (
    <div className="max-w-md w-full bg-white rounded-3xl shadow-xl p-8">
      {step === 0 && (
        <>
          {status === 'loading' && (
            <div className="text-center py-8">
              <div className="w-20 h-20 bg-gradient-to-br from-pink-100 to-purple-100 rounded-full flex items-center justify-center mx-auto mb-6">
                <Loader2 className="w-10 h-10 text-pink-500 animate-spin" />
              </div>
              <h1 className="text-2xl font-bold text-gray-900 mb-2">
                游客体验模式
              </h1>
              <p className="text-gray-600">{message}</p>
              <div className="mt-6 flex justify-center gap-2">
                <span className="w-2 h-2 bg-pink-400 rounded-full animate-bounce" />
                <span className="w-2 h-2 bg-pink-400 rounded-full animate-bounce" style={{ animationDelay: '150ms' }} />
                <span className="w-2 h-2 bg-pink-400 rounded-full animate-bounce" style={{ animationDelay: '300ms' }} />
              </div>
            </div>
          )}

          {status === 'success' && guestData && (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              className="text-center"
            >
              <motion.div
                initial={{ scale: 0 }}
                animate={{ scale: 1 }}
                className="w-20 h-20 bg-gradient-to-br from-green-100 to-teal-100 rounded-full flex items-center justify-center mx-auto mb-6"
              >
                <CheckCircle className="w-10 h-10 text-green-500" />
              </motion.div>
              <h1 className="text-2xl font-bold text-gray-900 mb-2">
                体验环境已就绪！
              </h1>
              <p className="text-gray-600 mb-6">
                你好，{guestData.name}
              </p>

              <div className="bg-gradient-to-r from-pink-50 to-purple-50 rounded-2xl p-4 mb-6 text-left">
                <div className="flex items-center gap-2 mb-3">
                  <Sparkles className="w-5 h-5 text-pink-500" />
                  <span className="font-semibold text-gray-900">你的临时性格档案</span>
                </div>
                <div className="space-y-2 text-sm">
                  <div className="flex justify-between">
                    <span className="text-gray-600">MBTI类型</span>
                    <span className="font-medium text-purple-600">{guestData.profile.mbtiType}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-gray-600">恋爱风格</span>
                    <span className="font-medium text-pink-600">{getStyleLabel(guestData.profile.romanticStyle)}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-gray-600">爱的语言</span>
                    <span className="font-medium text-indigo-600">{getLanguageLabel(guestData.profile.loveLanguage)}</span>
                  </div>
                  <p className="text-gray-500 mt-3 text-xs leading-relaxed">
                    {guestData.profile.description}
                  </p>
                </div>
              </div>

              <div className="bg-yellow-50 rounded-xl p-4 mb-6 text-left">
                <div className="flex items-start gap-2">
                  <AlertCircle className="w-5 h-5 text-yellow-600 flex-shrink-0 mt-0.5" />
                  <p className="text-sm text-yellow-700">
                    这是游客体验模式，数据不会保存。体验后建议正式加入平台。
                  </p>
                </div>
              </div>

              <motion.button
                whileHover={{ scale: 1.02 }}
                whileTap={{ scale: 0.98 }}
                onClick={enterExperience}
                className="w-full py-4 bg-gradient-to-r from-pink-500 to-purple-600 text-white font-semibold rounded-xl hover:shadow-lg transition-all flex items-center justify-center gap-2"
              >
                开始体验
                <ArrowRight className="w-5 h-5" />
              </motion.button>
            </motion.div>
          )}

          {status === 'error' && (
            <div className="text-center py-8">
              <div className="w-20 h-20 bg-red-100 rounded-full flex items-center justify-center mx-auto mb-6">
                <Heart className="w-10 h-10 text-red-500" />
              </div>
              <h1 className="text-2xl font-bold text-gray-900 mb-2">
                出错了
              </h1>
              <p className="text-gray-600 mb-6">{message}</p>
              <button
                onClick={() => window.location.reload()}
                className="px-6 py-3 bg-gradient-to-r from-pink-500 to-purple-600 text-white font-medium rounded-xl hover:shadow-lg transition-all"
              >
                重试
              </button>
            </div>
          )}
        </>
      )}
    </div>
  );
}

export default function GuestPage() {
  return (
    <main className="min-h-screen flex items-center justify-center px-4 bg-gradient-to-br from-pink-50 via-purple-50 to-indigo-50">
      <Suspense fallback={
        <div className="max-w-md w-full bg-white rounded-3xl shadow-xl p-8 text-center">
          <div className="w-20 h-20 bg-gradient-to-br from-pink-100 to-purple-100 rounded-full flex items-center justify-center mx-auto mb-6">
            <Loader2 className="w-10 h-10 text-pink-500 animate-spin" />
          </div>
          <h1 className="text-2xl font-bold text-gray-900 mb-2">加载中...</h1>
        </div>
      }>
        <GuestContent />
      </Suspense>
    </main>
  );
}
