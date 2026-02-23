import { NextRequest, NextResponse } from 'next/server';
import { openclawClient } from '@/utils/openclaw';

/**
 * 游客体验模式 - 无需注册即可体验完整流程
 * 创建一个临时用户，数据会在一段时间后自动清理
 */
export async function POST(request: NextRequest) {
  try {
    const { locale = 'zh' } = await request.json();

    // 生成临时游客ID
    const guestId = `guest-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
    
    // 随机生成游客名称
    const guestNames = locale === 'zh' 
      ? ['神秘访客', '浪漫旅人', '寻爱者', '缘分探索者', '心动嘉宾', '甜蜜访客']
      : ['Mystery Guest', 'Romantic Traveler', 'Love Seeker', 'Destiny Explorer', 'Heart Guest', 'Sweet Visitor'];
    const guestName = guestNames[Math.floor(Math.random() * guestNames.length)];

    // 通过 AI 生成性格档案
    const personalityPrompt = locale === 'zh'
      ? `请为一个约会平台的游客用户生成一个有趣的性格档案。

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
}`
      : `Please generate an interesting personality profile for a dating platform guest user.

Requirements:
1. Generate a random MBTI type
2. Generate Big Five personality trait scores (0-100)
3. Generate love style (passionate/stable/adventurous/romantic/practical)
4. Generate love language (words/acts/gifts/time/touch)
5. Generate an interesting personality description (about 100 words)

Return in JSON format:
{
  "mbtiType": "...",
  "traits": { "openness": ..., "conscientiousness": ..., "extraversion": ..., "agreeableness": ..., "neuroticism": ... },
  "romanticStyle": "...",
  "loveLanguage": "...",
  "description": "..."
}`;

    let aiProfile;
    try {
      const aiResponse = await openclawClient.chat(personalityPrompt, 'dating:guest');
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
        description: locale === 'zh' 
          ? '一个充满好奇心的探索者，正在寻找属于自己的浪漫故事。'
          : 'A curious explorer searching for their own romantic story.'
      };
    }

    // 生成随机年龄和性别
    const genders = ['male', 'female', 'other'];
    const randomGender = genders[Math.floor(Math.random() * genders.length)];
    const randomAge = 20 + Math.floor(Math.random() * 15);

    // 创建临时用户数据（不存入数据库，仅返回给前端）
    const guestUser = {
      id: guestId,
      name: guestName,
      email: `${guestId}@guest.openclaw`,
      gender: randomGender,
      age: randomAge,
      location: locale === 'zh' ? '游客模式' : 'Guest Mode',
      bio: aiProfile.description,
      isGuest: true,
      profile: {
        mbtiType: aiProfile.mbtiType,
        openness: aiProfile.traits.openness,
        conscientiousness: aiProfile.traits.conscientiousness,
        extraversion: aiProfile.traits.extraversion,
        agreeableness: aiProfile.traits.agreeableness,
        neuroticism: aiProfile.traits.neuroticism,
        romanticStyle: aiProfile.romanticStyle,
        loveLanguage: aiProfile.loveLanguage,
        description: aiProfile.description
      }
    };

    // 生成模拟的匹配对象
    const mockMatches = generateMockMatches(guestUser, locale);

    return NextResponse.json({
      success: true,
      message: locale === 'zh' ? '欢迎体验！' : 'Welcome!',
      user: guestUser,
      mockMatches: mockMatches
    });

  } catch (error) {
    console.error('Guest experience error:', error);
    return NextResponse.json(
      { error: 'Failed to create guest experience' },
      { status: 500 }
    );
  }
}

// 生成模拟匹配对象
function generateMockMatches(guestUser: any, locale: string) {
  const mockNames = locale === 'zh'
    ? ['小雨', '星辰', '梦瑶', '清风', '明月', '阳光', '晓晓', '晨曦']
    : ['Emma', 'Liam', 'Sophia', 'Noah', 'Olivia', 'James', 'Ava', 'Lucas'];
  
  const mbtis = ['ENFP', 'INFJ', 'INTJ', 'ESFJ', 'INFP', 'ENTP'];
  const styles = ['passionate', 'romantic', 'adventurous', 'stable'];
  
  const matches = [];
  for (let i = 0; i < 3; i++) {
    const score = 75 + Math.floor(Math.random() * 20);
    matches.push({
      id: `mock-match-${i}`,
      partner: {
        id: `mock-user-${i}`,
        name: mockNames[Math.floor(Math.random() * mockNames.length)],
        age: 20 + Math.floor(Math.random() * 10),
        location: locale === 'zh' ? '同城' : 'Same City',
        mbtiType: mbtis[Math.floor(Math.random() * mbtis.length)],
        romanticStyle: styles[Math.floor(Math.random() * styles.length)],
      },
      compatibilityScore: score,
      aiReason: locale === 'zh'
        ? `你们的性格互补度高达${score}%，MBTI类型非常契合，建议深入了解。`
        : `Your personality compatibility is ${score}%, MBTI types are very compatible, suggest getting to know each other better.`,
      status: 'pending',
      isMock: true
    });
  }
  return matches;
}
