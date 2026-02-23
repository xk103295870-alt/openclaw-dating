// OpenClaw Gateway 客户端
// 用于与 AI 进行对话

const OPENCLAW_GATEWAY_URL = process.env.OPENCLAW_GATEWAY_URL || 'ws://localhost:18789';
const OPENCLAW_GATEWAY_TOKEN = process.env.OPENCLAW_GATEWAY_TOKEN || '';

interface OpenClawMessage {
  type: 'req' | 'event' | 'res';
  id?: string;
  method?: string;
  params?: Record<string, unknown>;
  event?: string;
  payload?: unknown;
  ok?: boolean;
  error?: { message: string };
}

class OpenClawClient {
  private ws: WebSocket | null = null;
  private connected = false;
  private requestId = 0;
  private pendingRequests = new Map<string, { resolve: (value: unknown) => void; reject: (reason: Error) => void }>();

  async connect(): Promise<void> {
    if (this.ws?.readyState === WebSocket.OPEN) {
      return;
    }

    return new Promise((resolve, reject) => {
      console.log(`[OpenClaw] Connecting to ${OPENCLAW_GATEWAY_URL}...`);
      
      // 注意：在服务端需要使用 ws 库
      const WebSocketImpl = typeof window === 'undefined' 
        ? require('ws') 
        : WebSocket;
      
      this.ws = new WebSocketImpl(OPENCLAW_GATEWAY_URL);

      const timeout = setTimeout(() => {
        reject(new Error('OpenClaw connection timeout'));
      }, 10000);

      this.ws.on('open', () => {
        console.log('[OpenClaw] WebSocket opened, waiting for handshake...');
      });

      this.ws.on('message', (data: Buffer) => {
        try {
          const msg: OpenClawMessage = JSON.parse(data.toString());
          this.handleMessage(msg, timeout, resolve, reject);
        } catch (e) {
          console.error('[OpenClaw] Message parse error:', e);
        }
      });

      this.ws.on('error', (err: Error) => {
        console.error('[OpenClaw] WebSocket error:', err.message);
        this.connected = false;
      });

      this.ws.on('close', () => {
        console.log('[OpenClaw] WebSocket closed');
        this.connected = false;
        this.ws = null;
      });
    });
  }

  private handleMessage(
    msg: OpenClawMessage, 
    timeout: NodeJS.Timeout, 
    resolve: () => void, 
    reject: (err: Error) => void
  ): void {
    // 处理连接挑战
    if (msg.type === 'event' && msg.event === 'connect.challenge') {
      console.log('[OpenClaw] Received connect challenge, sending auth...');
      if (!OPENCLAW_GATEWAY_TOKEN) {
        clearTimeout(timeout);
        reject(new Error('OPENCLAW_GATEWAY_TOKEN not configured'));
        this.ws?.close();
        return;
      }
      
      this.ws?.send(JSON.stringify({
        type: 'req',
        id: 'connect-1',
        method: 'connect',
        params: {
          minProtocol: 3,
          maxProtocol: 3,
          client: {
            id: 'openclaw-dating',
            version: '1.0.0',
            platform: 'nextjs',
            mode: 'backend'
          },
          role: 'operator',
          scopes: ['operator.read', 'operator.write'],
          auth: { token: OPENCLAW_GATEWAY_TOKEN }
        }
      }));
    }

    // 处理响应
    if (msg.type === 'res') {
      if (msg.id === 'connect-1') {
        if (msg.ok) {
          clearTimeout(timeout);
          this.connected = true;
          console.log('[OpenClaw] Connected and authenticated ✓');
          resolve();
        } else {
          clearTimeout(timeout);
          reject(new Error(msg.error?.message || 'Authentication failed'));
        }
      } else {
        // 处理其他请求的响应
        const pending = this.pendingRequests.get(msg.id || '');
        if (pending) {
          this.pendingRequests.delete(msg.id || '');
          if (msg.ok) {
            pending.resolve(msg.payload);
          } else {
            pending.reject(new Error(msg.error?.message || 'Request failed'));
          }
        }
      }
    }
  }

