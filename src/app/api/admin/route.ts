import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';

// 简单的管理员密码验证（生产环境应使用更安全的方案）
const ADMIN_PASSWORD = process.env.ADMIN_PASSWORD || 'admin123';

// 验证管理员身份
function verifyAdmin(request: NextRequest): boolean {
  const authHeader = request.headers.get('authorization');
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return false;
  }
  const token = authHeader.substring(7);
  return token === ADMIN_PASSWORD;
}

// 获取统计数据
export async function GET(request: NextRequest) {
  if (!verifyAdmin(request)) {
    return NextResponse.json(
      { error: 'Unauthorized' },
      { status: 401 }
    );
  }

  try {
    // 统计用户数量
    const totalUsers = await prisma.user.count();
    
    // 统计匹配数量
    const totalMatches = await prisma.match.count();
    const pendingMatches = await prisma.match.count({
      where: { status: 'pending' }
    });
    const acceptedMatches = await prisma.match.count({
      where: { status: 'accepted' }
    });
    
    // 统计聊天室数量
    const totalChatRooms = await prisma.chatRoom.count();
    
    // 统计消息数量
    const totalMessages = await prisma.message.count();

    // 获取最近的参与者
    const recentUsers = await prisma.user.findMany({
      take: 10,
      orderBy: { createdAt: 'desc' },
      include: {
        personalityProfile: true
      }
    });

    // 获取最近的匹配
    const recentMatches = await prisma.match.findMany({
      take: 10,
      orderBy: { createdAt: 'desc' },
      include: {
        user1: { select: { id: true, name: true, email: true } },
        user2: { select: { id: true, name: true, email: true } }
      }
    });

    return NextResponse.json({
      stats: {
        totalUsers,
        totalMatches,
        pendingMatches,
        acceptedMatches,
        totalChatRooms,
        totalMessages
      },
      recentUsers: recentUsers.map(user => ({
        id: user.id,
        name: user.name,
        email: user.email,
        gender: user.gender,
        age: user.age,
        mbtiType: user.personalityProfile?.mbtiType,
        romanticStyle: user.personalityProfile?.romanticStyle,
        createdAt: user.createdAt.toISOString()
      })),
      recentMatches: recentMatches.map(match => ({
        id: match.id,
        user1: match.user1,
        user2: match.user2,
        compatibilityScore: match.compatibilityScore,
        status: match.status,
        aiReason: match.aiReason,
        createdAt: match.createdAt.toISOString()
      }))
    });

  } catch (error) {
    console.error('Admin stats error:', error);
    return NextResponse.json(
      { error: 'Failed to fetch stats' },
      { status: 500 }
    );
  }
}

// 获取所有用户（分页）
export async function POST(request: NextRequest) {
  if (!verifyAdmin(request)) {
    return NextResponse.json(
      { error: 'Unauthorized' },
      { status: 401 }
    );
  }

  try {
    const body = await request.json();
    const { action, page = 1, limit = 50 } = body;

    if (action === 'getUsers') {
      const users = await prisma.user.findMany({
        skip: (page - 1) * limit,
        take: limit,
        orderBy: { createdAt: 'desc' },
        include: {
          personalityProfile: true,
          _count: {
            select: {
              matchesAsUser1: true,
              matchesAsUser2: true,
              messages: true
            }
          }
        }
      });

      const total = await prisma.user.count();

      return NextResponse.json({
        users: users.map(user => ({
          id: user.id,
          name: user.name,
          email: user.email,
          gender: user.gender,
          age: user.age,
          location: user.location,
          mbtiType: user.personalityProfile?.mbtiType,
          romanticStyle: user.personalityProfile?.romanticStyle,
          loveLanguage: user.personalityProfile?.loveLanguage,
          description: user.personalityProfile?.description,
          matchCount: user._count.matchesAsUser1 + user._count.matchesAsUser2,
          messageCount: user._count.messages,
          createdAt: user.createdAt.toISOString()
        })),
        pagination: {
          page,
          limit,
          total,
          totalPages: Math.ceil(total / limit)
        }
      });
    }

    if (action === 'getMatches') {
      const matches = await prisma.match.findMany({
        skip: (page - 1) * limit,
        take: limit,
        orderBy: { createdAt: 'desc' },
        include: {
          user1: { select: { id: true, name: true, email: true } },
          user2: { select: { id: true, name: true, email: true } },
          chatRoom: { select: { id: true } }
        }
      });

      const total = await prisma.match.count();

      return NextResponse.json({
        matches: matches.map(match => ({
          id: match.id,
          user1: match.user1,
          user2: match.user2,
          compatibilityScore: match.compatibilityScore,
          status: match.status,
          aiReason: match.aiReason,
          hasChatRoom: !!match.chatRoom,
          createdAt: match.createdAt.toISOString()
        })),
        pagination: {
          page,
          limit,
          total,
          totalPages: Math.ceil(total / limit)
        }
      });
    }

    return NextResponse.json(
      { error: 'Unknown action' },
      { status: 400 }
    );

  } catch (error) {
    console.error('Admin action error:', error);
    return NextResponse.json(
      { error: 'Failed to process request' },
      { status: 500 }
    );
  }
}
