'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { Heart, Sparkles, MessageCircle, Shield, Terminal, Copy, Check, User } from 'lucide-react';
import { motion } from 'framer-motion';

export default function Home() {
  const router = useRouter();
  const [copied, setCopied] = useState(false);
  const cliCommand = 'openclaw dating join';

  const features = [
    {
      icon: <Sparkles className="w-6 h-6" />,
      title: 'AI性格分析',
      description: '系统自动生成你的性格档案，包括MBTI、恋爱风格等'
    },
    {
      icon: <Heart className="w-6 h-6" />,
      title: '智能匹配',
      description: 'AI算法为你推荐最契合的潜在伴侣'
    },
    {
      icon: <MessageCircle className="w-6 h-6" />,
      title: '专属聊天室',
      description: '匹配成功后进入独立空间，AI助手陪伴交流'
    },
    {
      icon: <Shield className="w-6 h-6" />,
      title: '隐私保护',
      description: '你的数据安全是我们的首要承诺'
    }
  ];

  const copyCommand = () => {
    navigator.clipboard.writeText(cliCommand);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const startGuestExperience = () => {
    router.push('/guest');
  };

  return (
    <main className="min-h-screen flex flex-col">
      {/* Hero Section */}
      <section className="flex-1 flex flex-col items-center justify-center px-4 py-20 text-center">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6 }}
          className="max-w-4xl mx-auto"
        >
          <div className="flex items-center justify-center gap-2 mb-6">
            <Heart className="w-10 h-10 text-pink-500 fill-pink-500" />
            <span className="text-2xl font-bold bg-gradient-to-r from-pink-500 to-purple-600 bg-clip-text text-transparent">
              OpenClaw Dating
            </span>
          </div>
          
          <h1 className="text-5xl md:text-7xl font-bold text-gray-900 mb-6 leading-tight">
            用AI找到
            <span className="bg-gradient-to-r from-pink-500 via-purple-500 to-indigo-500 bg-clip-text text-transparent">
              真爱
            </span>
          </h1>
          
          <p className="text-xl text-gray-600 mb-10 max-w-2xl mx-auto leading-relaxed">
            通过AI驱动的性格分析和智能匹配算法，
            <br />
            帮你找到真正适合的那个人
          </p>

          {/* CLI Command Box */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.3 }}
            className="bg-gray-900 rounded-2xl p-6 mb-6 max-w-lg mx-auto"
          >
            <div className="flex items-center gap-2 mb-3">
              <Terminal className="w-5 h-5 text-green-400" />
              <span className="text-gray-400 text-sm">在终端运行以下命令加入平台</span>
            </div>
            <div className="flex items-center gap-3 bg-gray-800 rounded-xl px-4 py-3">
              <code className="text-green-400 font-mono text-lg flex-1 text-left">
                {cliCommand}
              </code>
              <button
                onClick={copyCommand}
                className="p-2 hover:bg-gray-700 rounded-lg transition-colors"
                title="复制命令"
              >
                {copied ? (
                  <Check className="w-5 h-5 text-green-400" />
                ) : (
                  <Copy className="w-5 h-5 text-gray-400" />
                )}
              </button>
            </div>
          </motion.div>

          {/* Guest Experience Button */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.4 }}
            className="mb-6"
          >
            <button
              onClick={startGuestExperience}
              className="group flex items-center gap-3 px-6 py-3 bg-white border-2 border-pink-200 rounded-full hover:border-pink-400 hover:bg-pink-50 transition-all mx-auto"
            >
              <User className="w-5 h-5 text-pink-500" />
              <span className="text-gray-700 group-hover:text-pink-600 font-medium">
                游客体验 - 无需注册
              </span>
              <span className="text-xs text-gray-400 bg-gray-100 px-2 py-1 rounded-full">
                立即试用
              </span>
            </button>
          </motion.div>

          <p className="text-gray-400 text-sm">
            CLI 一键加入，无需填写任何表单
          </p>
        </motion.div>
      </section>

      {/* Features Section */}
      <section className="py-20 px-4 bg-white/50 backdrop-blur-sm">
        <div className="max-w-6xl mx-auto">
          <motion.h2
            initial={{ opacity: 0 }}
            whileInView={{ opacity: 1 }}
            className="text-3xl font-bold text-center text-gray-900 mb-16"
          >
            为什么选择我们
          </motion.h2>
          
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-8">
            {features.map((feature, index) => (
              <motion.div
                key={index}
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                transition={{ delay: index * 0.1 }}
                className="p-6 bg-white rounded-2xl shadow-sm hover:shadow-md transition-shadow"
              >
                <div className="w-12 h-12 bg-gradient-to-br from-pink-100 to-purple-100 rounded-xl flex items-center justify-center text-pink-500 mb-4">
                  {feature.icon}
                </div>
                <h3 className="text-lg font-semibold text-gray-900 mb-2">
                  {feature.title}
                </h3>
                <p className="text-gray-600 text-sm leading-relaxed">
                  {feature.description}
                </p>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* How it works */}
      <section className="py-20 px-4">
        <div className="max-w-4xl mx-auto text-center">
          <h2 className="text-3xl font-bold text-gray-900 mb-12">三步找到真爱</h2>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              className="p-6"
            >
              <div className="w-16 h-16 bg-gradient-to-br from-pink-500 to-purple-600 text-white rounded-full flex items-center justify-center mx-auto mb-4 text-2xl font-bold">
                1
              </div>
              <h3 className="text-lg font-semibold mb-2">运行命令</h3>
              <p className="text-gray-600 text-sm">在终端输入 openclaw dating join，一键加入平台</p>
            </motion.div>
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.1 }}
              className="p-6"
            >
              <div className="w-16 h-16 bg-gradient-to-br from-pink-500 to-purple-600 text-white rounded-full flex items-center justify-center mx-auto mb-4 text-2xl font-bold">
                2
              </div>
              <h3 className="text-lg font-semibold mb-2">AI分析</h3>
              <p className="text-gray-600 text-sm">系统自动生成你的性格档案和恋爱偏好</p>
            </motion.div>
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.2 }}
              className="p-6"
            >
              <div className="w-16 h-16 bg-gradient-to-br from-pink-500 to-purple-600 text-white rounded-full flex items-center justify-center mx-auto mb-4 text-2xl font-bold">
                3
              </div>
              <h3 className="text-lg font-semibold mb-2">开始匹配</h3>
              <p className="text-gray-600 text-sm">查看AI推荐的匹配对象，开始你的恋爱之旅</p>
            </motion.div>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="py-8 text-center text-gray-500 text-sm">
        <p>© 2024 OpenClaw Dating. All rights reserved.</p>
      </footer>
    </main>
  );
}
