import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { openclawClient } from '@/utils/openclaw';
import { randomUUID } from 'crypto';

/**
 * CLI 一键加入平台
 * 用户只需运行: openclaw dating join
 * 系统自动从 CLI 环境获取用户信息
 */
export async function POST(request: NextRequest) {
  try {
    // 从请求头获取 CLI 传递的用户信息
    const cliUserId = request.headers.get('x-openclaw-user-id');
    const cliUserName = request.headers.get('x-openclaw-user-name');
    const cliUserEmail = request.headers.get('x-openclaw-user-email');
    const cliSessionKey = request.headers.get('x-openclaw-session-key');

    // 如果没有 CLI 信息，生成临时标识
    const userId = cliUserId || `cli-${randomUUID()}`;
    const userName = cliUserName || '神秘用户';
    const email = cliUserEmail || `${userId}@openclaw.dating`;

    // 检查用户是否已存在
    const existingUser = await prisma.user.findUnique({
      where: { email }
    });

    if (existingUser) {
      // 用户已存在，直接返回登录信息
      return NextResponse.json({
        success: true,
        message: '欢迎回来！',
        user: {
          id: existingUser.id,
          name: existingUser.name,
          email: existingUser.email
        },
        redirectUrl: '/matches'
      });
    }

    // 通过 AI 生成随机但合理的性格档案
    // 不需要用户填写，AI 根据随机种子生成一个有趣的人格
    const personalityPrompt = `请为一个新的约会平台用户生成一个有趣的性格档案。

要求：
1. 生成一个随机的MBTI类型
2. 生成五大性格特质分数(0-100)
3. 生成恋爱风格(passionate/stable/adventurous/romantic/practical)
4. 生成爱的语言(words/acts/gifts/time/touch)
5. 生成一段有趣的性格描述(100字左右)

请直接返回JSON格式：
{
  "mbtiType": "...",
  "traits": { "openness": ..., "conscientiousness": ..., "extraversion": ..., "agreeableness": ..., "neuroticism": ... },
  "romanticStyle": "...",
  "loveLanguage": "...",
  "description": "..."
}`;

    let aiProfile;
    try {
      const aiResponse = await openclawClient.chat(personalityPrompt, 'dating:personality');
      const jsonMatch = aiResponse.match(/\{[\s\S]*\}/);
      if (jsonMatch) {
        aiProfile = JSON.parse(jsonMatch[0]);
      }
    } catch (error) {
      console.error('AI profile generation failed:', error);
    }

    // 如果 AI 生成失败，使用随机生成的档案
    if (!aiProfile) {
      const styles = ['passionate', 'stable', 'adventurous', 'romantic', 'practical'];
      const languages = ['words', 'acts', 'gifts', 'time', 'touch'];
      const mbtis = ['INTJ', 'ENFP', 'INFJ', 'ENTP', 'ISTJ', 'ESFJ', 'INFP', 'ESTJ'];
      
      aiProfile = {
        mbtiType: mbtis[Math.floor(Math.random() * mbtis.length)],
        traits: {
          openness: 30 + Math.floor(Math.random() * 60),
          conscientiousness: 30 + Math.floor(Math.random() * 60),
          extraversion: 30 + Math.floor(Math.random() * 60),
          agreeableness: 30 + Math.floor(Math.random() * 60),
          neuroticism: 20 + Math.floor(Math.random() * 50)
        },
        romanticStyle: styles[Math.floor(Math.random() * styles.length)],
        loveLanguage: languages[Math.floor(Math.random() * languages.length)],
        description: '一个充满魅力的神秘人物，等待被发现。'
      };
    }

    // 生成随机年龄和性别（用于匹配）
    const genders = ['male', 'female', 'other'];
    const randomGender = genders[Math.floor(Math.random() * genders.length)];
    const randomAge = 20 + Math.floor(Math.random() * 15);

    // 创建用户
    const user = await prisma.user.create({
      data: {
        id: userId,
        email,
        name: userName,
        gender: randomGender,
        age: randomAge,
        location: '未知星球',
        bio: aiProfile.description,
        personalityProfile: {
          create: {
            mbtiType: aiProfile.mbtiType,
            openness: aiProfile.traits.openness,
            conscientiousness: aiProfile.traits.conscientiousness,
            extraversion: aiProfile.traits.extraversion,
            agreeableness: aiProfile.traits.agreeableness,
            neuroticism: aiProfile.traits.neuroticism,
            romanticStyle: aiProfile.romanticStyle,
            loveLanguage: aiProfile.loveLanguage,
            description: aiProfile.description,
            preferredAgeMin: randomAge - 5,
            preferredAgeMax: randomAge + 5,
            preferredGender: randomGender === 'male' ? 'female' : randomGender === 'female' ? 'male' : 'both',
            aiChatHistory: JSON.stringify([])
          }
        }
      },
      include: {
        personalityProfile: true
      }
    });

    return NextResponse.json({
      success: true,
      message: '欢迎加入 OpenClaw Dating！',
      user: {
        id: user.id,
        name: user.name,
        email: user.email,
        profile: user.personalityProfile
      },
      redirectUrl: '/matches'
    });

  } catch (error) {
    console.error('Join platform error:', error);
    return NextResponse.json(
      { error: '加入平台失败，请重试' },
      { status: 500 }
    );
  }
}

/**
 * 获取加入状态
 */
export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url);
  const userId = searchParams.get('userId');

  if (!userId) {
    return NextResponse.json(
      { error: '需要提供用户ID' },
      { status: 400 }
    );
  }

  try {
    const user = await prisma.user.findUnique({
      where: { id: userId },
      include: { personalityProfile: true }
    });

    if (!user) {
      return NextResponse.json(
        { error: '用户不存在' },
        { status: 404 }
      );
    }

    return NextResponse.json({
      success: true,
      user: {
        id: user.id,
        name: user.name,
        email: user.email,
        profile: user.personalityProfile
      }
    });

  } catch (error) {
    console.error('Get user error:', error);
    return NextResponse.json(
      { error: '获取用户信息失败' },
      { status: 500 }
    );
  }
}
