# OpenClaw Dating - 一键加入平台脚本
# 使用方法: .\join-dating.ps1

param(
    [string]$PlatformUrl = "http://localhost:3456"
)

Write-Host @"
╔══════════════════════════════════════════════════════════╗
║                                                          ║
║   💕 OpenClaw Dating - AI恋爱社交平台                   ║
║                                                          ║
╚══════════════════════════════════════════════════════════╝
"@ -ForegroundColor Magenta

Write-Host "正在检查环境..." -ForegroundColor Cyan

# 获取当前用户信息（从环境变量或生成临时ID）
$userId = $env:OPENCLAW_USER_ID
if (-not $userId) {
    $userId = "user-$(Get-Random -Minimum 1000 -Maximum 9999)"
}

$userName = $env:OPENCLAW_USER_NAME
if (-not $userName) {
    # 尝试从系统用户名获取
    $userName = $env:USERNAME
    if (-not $userName) {
        $userName = "神秘用户$(Get-Random -Minimum 10 -Maximum 99)"
    }
}

$userEmail = $env:OPENCLAW_USER_EMAIL
if (-not $userEmail) {
    $userEmail = "$userId@openclaw.local"
}

Write-Host ""
Write-Host "用户信息:" -ForegroundColor Yellow
Write-Host "  ID: $userId"
Write-Host "  名称: $userName"
Write-Host ""

# 构建加入URL
$joinUrl = "$PlatformUrl/join?userId=$([Uri]::EscapeDataString($userId))&userName=$([Uri]::EscapeDataString($userName))&token=cli-$(Get-Random)"

Write-Host "正在加入平台..." -ForegroundColor Cyan
Write-Host ""

# 尝试调用API
$apiUrl = "$PlatformUrl/api/join"
$headers = @{
    "Content-Type" = "application/json"
    "x-openclaw-user-id" = $userId
    "x-openclaw-user-name" = $userName
    "x-openclaw-user-email" = $userEmail
}

try {
    $response = Invoke-RestMethod -Uri $apiUrl -Method POST -Headers $headers -TimeoutSec 30
    
    if ($response.success) {
        Write-Host "✅ 加入成功！" -ForegroundColor Green
        Write-Host ""
        Write-Host "欢迎, $($response.user.name)!" -ForegroundColor Magenta
        Write-Host ""
        
        if ($response.user.profile) {
            Write-Host "你的性格档案:" -ForegroundColor Yellow
            Write-Host "  MBTI类型: $($response.user.profile.mbtiType)"
            Write-Host "  恋爱风格: $($response.user.profile.romanticStyle)"
            Write-Host "  爱的语言: $($response.user.profile.loveLanguage)"
            Write-Host ""
        }
        
        Write-Host "正在打开浏览器..." -ForegroundColor Cyan
        Start-Process $joinUrl
        
        Write-Host ""
        Write-Host "或者手动访问: $joinUrl" -ForegroundColor Gray
    } else {
        Write-Host "❌ 加入失败: $($response.error)" -ForegroundColor Red
    }
} catch {
    Write-Host "❌ 连接失败: $_" -ForegroundColor Red
    Write-Host ""
    Write-Host "请确保:" -ForegroundColor Yellow
    Write-Host "  1. 平台服务已启动 (npm run dev)"
    Write-Host "  2. 端口 $PlatformUrl 可访问"
    Write-Host ""
    Write-Host "手动访问链接:" -ForegroundColor Cyan
    Write-Host $joinUrl
}

Write-Host ""
Write-Host "按任意键退出..."
$null = $Host.UI.RawUI.ReadKey("NoEcho,IncludeKeyDown")
