# Bottom-right desktop notice helper for dsh-run-notifier.
# ASCII only: Windows PowerShell 5.1 reads BOM-less scripts in the system code page.
# All visible text arrives as UTF-8 JSON lines on stdin.
#
# stdin:  {"op":"show","id","sessionId","kind","kicker","title","subtitle","detail","action","durationMs","moreCount","app","unlessApp"}
#         {"op":"close","id"}  {"op":"exit"}
# stdout: {"event":"ready"} {"event":"shown","id"} {"event":"click","id","sessionId"}
#         {"event":"dismiss","id","reason"} {"event":"skipped","id","reason"} {"event":"error","id","message"}

$ErrorActionPreference = 'Stop'
Add-Type -AssemblyName PresentationFramework, PresentationCore, WindowsBase

$native = @'
using System;
using System.Collections.Concurrent;
using System.Diagnostics;
using System.IO;
using System.Runtime.InteropServices;
using System.Text;
using System.Threading;

public static class DrnStdinPump {
    public static readonly ConcurrentQueue<string> Lines = new ConcurrentQueue<string>();
    private static Thread thread;
    public static void Start() {
        if (thread != null) return;
        thread = new Thread(Run);
        thread.IsBackground = true;
        thread.Start();
    }
    private static void Run() {
        try {
            using (var reader = new StreamReader(Console.OpenStandardInput(), new UTF8Encoding(false))) {
                string line;
                while ((line = reader.ReadLine()) != null) Lines.Enqueue(line);
            }
        } catch { }
        Lines.Enqueue("{\"op\":\"eof\"}");
    }
    public static string Next() {
        string line;
        return Lines.TryDequeue(out line) ? line : null;
    }
}

public static class DrnWin32 {
    [DllImport("user32.dll")] private static extern IntPtr GetForegroundWindow();
    [DllImport("user32.dll")] private static extern uint GetWindowThreadProcessId(IntPtr hWnd, out uint pid);
    [DllImport("user32.dll")] private static extern bool ShowWindowAsync(IntPtr hWnd, int cmd);
    [DllImport("user32.dll")] private static extern bool SetForegroundWindow(IntPtr hWnd);

    public static string ForegroundProcessName() {
        try {
            IntPtr handle = GetForegroundWindow();
            uint pid;
            GetWindowThreadProcessId(handle, out pid);
            using (var process = Process.GetProcessById((int)pid)) return process.ProcessName;
        } catch { return ""; }
    }

    public static bool BringProcessToFront(string name) {
        try {
            foreach (var process in Process.GetProcessesByName(name)) {
                try {
                    if (process.MainWindowHandle != IntPtr.Zero) {
                        ShowWindowAsync(process.MainWindowHandle, 9);
                        SetForegroundWindow(process.MainWindowHandle);
                        return true;
                    }
                } catch { }
            }
        } catch { }
        return false;
    }
}
'@
Add-Type -TypeDefinition $native

[DrnStdinPump]::Start()
$utf8 = New-Object System.Text.UTF8Encoding $false
$writer = New-Object System.IO.StreamWriter ([Console]::OpenStandardOutput()), $utf8
$writer.AutoFlush = $true

function Send($message) {
    try { $writer.WriteLine(($message | ConvertTo-Json -Compress -Depth 8)) } catch { }
}

$dark = $true
try {
    $dark = (Get-ItemProperty 'HKCU:\Software\Microsoft\Windows\CurrentVersion\Themes\Personalize').AppsUseLightTheme -eq 0
} catch { }

if ($dark) {
    $C = @{ bg='#FF1E1F24'; border='#33FFFFFF'; text='#FFF2F3F5'; muted='#FF9DA1AB'; accent='#FF6B83FF'; good='#FF4CC38A'; warn='#FFF2B84B'; danger='#FFFF6B6B'; soft='#14FFFFFF' }
} else {
    $C = @{ bg='#FFFFFFFF'; border='#1F000000'; text='#FF1B1D22'; muted='#FF6B7080'; accent='#FF3D5AFE'; good='#FF1F9D63'; warn='#FFB7791F'; danger='#FFD93B3B'; soft='#0A000000' }
}

