param(
  [int]$Port = 5174,
  [switch]$NoOpen
)

$Root = Split-Path -Parent $PSScriptRoot
$listener = $null
$prefix = $null
$boundPort = $null

for ($p = $Port; $p -le ($Port + 20); $p++) {
  $candidateListener = New-Object System.Net.HttpListener
  $candidatePrefix = "http://localhost:$p/"
  $candidateListener.Prefixes.Add($candidatePrefix)
  try {
    $candidateListener.Start()
    $listener = $candidateListener
    $prefix = $candidatePrefix
    $boundPort = $p
    break
  } catch {
    $candidateListener.Close()
  }
}

if (-not $listener) {
  Write-Host "[ERROR] Could not bind any port from $Port to $($Port + 20)." -ForegroundColor Red
  exit 1
}

if ($boundPort -ne $Port) {
  Write-Host "[INFO] Port $Port is in use; using port $boundPort instead." -ForegroundColor Yellow
}

Write-Host ""
Write-Host "===================================================" -ForegroundColor Cyan
Write-Host "  AARBEE Santa's 3-Minute Run - Local Server" -ForegroundColor Yellow
Write-Host "  3D Game     : $prefix" -ForegroundColor Green
Write-Host "  Leaderboard : ${prefix}lb-80b9e335f2.html" -ForegroundColor Green
Write-Host "  Press Ctrl+C to stop the server." -ForegroundColor Gray
Write-Host "===================================================" -ForegroundColor Cyan
Write-Host ""

if (-not $NoOpen) {
  Start-Process $prefix
}

$mimeMap = @{
  ".html"  = "text/html; charset=utf-8"
  ".js"    = "application/javascript; charset=utf-8"
  ".css"   = "text/css; charset=utf-8"
  ".json"  = "application/json; charset=utf-8"
  ".png"   = "image/png"
  ".jpg"   = "image/jpeg"
  ".jpeg"  = "image/jpeg"
  ".svg"   = "image/svg+xml"
  ".ogg"   = "audio/ogg"
  ".mp3"   = "audio/mpeg"
  ".txt"   = "text/plain; charset=utf-8"
  ".md"    = "text/markdown; charset=utf-8"
}

try {
  while ($listener.IsListening) {
    $ctx = $listener.GetContext()
    $req = $ctx.Request
    $res = $ctx.Response

    $rawPath = [System.Uri]::UnescapeDataString($req.Url.AbsolutePath)
    $relPath = $rawPath.TrimStart('/')
    if ([string]::IsNullOrWhiteSpace($relPath)) { $relPath = "index.html" }
    $relFs = $relPath -replace '/', '\'
    $candidate = Join-Path $Root $relFs

    if (-not (Test-Path $candidate -PathType Leaf)) {
      $res.StatusCode = 404
      $bytes = [System.Text.Encoding]::UTF8.GetBytes("Not found: $relPath")
      $res.OutputStream.Write($bytes, 0, $bytes.Length)
      $res.Close()
      continue
    }

    $ext = [System.IO.Path]::GetExtension($candidate).ToLowerInvariant()
    $bytes = [System.IO.File]::ReadAllBytes($candidate)
    $res.ContentType = if ($mimeMap.ContainsKey($ext)) { $mimeMap[$ext] } else { "application/octet-stream" }
    if ($ext -in @(".html", ".css", ".js")) {
      $res.Headers["Cache-Control"] = "no-store, must-revalidate"
    }
    $res.OutputStream.Write($bytes, 0, $bytes.Length)
    $res.Close()
  }
} finally {
  $listener.Stop()
  $listener.Close()
}
