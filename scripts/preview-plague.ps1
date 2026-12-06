param(
  [int]$Port = 8080,
  [switch]$LitStart
)

$ErrorActionPreference = 'Stop'
$rootDir = Split-Path -Parent $PSScriptRoot
$themeDir = Join-Path $rootDir 'plague-swarm'

if (-not (Test-Path $themeDir)) {
  Write-Error "Pasta não encontrada: $themeDir"
  exit 1
}

$query = if ($LitStart) { 'preview&debug&litStart=1' } else { 'preview&debug' }
$url = "http://127.0.0.1:$Port/index.html?$query"

Write-Host "Iniciando servidor local para Plague Swarm em $url ..." -ForegroundColor Yellow
Write-Host "Pressione Ctrl+C nesta janela para encerrar o servidor." -ForegroundColor DarkGray

# Abre o navegador após 1 segundo em paralelo
Start-Job -ScriptBlock {
  param($targetUrl)
  Start-Sleep -Milliseconds 1000
  Start-Process $targetUrl
} -ArgumentList $url | Out-Null

Push-Location $themeDir
try {
  if (Get-Command python -ErrorAction SilentlyContinue) {
    python -m http.server $Port --bind 127.0.0.1
  } elseif (Get-Command py -ErrorAction SilentlyContinue) {
    py -m http.server $Port --bind 127.0.0.1
  } else {
    node -e "const http=require('http'),fs=require('fs'),path=require('path');const mime={'.html':'text/html','.js':'application/javascript','.css':'text/css','.jpg':'image/jpeg','.png':'image/png','.json':'application/json','.svg':'image/svg+xml'};http.createServer((req,res)=>{const u=req.url.split('?')[0];const f=path.join(process.cwd(),u==='/'?'index.html':u);fs.readFile(f,(e,d)=>{if(e){res.writeHead(404);res.end('Not found');return;}res.writeHead(200,{'Content-Type':mime[path.extname(f)]||'application/octet-stream'});res.end(d);});}).listen($Port,'127.0.0.1');"
  }
} finally {
  Pop-Location
}