$converter = New-Object System.Windows.Media.BrushConverter
$brushes = @{}
function Brush([string]$name) {
    if (-not $brushes.ContainsKey($name)) {
        $brush = $converter.ConvertFromString($C[$name])
        $brush.Freeze()
        $brushes[$name] = $brush
    }
    return $brushes[$name]
}
function ToneBrush([string]$tone) {
    switch ($tone) {
        'completed' { return (Brush 'good') }
        'error' { return (Brush 'danger') }
        'waiting' { return (Brush 'warn') }
        default { return (Brush 'accent') }
    }
}

$window = New-Object System.Windows.Window
$window.WindowStyle = 'None'
$window.AllowsTransparency = $true
$window.Background = [System.Windows.Media.Brushes]::Transparent
$window.ShowInTaskbar = $false
$window.ShowActivated = $false
$window.Topmost = $true
$window.ResizeMode = 'NoResize'
$window.Width = 388
$window.SizeToContent = 'Height'
$window.MinHeight = 0

$border = New-Object System.Windows.Controls.Border
$border.Margin = New-Object System.Windows.Thickness 10
$border.Padding = New-Object System.Windows.Thickness 14, 12, 14, 12
$border.CornerRadius = New-Object System.Windows.CornerRadius 12
$border.Background = Brush 'bg'
$border.BorderBrush = Brush 'border'
$border.BorderThickness = New-Object System.Windows.Thickness 1
$border.Cursor = [System.Windows.Input.Cursors]::Hand

$shadow = New-Object System.Windows.Media.Effects.DropShadowEffect
$shadow.BlurRadius = 18
$shadow.ShadowDepth = 4
$shadow.Opacity = 0.28
$shadow.Color = [System.Windows.Media.Colors]::Black
$border.Effect = $shadow

$grid = New-Object System.Windows.Controls.Grid
$colAccent = New-Object System.Windows.Controls.ColumnDefinition
$colAccent.Width = [System.Windows.GridLength]::Auto
$colBody = New-Object System.Windows.Controls.ColumnDefinition
$colBody.Width = [System.Windows.GridLength]::new(1, [System.Windows.GridUnitType]::Star)
[void]$grid.ColumnDefinitions.Add($colAccent)
[void]$grid.ColumnDefinitions.Add($colBody)

$accent = New-Object System.Windows.Controls.Border
$accent.Width = 4
$accent.CornerRadius = New-Object System.Windows.CornerRadius 2
$accent.Background = Brush 'accent'
$accent.Margin = New-Object System.Windows.Thickness 0, 2, 12, 2
$accent.VerticalAlignment = 'Stretch'
[System.Windows.Controls.Grid]::SetColumn($accent, 0)
[void]$grid.Children.Add($accent)

$content = New-Object System.Windows.Controls.StackPanel
[System.Windows.Controls.Grid]::SetColumn($content, 1)
[void]$grid.Children.Add($content)

$top = New-Object System.Windows.Controls.Grid
$topColText = New-Object System.Windows.Controls.ColumnDefinition
$topColText.Width = [System.Windows.GridLength]::new(1, [System.Windows.GridUnitType]::Star)
$topColClose = New-Object System.Windows.Controls.ColumnDefinition
$topColClose.Width = [System.Windows.GridLength]::Auto
[void]$top.ColumnDefinitions.Add($topColText)
[void]$top.ColumnDefinitions.Add($topColClose)

$title = New-Object System.Windows.Controls.TextBlock
$title.FontFamily = New-Object System.Windows.Media.FontFamily 'Segoe UI Variable Text, Segoe UI, Microsoft YaHei UI, Microsoft YaHei'
$title.FontSize = 14
$title.FontWeight = 'SemiBold'
$title.Foreground = Brush 'text'
$title.TextTrimming = 'CharacterEllipsis'
$title.VerticalAlignment = 'Center'
[System.Windows.Controls.Grid]::SetColumn($title, 0)
[void]$top.Children.Add($title)

