import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';

// 更新匹配状态（接受/拒绝）
export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const body = await request.json();
    const { userId, status } = body;

    if (!userId || !status || !['accepted', 'rejected'].includes(status)) {
      return NextResponse.json(
        { error: '参数错误' },
        { status: 400 }
      );
    }

    // 获取匹配记录
    const match = await prisma.match.findUnique({
      where: { id },
      include: {
        user1: true,
        user2: true
      }
    });

    if (!match) {
      return NextResponse.json(
        { error: '匹配记录不存在' },
        { status: 404 }
      );
    }

    // 验证用户是否有权限操作
    if (match.user1Id !== userId && match.user2Id !== userId) {
      return NextResponse.json(
        { error: '无权操作' },
        { status: 403 }
      );
    }

    // 更新匹配状态
    const updatedMatch = await prisma.match.update({
      where: { id },
      data: { status }
    });

    // 如果双方都接受了，创建聊天室
    if (status === 'accepted') {
      // 检查对方是否也接受了
      const otherUserId = match.user1Id === userId ? match.user2Id : match.user1Id;
      
      // 创建聊天室
      const chatRoom = await prisma.chatRoom.create({
        data: {
          matchId: match.id,
          aiAssistantName: '恋爱小助手',
          aiPersonality: '温柔体贴，善于引导话题，帮助情侣增进感情',
          members: {
            create: [
              { userId: match.user1Id },
              { userId: match.user2Id }
            ]
          }
        }
      });

      // 创建系统消息
      await prisma.message.create({
        data: {
          chatRoomId: chatRoom.id,
          type: 'system',
          content: `🎉 恭喜！${match.user1.name} 和 ${match.user2.name} 匹配成功！开始你们的甜蜜对话吧~`,
          isAiMessage: false
        }
      });

      return NextResponse.json({
        success: true,
        match: updatedMatch,
        chatRoom: {
          id: chatRoom.id,
          message: '匹配成功！聊天室已创建'
        }
      });
    }

    return NextResponse.json({
      success: true,
      match: updatedMatch
    });

  } catch (error) {
    console.error('Update match error:', error);
    return NextResponse.json(
      { error: '更新匹配状态失败' },
      { status: 500 }
    );
  }
}
