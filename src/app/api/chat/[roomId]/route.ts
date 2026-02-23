import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { openclawClient } from '@/utils/openclaw';

// 获取聊天室消息
export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ roomId: string }> }
) {
  try {
    const { roomId } = await params;
    const { searchParams } = new URL(request.url);
    const userId = searchParams.get('userId');
    const cursor = searchParams.get('cursor');
    const limit = parseInt(searchParams.get('limit') || '50');

    if (!userId) {
      return NextResponse.json(
        { error: '需要提供用户ID' },
        { status: 400 }
      );
    }

    // 验证用户是否在聊天室中
    const membership = await prisma.chatRoomMember.findUnique({
      where: {
        chatRoomId_userId: {
          chatRoomId: roomId,
          userId
        }
      }
    });

    if (!membership) {
      return NextResponse.json(
        { error: '无权访问该聊天室' },
        { status: 403 }
      );
    }

    // 获取消息
    const messages = await prisma.message.findMany({
      where: {
        chatRoomId: roomId
      },
      include: {
        sender: {
          select: {
            id: true,
            name: true,
            avatar: true
          }
        }
      },
      orderBy: {
        createdAt: 'desc'
      },
      take: limit,
      ...(cursor ? { skip: 1, cursor: { id: cursor } } : {})
    });

    // 更新最后阅读时间
    await prisma.chatRoomMember.update({
      where: {
        chatRoomId_userId: {
          chatRoomId: roomId,
          userId
        }
      },
      data: {
        lastReadAt: new Date()
      }
    });

    // 格式化消息
    const formattedMessages = messages.reverse().map(msg => ({
      id: msg.id,
      content: msg.content,
      type: msg.type,
      senderId: msg.senderId,
      senderName: msg.sender?.name || (msg.isAiMessage ? msg.aiName : '未知用户'),
      senderAvatar: msg.sender?.avatar,
      isAiMessage: msg.isAiMessage,
      aiName: msg.aiName,
      createdAt: msg.createdAt.toISOString()
    }));

    return NextResponse.json({
      messages: formattedMessages,
      nextCursor: messages.length === limit ? messages[messages.length - 1]?.id : null
    });

  } catch (error) {
    console.error('Get messages error:', error);
    return NextResponse.json(
      { error: '获取消息失败' },
      { status: 500 }
    );
  }
}

// 发送消息
export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ roomId: string }> }
) {
  try {
    const { roomId } = await params;
    const body = await request.json();
    const { userId, content, type = 'text' } = body;

    if (!userId || !content) {
      return NextResponse.json(
        { error: '参数错误' },
        { status: 400 }
      );
    }

    // 验证用户是否在聊天室中
    const membership = await prisma.chatRoomMember.findUnique({
      where: {
        chatRoomId_userId: {
          chatRoomId: roomId,
          userId
        }
      },
      include: {
        chatRoom: {
          include: {
            match: {
              include: {
                user1: true,
                user2: true
              }
            }
          }
        }
      }
    });

    if (!membership) {
      return NextResponse.json(
        { error: '无权访问该聊天室' },
        { status: 403 }
      );
    }

    // 创建消息
    const message = await prisma.message.create({
      data: {
        chatRoomId: roomId,
        senderId: userId,
        type,
        content,
        isAiMessage: false
      },
      include: {
        sender: {
          select: {
            id: true,
            name: true,
            avatar: true
          }
        }
      }
    });

    // 获取聊天历史用于 AI 回复
    const recentMessages = await prisma.message.findMany({
      where: {
        chatRoomId: roomId
      },
      include: {
        sender: {
          select: {
            name: true
          }
        }
      },
      orderBy: {
        createdAt: 'desc'
      },
      take: 10
    });

    const chatHistory = recentMessages.reverse().map(msg => ({
      role: msg.isAiMessage ? 'assistant' : 'user',
      content: msg.isAiMessage 
        ? msg.content 
        : `${msg.sender?.name}: ${msg.content}`
    }));

    // 获取对方用户信息
    const match = membership.chatRoom.match;
    const partner = match.user1Id === userId ? match.user2 : match.user1;
    const currentUser = match.user1Id === userId ? match.user1 : match.user2;

    // 异步生成 AI 回复（不阻塞用户消息发送）
    setTimeout(async () => {
      try {
        const aiResponse = await openclawClient.generateChatAssistantResponse(
          chatHistory,
          { user1Name: currentUser.name, user2Name: partner.name }
        );

        // 保存 AI 消息
        await prisma.message.create({
          data: {
            chatRoomId: roomId,
            type: 'text',
            content: aiResponse,
            isAiMessage: true,
            aiName: membership.chatRoom.aiAssistantName
          }
        });

        // 这里可以添加 WebSocket 推送逻辑
      } catch (error) {
        console.error('AI response generation failed:', error);
      }
    }, 1000);

    return NextResponse.json({
      success: true,
      message: {
        id: message.id,
        content: message.content,
        type: message.type,
        senderId: message.senderId,
        senderName: message.sender?.name,
        senderAvatar: message.sender?.avatar,
        isAiMessage: false,
        createdAt: message.createdAt.toISOString()
      }
    });

  } catch (error) {
    console.error('Send message error:', error);
    return NextResponse.json(
      { error: '发送消息失败' },
      { status: 500 }
    );
  }
}
