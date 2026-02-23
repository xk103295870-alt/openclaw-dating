import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';

// 获取用户的聊天室列表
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

    // 获取用户的聊天室
    const memberships = await prisma.chatRoomMember.findMany({
      where: {
        userId
      },
      include: {
        chatRoom: {
          include: {
            match: {
              include: {
                user1: {
                  select: {
                    id: true,
                    name: true,
                    avatar: true
                  }
                },
                user2: {
                  select: {
                    id: true,
                    name: true,
                    avatar: true
                  }
                }
              }
            },
            members: {
              include: {
                user: {
                  select: {
                    id: true,
                    name: true,
                    avatar: true
                  }
                }
              }
            },
            messages: {
              orderBy: {
                createdAt: 'desc'
              },
              take: 1,
              include: {
                sender: {
                  select: {
                    name: true
                  }
                }
              }
            }
          }
        }
      }
    });

    // 格式化返回数据
    const rooms = memberships.map(membership => {
      const room = membership.chatRoom;
      const match = room.match;
      const partner = match.user1Id === userId ? match.user2 : match.user1;
      const lastMessage = room.messages[0];

      return {
        id: room.id,
        partner: {
          id: partner.id,
          name: partner.name,
          avatar: partner.avatar,
          isOnline: false // 可以后续添加在线状态
        },
        aiAssistant: {
          name: room.aiAssistantName,
          avatar: room.aiAssistantAvatar
        },
        lastMessage: lastMessage ? {
          id: lastMessage.id,
          content: lastMessage.content,
          type: lastMessage.type,
          senderName: lastMessage.isAiMessage 
            ? lastMessage.aiName 
            : lastMessage.sender?.name,
          isAiMessage: lastMessage.isAiMessage,
          createdAt: lastMessage.createdAt.toISOString()
        } : null,
        unreadCount: 0 // 可以后续计算
      };
    });

    return NextResponse.json({ rooms });

  } catch (error) {
    console.error('Get chat rooms error:', error);
    return NextResponse.json(
      { error: '获取聊天室列表失败' },
      { status: 500 }
    );
  }
}
