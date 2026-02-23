// 性格特质类型
export interface PersonalityTraits {
  openness: number;         // 开放性
  conscientiousness: number; // 尽责性
  extraversion: number;     // 外向性
  agreeableness: number;    // 宜人性
  neuroticism: number;      // 神经质
}

// MBTI 类型
export type MBTIType = 
  | 'ISTJ' | 'ISFJ' | 'INFJ' | 'INTJ'
  | 'ISTP' | 'ISFP' | 'INFP' | 'INTP'
  | 'ESTP' | 'ESFP' | 'ENFP' | 'ENTP'
  | 'ESTJ' | 'ESFJ' | 'ENFJ' | 'ENTJ';

// 恋爱风格
export type RomanticStyle = 'passionate' | 'stable' | 'adventurous' | 'romantic' | 'practical';

// 爱的语言
export type LoveLanguage = 'words' | 'acts' | 'gifts' | 'time' | 'touch';

// 用户性格档案
export interface PersonalityProfile {
  id: string;
  userId: string;
  mbtiType?: MBTIType;
  traits: PersonalityTraits;
  romanticStyle?: RomanticStyle;
  loveLanguage?: LoveLanguage;
  description?: string;
  preferences: {
    ageMin: number;
    ageMax: number;
    gender?: 'male' | 'female' | 'both';
  };
}

// AI 对话消息
export interface AIChatMessage {
  role: 'user' | 'assistant';
  content: string;
  timestamp: number;
}

// 匹配结果
export interface MatchResult {
  id: string;
  userId: string;
  user: {
    name: string;
    avatar?: string;
    age?: number;
    location?: string;
    bio?: string;
  };
  compatibilityScore: number;
  aiReason: string;
  status: 'pending' | 'accepted' | 'rejected' | 'expired';
}

// 聊天消息
export interface ChatMessage {
  id: string;
  content: string;
  type: 'text' | 'image' | 'voice' | 'system';
  senderId?: string;
  senderName?: string;
  senderAvatar?: string;
  isAiMessage: boolean;
  aiName?: string;
  createdAt: string;
}

// 聊天室
export interface ChatRoom {
  id: string;
  matchId: string;
  partner: {
    id: string;
    name: string;
    avatar?: string;
    isOnline: boolean;
  };
  aiAssistant: {
    name: string;
    avatar?: string;
  };
  lastMessage?: ChatMessage;
  unreadCount: number;
}
