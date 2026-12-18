$ErrorActionPreference = 'Stop'
$nodePath = (Get-Command node -ErrorAction SilentlyContinue).Source
if (-not $nodePath) {
    $nodePath = Join-Path $HOME '.cache\codex-runtimes\codex-primary-runtime\dependencies\node\bin\node.exe'
}
if (-not (Test-Path -LiteralPath $nodePath)) { throw 'Node.js 24.24+ required.' }
$env:PORT = '4187'
$env:APP_ORIGIN = 'http://127.0.0.1:4187'
$env:APP_DATA = Join-Path $env:LOCALAPPDATA 'GiaPha\preview'
$server = Join-Path $PSScriptRoot 'server.cjs'
$dir = New-Item -ItemType Directory -Force -Path $env:APP_DATA
function Get-GiaPhaPreviewStatus {
    try { Invoke-RestMethod -Uri "$env:APP_ORIGIN/api/me" -TimeoutSec 2 } catch { $null }
}
if (-not (Get-GiaPhaPreviewStatus)) {
    $process = Start-Process -FilePath $nodePath -ArgumentList ('"' + $server + '"') -WorkingDirectory $PSScriptRoot -WindowStyle Hidden -PassThru -RedirectStandardOutput (Join-Path $dir 'preview.log') -RedirectStandardError (Join-Path $dir 'error.log')
    for ($try = 0; $try -lt 20; $try++) {
        Start-Sleep -Milliseconds 300
        if ($process.HasExited) { throw "Check $dir\error.log" }
        if (Get-GiaPhaPreviewStatus) { break }
    }
    Set-Content -LiteralPath (Join-Path $dir 'preview.pid') -Value $process.Id
}
$info = Get-GiaPhaPreviewStatus
if ($null -eq $info.ready) { throw 'No local server.' }
$start = Join-Path $dir 'bat-dau.html'
$keyPath = Join-Path $dir 'setup.key'
$url = $env:APP_ORIGIN + '/'
if (-not $info.ready) {
    $key = (Get-Content -Raw -LiteralPath $keyPath).Trim()
    if ($key -notmatch '^[a-zA-Z0-9_-]{43}$') { throw 'Invalid setup key.' }
    $url += "#setup=$key"
}
$page = @"
<!doctype html><html lang="vi"><meta charset="utf-8"><meta name="referrer" content="no-referrer">
<title>Gia Phả</title><style>body{background:#103c33;color:#fffefa;font:18px/1.7 Segoe UI,sans-serif;padding:12vh 10vw}a{color:#f5dca5}</style>
<h1>Gia Phả</h1><a href="$url">Mở ứng dụng trên máy này →</a>
<p>Liên kết thiết lập quản trị viên chỉ dùng một lần. Giữ tệp này ở máy của bạn.</p>
<script>location.replace('$url')</script></html>
"@
Set-Content -Encoding utf8 -LiteralPath $start -Value $page
Write-Output $start
Write-Output $env:APP_ORIGIN
