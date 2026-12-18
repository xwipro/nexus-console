# 本地启动后端：./run-dev.ps1  （加 -Rebuild 先重新打包）
param([switch]$Rebuild)

$ErrorActionPreference = "Stop"
$root = Split-Path -Parent $MyInvocation.MyCommand.Path
Set-Location $root

$env:PATH = "C:\Windows\System32\WindowsPowerShell\v1.0;$env:PATH"

# 本机配置只放在 server/.local.env（已被 git 忽略），逐行 KEY=VALUE；
# 只补未设置的变量，命令行里显式给的优先。
$local = Join-Path $root ".local.env"
if (Test-Path $local) {
    Get-Content $local | ForEach-Object {
        if ($_ -match '^\s*([A-Za-z_][A-Za-z0-9_]*)\s*=\s*(.*?)\s*$') {
            $k = $Matches[1]; $v = $Matches[2]
            if (-not [Environment]::GetEnvironmentVariable($k)) { Set-Item -Path "env:$k" -Value $v }
        }
    }
}

if (-not $env:JAVA_HOME) {
    Write-Host "请设置 JAVA_HOME，或在 server/.local.env 里写 JAVA_HOME=你的 JDK 目录"
    exit 1
}
$env:PATH = "$env:JAVA_HOME\bin;$env:PATH"

if (-not $env:NEXUS_DB_PASSWORD) {
    Write-Host "请先设置数据库口令：`$env:NEXUS_DB_PASSWORD = '你的密码'（或写进 server/.local.env）"
    exit 1
}

$jar = Join-Path $root "target\nexus-server-0.0.1-SNAPSHOT.jar"

# 先停掉占用 8080 的旧进程
Get-NetTCPConnection -LocalPort 8080 -State Listen -ErrorAction SilentlyContinue |
    ForEach-Object { Stop-Process -Id $_.OwningProcess -Force -ErrorAction SilentlyContinue }
Start-Sleep -Seconds 1

if ($Rebuild -or -not (Test-Path $jar)) {
    Write-Host "打包中…"
    & (Join-Path $root "mvnw.cmd") -B -DskipTests package
    if ($LASTEXITCODE -ne 0) {
        Write-Host "打包失败，已中止（沿用旧 jar 会让改动悄悄失效）"
        exit 1
    }
}

$log = Join-Path $env:TEMP "nexus-server.log"
Start-Process -WindowStyle Hidden -FilePath "$env:JAVA_HOME\bin\java.exe" `
    -ArgumentList "-jar", $jar -RedirectStandardOutput $log -RedirectStandardError (Join-Path $env:TEMP "nexus-server.err.log")

for ($i = 0; $i -lt 30; $i++) {
    Start-Sleep -Seconds 1
    try {
        $health = Invoke-RestMethod -Uri "http://127.0.0.1:8080/api/health" -TimeoutSec 2
        Write-Host "后端已启动：http://127.0.0.1:8080/api  (health=$($health.data.status))"
        Write-Host "日志：$log"
        exit 0
    } catch { }
}
Write-Host "启动超时，请查看日志：$log"
exit 1