$close = New-Object System.Windows.Controls.Border
$close.Width = 24
$close.Height = 24
$close.CornerRadius = New-Object System.Windows.CornerRadius 6
$close.Background = [System.Windows.Media.Brushes]::Transparent
$close.Cursor = [System.Windows.Input.Cursors]::Hand
$close.VerticalAlignment = 'Top'
$close.Margin = New-Object System.Windows.Thickness 8, -4, -4, 0
$closeGlyph = New-Object System.Windows.Controls.TextBlock
$closeGlyph.Text = [char]0x00D7
$closeGlyph.FontSize = 16
$closeGlyph.Foreground = Brush 'muted'
$closeGlyph.HorizontalAlignment = 'Center'
$closeGlyph.VerticalAlignment = 'Center'
$close.Child = $closeGlyph
[System.Windows.Controls.Grid]::SetColumn($close, 1)
[void]$top.Children.Add($close)
[void]$content.Children.Add($top)

$subtitle = New-Object System.Windows.Controls.TextBlock
$subtitle.FontFamily = $title.FontFamily
$subtitle.FontSize = 12.5
$subtitle.Foreground = Brush 'text'
$subtitle.TextWrapping = 'Wrap'
$subtitle.Margin = New-Object System.Windows.Thickness 0, 6, 0, 0
[void]$content.Children.Add($subtitle)

$detail = New-Object System.Windows.Controls.TextBlock
$detail.FontFamily = $title.FontFamily
$detail.FontSize = 12
$detail.Foreground = Brush 'muted'
$detail.TextWrapping = 'Wrap'
$detail.Margin = New-Object System.Windows.Thickness 0, 4, 0, 0
[void]$content.Children.Add($detail)

$bottom = New-Object System.Windows.Controls.Grid
$bottom.Margin = New-Object System.Windows.Thickness 0, 10, 0, 0
$botColKicker = New-Object System.Windows.Controls.ColumnDefinition
$botColKicker.Width = [System.Windows.GridLength]::new(1, [System.Windows.GridUnitType]::Star)
$botColAction = New-Object System.Windows.Controls.ColumnDefinition
$botColAction.Width = [System.Windows.GridLength]::Auto
[void]$bottom.ColumnDefinitions.Add($botColKicker)
[void]$bottom.ColumnDefinitions.Add($botColAction)

$kicker = New-Object System.Windows.Controls.TextBlock
$kicker.FontFamily = $title.FontFamily
$kicker.FontSize = 11
$kicker.Foreground = Brush 'muted'
$kicker.TextTrimming = 'CharacterEllipsis'
$kicker.VerticalAlignment = 'Center'
[System.Windows.Controls.Grid]::SetColumn($kicker, 0)
[void]$bottom.Children.Add($kicker)

$action = New-Object System.Windows.Controls.TextBlock
$action.FontFamily = $title.FontFamily
$action.FontSize = 12
$action.FontWeight = 'SemiBold'
$action.Foreground = Brush 'accent'
$action.VerticalAlignment = 'Center'
$action.Margin = New-Object System.Windows.Thickness 10, 0, 0, 0
[System.Windows.Controls.Grid]::SetColumn($action, 1)
[void]$bottom.Children.Add($action)
[void]$content.Children.Add($bottom)

$window.Content = $border
$border.Child = $grid

$script:current = $null
$script:durationMs = 8000
$script:ignoreClick = $false
$script:exiting = $false

$app = New-Object System.Windows.Application
$app.ShutdownMode = 'OnExplicitShutdown'

$hideTimer = New-Object System.Windows.Threading.DispatcherTimer
$hideTimer.Add_Tick({
    $hideTimer.Stop()
    Dismiss 'timeout'
})

function Start-HideTimer {
    $hideTimer.Stop()
    $hideTimer.Interval = [System.TimeSpan]::FromMilliseconds([Math]::Max(3000, [Math]::Min(20000, [int]$script:durationMs)))
    $hideTimer.Start()
}

function Hide-Window {
    $hideTimer.Stop()
    try { if ($window.IsVisible) { $window.Hide() } } catch { }
}

function Dismiss([string]$reason) {
    $item = $script:current
    $script:current = $null
    Hide-Window
    if ($null -ne $item) {
        Send @{ event = 'dismiss'; id = [string]$item.id; reason = $reason }
    }
}

function Activate-Current {
    $item = $script:current
    if ($null -eq $item) { return }
    $script:current = $null
    Hide-Window
    if ($item.app) {
        [void][DrnWin32]::BringProcessToFront([string]$item.app)
    }
    Send @{ event = 'click'; id = [string]$item.id; sessionId = $item.sessionId }
}

