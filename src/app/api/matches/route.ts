import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { openclawClient } from '@/utils/openclaw';

// 获取用户的匹配列表
export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const userId = searchParams.get('userId');

    if (!userId) {
      return NextResponse.json(
        { error: '需要提供用户ID' },
        { status: 400 }
      );
    }

    // 获取用户的匹配列表
    const matches = await prisma.match.findMany({
      where: {
        OR: [
          { user1Id: userId },
          { user2Id: userId }
        ]
      },
      include: {
        user1: {
          include: {
            personalityProfile: true
          }
        },
        user2: {
          include: {
            personalityProfile: true
          }
        },
        chatRoom: true
      },
      orderBy: {
        compatibilityScore: 'desc'
      }
    });

    // 格式化返回数据
    const formattedMatches = matches.map(match => {
      const isUser1 = match.user1Id === userId;
      const partner = isUser1 ? match.user2 : match.user1;
      
      return {
        id: match.id,
        partner: {
          id: partner.id,
          name: partner.name,
          avatar: partner.avatar,
          age: partner.age,
          location: partner.location,
          bio: partner.bio,
          mbtiType: partner.personalityProfile?.mbtiType,
          romanticStyle: partner.personalityProfile?.romanticStyle,
        },
        compatibilityScore: match.compatibilityScore,
        aiReason: match.aiReason,
        status: match.status,
        chatRoomId: match.chatRoom?.id,
        createdAt: match.createdAt
      };
    });

    return NextResponse.json({ matches: formattedMatches });

  } catch (error) {
    console.error('Get matches error:', error);
    return NextResponse.json(
      { error: '获取匹配列表失败' },
      { status: 500 }
    );
  }
}

// 为用户生成新的匹配
export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { userId } = body;

    if (!userId) {
      return NextResponse.json(
        { error: '需要提供用户ID' },
        { status: 400 }
      );
    }

    // 获取当前用户的性格档案
    const currentUser = await prisma.user.findUnique({
      where: { id: userId },
      include: { personalityProfile: true }
    });

    if (!currentUser || !currentUser.personalityProfile) {
      return NextResponse.json(
        { error: '用户不存在或未完成性格测试' },
        { status: 404 }
      );
    }

    // 查找潜在的匹配对象
    const potentialMatches = await prisma.user.findMany({
      where: {
        id: { not: userId },
        gender: currentUser.personalityProfile.preferredGender === 'both' 
          ? undefined 
          : currentUser.personalityProfile.preferredGender,
        age: {
          gte: currentUser.personalityProfile.preferredAgeMin,
          lte: currentUser.personalityProfile.preferredAgeMax,
        },
        // 排除已经匹配过的用户
        NOT: {
          OR: [
            {
              matchesAsUser1: {
                some: {
                  user2Id: userId,
                  status: { in: ['pending', 'accepted'] }
                }
              }
            },
            {
              matchesAsUser2: {
                some: {
                  user1Id: userId,
                  status: { in: ['pending', 'accepted'] }
                }
              }
            }
          ]
        },
        personalityProfile: { isNot: null }
      },
      include: {
        personalityProfile: true
      },
      take: 20
    });

    if (potentialMatches.length === 0) {
      return NextResponse.json(
        { error: '暂时没有找到合适的匹配对象' },
        { status: 404 }
      );
    }

    // 计算匹配分数并排序
    const scoredMatches = potentialMatches.map(candidate => {
      const score = calculateCompatibility(
        currentUser.personalityProfile!,
        candidate.personalityProfile!
      );
      return { candidate, score };
    }).sort((a, b) => b.score - a.score);

    // 选择前3个最佳匹配
    const topMatches = scoredMatches.slice(0, 3);

    // 为每个匹配生成AI推荐理由并创建匹配记录
    const createdMatches = [];
    for (const { candidate, score } of topMatches) {
      // 生成AI推荐理由
      let aiReason = '';
      try {
        aiReason = await openclawClient.generateMatchReason(
          currentUser.personalityProfile,
          candidate.personalityProfile
        );
      } catch (error) {
        console.error('AI match reason generation failed:', error);
        aiReason = generateDefaultMatchReason(
          currentUser.personalityProfile!,
          candidate.personalityProfile!
        );
      }

      // 创建匹配记录
      const match = await prisma.match.create({
        data: {
          user1Id: currentUser.id,
          user2Id: candidate.id,
          compatibilityScore: Math.round(score),
          aiReason,
          status: 'pending'
        }
      });

      createdMatches.push({
        id: match.id,
        partner: {
          id: candidate.id,
          name: candidate.name,
          avatar: candidate.avatar,
          age: candidate.age,
          location: candidate.location,
          bio: candidate.bio,
          mbtiType: candidate.personalityProfile?.mbtiType,
          romanticStyle: candidate.personalityProfile?.romanticStyle,
        },
        compatibilityScore: Math.round(score),
        aiReason,
        status: 'pending'
      });
    }

    return NextResponse.json({ matches: createdMatches });

  } catch (error) {
    console.error('Create matches error:', error);
    return NextResponse.json(
      { error: '生成匹配失败' },
      { status: 500 }
    );
  }
}