  async chat(message: string, sessionKey: string = 'dating:main'): Promise<string> {
    await this.connect();

    return new Promise((resolve, reject) => {
      const id = `chat-${++this.requestId}`;
      let fullText = '';

      const timeout = setTimeout(() => {
        this.ws?.removeEventListener('message', handler as EventListener);
        if (fullText) {
          resolve(fullText);
        } else {
          reject(new Error('Chat timeout'));
        }
      }, 60000);

      const handler = (data: Buffer) => {
        try {
          const msg: OpenClawMessage = JSON.parse(data.toString());

          // 处理 chat 流式事件
          if (msg.type === 'event' && msg.event === 'chat') {
            const payload = msg.payload as { text?: string; done?: boolean; state?: string };
            
            if (payload.text) {
              fullText += payload.text;
            }

            if (payload.state === 'final' || payload.done) {
              clearTimeout(timeout);
              this.ws?.removeEventListener('message', handler as EventListener);
              resolve(fullText);
            }
          }
        } catch (e) {
          // 忽略解析错误
        }
      };

      this.ws?.on('message', handler);

      // 发送消息
      this.ws?.send(JSON.stringify({
        type: 'req',
        id,
        method: 'chat.send',
        params: {
          sessionKey,
          idempotencyKey: `dating-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
          message
        }
      }));
    });
  }

  async generatePersonalityProfile(answers: string[]): Promise<{
    mbtiType: string;
    traits: {
      openness: number;
      conscientiousness: number;
      extraversion: number;
      agreeableness: number;
      neuroticism: number;
    };
    romanticStyle: string;
    loveLanguage: string;
    description: string;
  }> {
    const prompt = `基于以下用户在恋爱性格测试中的回答，生成详细的性格档案：

${answers.map((a, i) => `问题${i + 1}: ${a}`).join('\n')}

请分析并返回以下信息（JSON格式）：
{
  "mbtiType": "MBTI类型，如ENFP",
  "traits": {
    "openness": 0-100,
    "conscientiousness": 0-100,
    "extraversion": 0-100,
    "agreeableness": 0-100,
    "neuroticism": 0-100
  },
  "romanticStyle": "恋爱风格：passionate(激情型)/stable(稳定型)/adventurous(冒险型)/romantic(浪漫型)/practical(务实型)",
  "loveLanguage": "爱的语言：words(肯定言辞)/acts(服务行动)/gifts(接受礼物)/time(优质时间)/touch(身体接触)",
  "description": "详细的性格描述，200字左右"
}`;

    const response = await this.chat(prompt, 'dating:personality');
    
    try {
      // 尝试从响应中提取 JSON
      const jsonMatch = response.match(/\{[\s\S]*\}/);
      if (jsonMatch) {
        return JSON.parse(jsonMatch[0]);
      }
      throw new Error('Invalid response format');
    } catch (e) {
      console.error('[OpenClaw] Failed to parse personality profile:', e);
      // 返回默认值
      return {
        mbtiType: 'ENFP',
        traits: {
          openness: 70,
          conscientiousness: 60,
          extraversion: 75,
          agreeableness: 65,
          neuroticism: 50
        },
        romanticStyle: 'romantic',
        loveLanguage: 'words',
        description: '你是一个充满热情和想象力的人，在感情中追求深度连接和真诚交流。'
      };
    }
  }

  async generateMatchReason(user1Profile: unknown, user2Profile: unknown): Promise<string> {
    const prompt = `作为恋爱匹配专家，请分析以下两位用户的性格匹配度，并给出推荐理由：

用户1性格档案：
${JSON.stringify(user1Profile, null, 2)}

用户2性格档案：
${JSON.stringify(user2Profile, null, 2)}

请用温暖、专业的语气，给出50-100字的匹配理由，说明为什么这两个人可能很合适。`;

    const response = await this.chat(prompt, 'dating:match');
    return response.trim();
  }

  async generateChatAssistantResponse(
    chatHistory: { role: string; content: string }[],
    context: { user1Name: string; user2Name: string }
  ): Promise<string> {
    const prompt = `你是一位温柔的恋爱小助手，正在帮助 ${context.user1Name} 和 ${context.user2Name} 更好地了解彼此。

聊天历史：
${chatHistory.slice(-10).map(m => `${m.role}: ${m.content}`).join('\n')}

请根据聊天内容，给出温暖、有趣的建议或话题引导，帮助两人增进感情。回复要简短（30-50字），亲切自然。`;

    const response = await this.chat(prompt, 'dating:assistant');
    return response.trim();
  }
}

// 导出单例实例
export const openclawClient = new OpenClawClient();