function Show-Notice($item) {
    if ($item.unlessApp -and ([DrnWin32]::ForegroundProcessName() -ieq [string]$item.unlessApp)) {
        Send @{ event = 'skipped'; id = [string]$item.id; reason = 'foreground' }
        return
    }
    $script:current = $item
    $script:ignoreClick = $false
    $title.Text = [string]$item.title
    $subtitle.Text = [string]$item.subtitle
    $subtitle.Visibility = if ($subtitle.Text) { 'Visible' } else { 'Collapsed' }
    $detail.Text = [string]$item.detail
    $detail.Visibility = if ($detail.Text) { 'Visible' } else { 'Collapsed' }
    $defaultAction = if ([string]$item.lang -eq 'en') { 'Open in DSH' } else { [char]0x53BB + ' DSH ' + [char]0x5904 + [char]0x7406 }
    $action.Text = if ($item.action) { [string]$item.action + '  ' + [char]0x2192 } else { $defaultAction + '  ' + [char]0x2192 }
    $kick = [string]$item.kicker
    if ($item.moreLabel) { $kick = $kick + '  ' + [char]0x00B7 + '  ' + [string]$item.moreLabel }
    $kicker.Text = $kick
    $accent.Background = ToneBrush ([string]$item.kind)
    $script:durationMs = 8000
    try {
        $parsed = [int]$item.durationMs
        if ($parsed -gt 0) { $script:durationMs = $parsed }
    } catch { }

    if (-not $window.IsVisible) {
        $wa = [System.Windows.SystemParameters]::WorkArea
        $window.Left = [Math]::Max($wa.Left, $wa.Right - 388 - 16)
        $window.Top = [Math]::Max($wa.Top, $wa.Bottom - 140 - 16)
        $window.Show() | Out-Null
    }
    $window.UpdateLayout()
    $area = [System.Windows.SystemParameters]::WorkArea
    $window.Left = [Math]::Max($area.Left, $area.Right - $window.ActualWidth - 16)
    $window.Top = [Math]::Max($area.Top, $area.Bottom - $window.ActualHeight - 16)
    $window.Topmost = $true
    Start-HideTimer
    Send @{ event = 'shown'; id = [string]$item.id }
}

$close.Add_MouseLeftButtonDown({
    param($sender, $eventArgs)
    $script:ignoreClick = $true
    Dismiss 'close'
    $eventArgs.Handled = $true
})
$border.Add_MouseLeftButtonUp({
    param($sender, $eventArgs)
    if ($script:ignoreClick) {
        $script:ignoreClick = $false
        return
    }
    Activate-Current
})
$border.Add_MouseEnter({
    $hideTimer.Stop()
})
$border.Add_MouseLeave({
    if ($null -ne $script:current) { Start-HideTimer }
})
$window.Add_Closing({
    param($sender, $eventArgs)
    if (-not $script:exiting) {
        $eventArgs.Cancel = $true
        Hide-Window
    }
})

$pumpTimer = New-Object System.Windows.Threading.DispatcherTimer
$pumpTimer.Interval = [System.TimeSpan]::FromMilliseconds(40)
$pumpTimer.Add_Tick({
    try {
        while ($true) {
            $line = [DrnStdinPump]::Next()
            if ($null -eq $line) { break }
            if (-not $line.Trim()) { continue }
            try { $message = $line | ConvertFrom-Json } catch { continue }
            $op = [string]$message.op
            if ($op -eq 'show') {
                Show-Notice $message
            } elseif ($op -eq 'close') {
                if ($null -ne $script:current -and ([string]$script:current.id -eq [string]$message.id)) {
                    $script:current = $null
                    Hide-Window
                    Send @{ event = 'dismiss'; id = [string]$message.id; reason = 'closed' }
                }
            } elseif ($op -eq 'exit' -or $op -eq 'eof') {
                $script:exiting = $true
                $script:current = $null
                Hide-Window
                $pumpTimer.Stop()
                $app.Shutdown()
                break
            }
        }
    } catch {
        $id = if ($null -ne $script:current) { [string]$script:current.id } else { '' }
        Send @{ event = 'error'; id = $id; message = [string]$_.Exception.Message }
    }
})

Send @{ event = 'ready' }
$pumpTimer.Start()
try {
    [void]$app.Run()
} catch {
    Send @{ event = 'error'; id = ''; message = [string]$_.Exception.Message }
}