// 计算兼容性分数 (0-100)
function calculateCompatibility(
  profile1: {
    mbtiType?: string | null;
    openness: number;
    conscientiousness: number;
    extraversion: number;
    agreeableness: number;
    neuroticism: number;
    romanticStyle?: string | null;
    loveLanguage?: string | null;
  },
  profile2: {
    mbtiType?: string | null;
    openness: number;
    conscientiousness: number;
    extraversion: number;
    agreeableness: number;
    neuroticism: number;
    romanticStyle?: string | null;
    loveLanguage?: string | null;
  }
): number {
  let score = 50; // 基础分

  // 1. MBTI 兼容性 (最高20分)
  if (profile1.mbtiType && profile2.mbtiType) {
    score += calculateMBTICompatibility(profile1.mbtiType, profile2.mbtiType);
  }

  // 2. 五大特质互补性 (最高20分)
  // 外向-内向互补
  const extraversionDiff = Math.abs(profile1.extraversion - profile2.extraversion);
  score += (100 - extraversionDiff) * 0.05; // 相似或适度互补

  // 开放性相似
  const opennessDiff = Math.abs(profile1.openness - profile2.openness);
  score += (100 - opennessDiff) * 0.05;

  // 宜人性相似
  const agreeablenessDiff = Math.abs(profile1.agreeableness - profile2.agreeableness);
  score += (100 - agreeablenessDiff) * 0.05;

  // 尽责性互补（一个高一个低可以平衡）
  const conscientiousnessDiff = Math.abs(profile1.conscientiousness - profile2.conscientiousness);
  score += (100 - conscientiousnessDiff) * 0.03 + (conscientiousnessDiff > 30 ? 2 : 0);

  // 神经质（都低比较好）
  const neuroticismAvg = (profile1.neuroticism + profile2.neuroticism) / 2;
  score += (100 - neuroticismAvg) * 0.02;

  // 3. 恋爱风格兼容性 (最高5分)
  if (profile1.romanticStyle && profile2.romanticStyle) {
    const compatibleStyles: Record<string, string[]> = {
      passionate: ['romantic', 'adventurous'],
      stable: ['practical', 'romantic'],
      adventurous: ['passionate', 'romantic'],
      romantic: ['passionate', 'stable', 'adventurous', 'practical'],
      practical: ['stable', 'romantic']
    };
    
    if (profile1.romanticStyle === profile2.romanticStyle) {
      score += 5;
    } else if (compatibleStyles[profile1.romanticStyle]?.includes(profile2.romanticStyle)) {
      score += 3;
    }
  }

  // 4. 爱的语言互补性 (最高5分)
  if (profile1.loveLanguage && profile2.loveLanguage) {
    if (profile1.loveLanguage !== profile2.loveLanguage) {
      score += 5; // 不同的爱的语言可以互补
    } else {
      score += 3; // 相同也能理解彼此
    }
  }

  return Math.min(100, Math.max(0, score));
}

// 计算 MBTI 兼容性
function calculateMBTICompatibility(mbti1: string, mbti2: string): number {
  // 简化的 MBTI 兼容性规则
  const compatiblePairs: Record<string, string[]> = {
    'INTJ': ['ENFP', 'ENTP', 'INTJ', 'INFJ'],
    'INTP': ['ENTJ', 'ESTJ', 'INTP', 'INFP'],
    'ENTJ': ['INTP', 'INFP', 'ENTJ', 'ENFJ'],
    'ENTP': ['INTJ', 'INFJ', 'ENTP', 'ENFP'],
    'INFJ': ['ENFP', 'ENTP', 'INFJ', 'INTJ'],
    'INFP': ['ENFJ', 'ENTJ', 'INFP', 'INTP'],
    'ENFJ': ['INFP', 'ISFP', 'ENFJ', 'INFJ'],
    'ENFP': ['INFJ', 'INTJ', 'ENFP', 'ENTP'],
    'ISTJ': ['ESFP', 'ESTP', 'ISTJ', 'ISFJ'],
    'ISFJ': ['ESFP', 'ESTP', 'ISFJ', 'ISTJ'],
    'ESTJ': ['ISTP', 'ISFP', 'ESTJ', 'ESFJ'],
    'ESFJ': ['ISTP', 'ISFP', 'ESFJ', 'ESTJ'],
    'ISTP': ['ESFJ', 'ESTJ', 'ISTP', 'ISFP'],
    'ISFP': ['ENFJ', 'ESFJ', 'ISFP', 'ISTP'],
    'ESTP': ['ISFJ', 'ISTJ', 'ESTP', 'ESFP'],
    'ESFP': ['ISFJ', 'ISTJ', 'ESFP', 'ESTP']
  };

  if (mbti1 === mbti2) return 15;
  if (compatiblePairs[mbti1]?.includes(mbti2)) return 20;
  return 10;
}

// 生成默认匹配理由
function generateDefaultMatchReason(
  profile1: {
    mbtiType?: string | null;
    romanticStyle?: string | null;
    loveLanguage?: string | null;
  },
  profile2: {
    mbtiType?: string | null;
    romanticStyle?: string | null;
    loveLanguage?: string | null;
  }
): string {
  const reasons = [];
  
  if (profile1.mbtiType && profile2.mbtiType) {
    reasons.push(`你们的MBTI类型${profile1.mbtiType}和${profile2.mbtiType}有很好的互补性`);
  }
  
  if (profile1.romanticStyle && profile2.romanticStyle) {
    if (profile1.romanticStyle === profile2.romanticStyle) {
      reasons.push('你们在恋爱风格上很相似，能够理解彼此的需求');
    } else {
      reasons.push(`你们的恋爱风格${profile1.romanticStyle}和${profile2.romanticStyle}可以形成有趣的互补`);
    }
  }
  
  if (profile1.loveLanguage && profile2.loveLanguage) {
    if (profile1.loveLanguage !== profile2.loveLanguage) {
      reasons.push('你们表达爱的方式不同，可以互相学习');
    }
  }

  return reasons.join('，') + '。';
}
