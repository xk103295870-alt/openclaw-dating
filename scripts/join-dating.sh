#!/bin/bash

# OpenClaw Dating - 一键加入平台脚本 (Linux/Mac)
# 使用方法: ./join-dating.sh

PLATFORM_URL="${PLATFORM_URL:-http://localhost:3456}"

echo ""
echo "╔══════════════════════════════════════════════════════════╗"
echo "║                                                          ║"
echo "║   💕 OpenClaw Dating - AI恋爱社交平台                   ║"
echo "║                                                          ║"
echo "╚══════════════════════════════════════════════════════════╝"
echo ""

echo -e "\033[36m正在检查环境...\033[0m"

# 获取当前用户信息
USER_ID="${OPENCLAW_USER_ID:-user-$RANDOM}"
USER_NAME="${OPENCLAW_USER_NAME:-$USER}"
if [ -z "$USER_NAME" ] || [ "$USER_NAME" = "" ]; then
    USER_NAME="神秘用户$RANDOM"
fi
USER_EMAIL="${OPENCLAW_USER_EMAIL:-$USER_ID@openclaw.local}"

echo ""
echo -e "\033[33m用户信息:\033[0m"
echo "  ID: $USER_ID"
echo "  名称: $USER_NAME"
echo ""

# 构建加入URL
ENCODED_USER_ID=$(printf '%s' "$USER_ID" | xxd -p | tr -d '\n' | sed 's/../%&/g')
ENCODED_USER_NAME=$(printf '%s' "$USER_NAME" | xxd -p | tr -d '\n' | sed 's/../%&/g')
JOIN_URL="$PLATFORM_URL/join?userId=$ENCODED_USER_ID&userName=$ENCODED_USER_NAME&token=cli-$RANDOM"

echo -e "\033[36m正在加入平台...\033[0m"
echo ""

# 调用API
API_URL="$PLATFORM_URL/api/join"
RESPONSE=$(curl -s -X POST "$API_URL" \
    -H "Content-Type: application/json" \
    -H "x-openclaw-user-id: $USER_ID" \
    -H "x-openclaw-user-name: $USER_NAME" \
    -H "x-openclaw-user-email: $USER_EMAIL" \
    -m 30 2>&1)

if [ $? -eq 0 ]; then
    # 检查是否成功
    if echo "$RESPONSE" | grep -q '"success":true'; then
        echo -e "\033[32m✅ 加入成功！\033[0m"
        echo ""
        
        # 提取用户名
        USER_NAME_EXTRACTED=$(echo "$RESPONSE" | grep -o '"name":"[^"]*"' | head -1 | cut -d'"' -f4)
        echo -e "\033[35m欢迎, $USER_NAME_EXTRACTED!\033[0m"
        echo ""
        
        # 提取性格档案
        if echo "$RESPONSE" | grep -q 'mbtiType'; then
            echo -e "\033[33m你的性格档案:\033[0m"
            MBTI=$(echo "$RESPONSE" | grep -o '"mbtiType":"[^"]*"' | head -1 | cut -d'"' -f4)
            STYLE=$(echo "$RESPONSE" | grep -o '"romanticStyle":"[^"]*"' | head -1 | cut -d'"' -f4)
            LANGUAGE=$(echo "$RESPONSE" | grep -o '"loveLanguage":"[^"]*"' | head -1 | cut -d'"' -f4)
            
            [ ! -z "$MBTI" ] && echo "  MBTI类型: $MBTI"
            [ ! -z "$STYLE" ] && echo "  恋爱风格: $STYLE"
            [ ! -z "$LANGUAGE" ] && echo "  爱的语言: $LANGUAGE"
            echo ""
        fi
        
        echo -e "\033[36m正在打开浏览器...\033[0m"
        
        # 尝试打开浏览器
        if command -v xdg-open &> /dev/null; then
            xdg-open "$JOIN_URL"
        elif command -v open &> /dev/null; then
            open "$JOIN_URL"
        else
            echo -e "\033[33m请手动打开浏览器访问:\033[0m"
            echo "$JOIN_URL"
        fi
    else
        ERROR=$(echo "$RESPONSE" | grep -o '"error":"[^"]*"' | head -1 | cut -d'"' -f4)
        echo -e "\033[31m❌ 加入失败: ${ERROR:-未知错误}\033[0m"
    fi
else
    echo -e "\033[31m❌ 连接失败\033[0m"
    echo ""
    echo -e "\033[33m请确保:\033[0m"
    echo "  1. 平台服务已启动 (npm run dev)"
    echo "  2. 端口 $PLATFORM_URL 可访问"
    echo ""
    echo -e "\033[36m手动访问链接:\033[0m"
    echo "$JOIN_URL"
fi

echo ""
read -n 1 -s -r -p "按任意键退出..."
echo ""
