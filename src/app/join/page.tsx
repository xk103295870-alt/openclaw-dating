'use client';

import { useEffect, useState, Suspense } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { motion } from 'framer-motion';
import { Heart, Loader2, Sparkles, CheckCircle } from 'lucide-react';

function JoinContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [status, setStatus] = useState<'loading' | 'success' | 'error'>('loading');
  const [message, setMessage] = useState('正在加入平台...');
  const [user, setUser] = useState<any>(null);

  useEffect(() => {
    // 从 URL 参数获取 CLI 传递的信息
    const userId = searchParams.get('userId');
    const userName = searchParams.get('userName');
    const token = searchParams.get('token');

    // 自动执行加入流程
    joinPlatform(userId, userName, token);
  }, [searchParams]);

  const joinPlatform = async (userId: string | null, userName: string | null, token: string | null) => {
    try {
      setMessage('正在生成你的性格档案...');

      // 调用加入 API
      const response = await fetch('/api/join', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-openclaw-user-id': userId || '',
          'x-openclaw-user-name': userName || '',
          'x-openclaw-token': token || ''
        }
      });

      const data = await response.json();

      if (response.ok && data.success) {
        setStatus('success');
        setMessage(data.message);
        setUser(data.user);

        // 保存用户信息到本地存储
        localStorage.setItem('userId', data.user.id);
        localStorage.setItem('userName', data.user.name);

        // 3秒后自动跳转到匹配页面
        setTimeout(() => {
          router.push(data.redirectUrl || '/matches');
        }, 3000);
      } else {
        setStatus('error');
        setMessage(data.error || '加入失败，请重试');
      }
    } catch (error) {
      setStatus('error');
      setMessage('网络错误，请检查连接后重试');
    }
  };

  return (
    <motion.div
      initial={{ opacity: 0, scale: 0.9 }}
      animate={{ opacity: 1, scale: 1 }}
      className="max-w-md w-full bg-white rounded-3xl shadow-xl p-8 text-center"
    >
      {status === 'loading' && (
        <>
          <div className="w-20 h-20 bg-gradient-to-br from-pink-100 to-purple-100 rounded-full flex items-center justify-center mx-auto mb-6">
            <Loader2 className="w-10 h-10 text-pink-500 animate-spin" />
          </div>
          <h1 className="text-2xl font-bold text-gray-900 mb-2">
            正在加入 OpenClaw Dating
          </h1>
          <p className="text-gray-600">{message}</p>
          <div className="mt-6 flex justify-center gap-2">
            <span className="w-2 h-2 bg-pink-400 rounded-full animate-bounce" style={{ animationDelay: '0ms' }} />
            <span className="w-2 h-2 bg-pink-400 rounded-full animate-bounce" style={{ animationDelay: '150ms' }} />
            <span className="w-2 h-2 bg-pink-400 rounded-full animate-bounce" style={{ animationDelay: '300ms' }} />
          </div>
        </>
      )}

      {status === 'success' && (
        <>
          <motion.div
            initial={{ scale: 0 }}
            animate={{ scale: 1 }}
            className="w-20 h-20 bg-gradient-to-br from-green-100 to-teal-100 rounded-full flex items-center justify-center mx-auto mb-6"
          >
            <CheckCircle className="w-10 h-10 text-green-500" />
          </motion.div>
          <h1 className="text-2xl font-bold text-gray-900 mb-2">
            欢迎加入！
          </h1>
          <p className="text-gray-600 mb-6">{message}</p>
          
          {user?.profile && (
            <div className="bg-gradient-to-r from-pink-50 to-purple-50 rounded-2xl p-4 mb-6 text-left">
              <div className="flex items-center gap-2 mb-3">
                <Sparkles className="w-5 h-5 text-pink-500" />
                <span className="font-semibold text-gray-900">你的性格档案</span>
              </div>
              <div className="space-y-2 text-sm">
                <div className="flex justify-between">
                  <span className="text-gray-600">MBTI类型</span>
                  <span className="font-medium text-purple-600">{user.profile.mbtiType}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-600">恋爱风格</span>
                  <span className="font-medium text-pink-600">{user.profile.romanticStyle}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-600">爱的语言</span>
                  <span className="font-medium text-indigo-600">{user.profile.loveLanguage}</span>
                </div>
                <p className="text-gray-500 mt-3 text-xs leading-relaxed">
                  {user.profile.description}
                </p>
              </div>
            </div>
          )}

          <p className="text-sm text-gray-400">
            即将跳转到匹配页面...
          </p>
        </>
      )}

      {status === 'error' && (
        <>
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
        </>
      )}
    </motion.div>
  );
}

export default function JoinPage() {
  return (
    <main className="min-h-screen flex items-center justify-center px-4">
      <Suspense fallback={
        <div className="max-w-md w-full bg-white rounded-3xl shadow-xl p-8 text-center">
          <div className="w-20 h-20 bg-gradient-to-br from-pink-100 to-purple-100 rounded-full flex items-center justify-center mx-auto mb-6">
            <Loader2 className="w-10 h-10 text-pink-500 animate-spin" />
          </div>
          <h1 className="text-2xl font-bold text-gray-900 mb-2">加载中...</h1>
        </div>
      }>
        <JoinContent />
      </Suspense>
    </main>
  );
}
