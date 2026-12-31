$ErrorActionPreference = 'Stop'
$OutputEncoding = [System.Text.UTF8Encoding]::new($false)
[Console]::OutputEncoding = [System.Text.UTF8Encoding]::new($false)
$script = (Resolve-Path (Join-Path $PSScriptRoot '..\popup.ps1')).Path
$output = & {
    Start-Sleep -Milliseconds 300
    '{"op":"show","id":"smoke-1","sessionId":null,"kind":"waiting","kicker":"运行提醒 · 标准模式","title":"测试提醒","subtitle":"测试会话","detail":"等待你确认时的弹窗样式","action":"去 DSH 处理","durationMs":6000,"moreCount":0,"app":"DeepSeek Harness","unlessApp":""}'
    Start-Sleep -Milliseconds 1200
    '{"op":"close","id":"smoke-1"}'
    Start-Sleep -Milliseconds 300
    '{"op":"exit"}'
} | powershell.exe -NoLogo -NoProfile -NonInteractive -STA -WindowStyle Hidden -ExecutionPolicy Bypass -File $script

$output | ForEach-Object { Write-Output $_ }
$events = @()
foreach ($line in $output) {
    try { $events += ($line | ConvertFrom-Json).event } catch { }
}
if (-not ($events -contains 'ready' -and $events -contains 'shown' -and $events -contains 'dismiss')) {
    Write-Error 'popup helper smoke failed'
    exit 1
}
Write-Output 'helper smoke ok'
