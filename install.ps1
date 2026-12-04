[CmdletBinding()]
param(
  [Parameter(Mandatory = $true)][string]$CooRoot,
  [Alias('DryRun')][switch]$WhatIf,
  [switch]$SkipRunningCheck
)

$ErrorActionPreference = 'Stop'
$PluginDir = $PSScriptRoot
$Utf8NoBom = New-Object System.Text.UTF8Encoding($false)
function Die($message) { Write-Host "X $message" -ForegroundColor Red; exit 1 }
function WriteJsonNoBom($path, $text) { [System.IO.File]::WriteAllText($path, $text, $Utf8NoBom) }

$metaPath = Join-Path $PluginDir 'package.json'
if (-not (Test-Path $metaPath)) { Die "找不到 $metaPath" }
$meta = Get-Content $metaPath -Raw -Encoding UTF8 | ConvertFrom-Json
if ($meta.name -ne 'cortico-world-fishx') { Die "包名不对：$($meta.name)" }
if ($meta.cortico.kind -ne 'world' -or $meta.cortico.api -ne 6) { Die '插件必须是 cortico API 6 World' }
if (-not (Test-Path $CooRoot)) { Die "CooRoot 不存在：$CooRoot" }
$CooRoot = (Resolve-Path -LiteralPath $CooRoot).Path
if (-not ((Test-Path (Join-Path $CooRoot 'resources\app')) -or (Test-Path (Join-Path $CooRoot 'Coopanion.exe')))) { Die "$CooRoot 看起来不是 Coo 的安装目录" }
if (-not $SkipRunningCheck -and (Get-Process -Name 'Coopanion' -ErrorAction SilentlyContinue)) { Write-Host '请先退出 Coo，或确认退出后加 -SkipRunningCheck。'; exit 2 }

$extensions = Join-Path $CooRoot 'data\extensions'
$vendor = Join-Path $extensions 'vendor'
$dest = Join-Path $vendor 'cortico-world-fishx'
$link = Join-Path $extensions 'node_modules\cortico-world-fishx'
$extPackage = Join-Path $extensions 'package.json'
$configPath = Join-Path $CooRoot 'data\home\companion\config.json'
$stamp = Get-Date -Format 'yyyyMMdd-HHmmss-fff'
# Validate every input before backups, directory changes or dependency writes.
if (-not (Test-Path -LiteralPath $configPath -PathType Leaf)) { Die "找不到 $configPath；请先启动 Coo 初始化配置" }
$config = Get-Content -LiteralPath $configPath -Raw -Encoding UTF8 | ConvertFrom-Json
if ($config -isnot [pscustomobject]) { Die 'config.json 必须是 JSON 对象' }
if ($null -ne $config.worlds -and $config.worlds -isnot [pscustomobject]) { Die 'worlds 必须是 JSON 对象' }
if ($null -ne $config.worlds.fishx -and $config.worlds.fishx -isnot [pscustomobject]) { Die 'worlds.fishx 必须是 JSON 对象' }
$pkg = if (Test-Path -LiteralPath $extPackage) { Get-Content -LiteralPath $extPackage -Raw -Encoding UTF8 | ConvertFrom-Json } else { [pscustomobject]@{ name = 'extensions'; private = $true; version = '1.0.0'; dependencies = [pscustomobject]@{} } }
if ($pkg -isnot [pscustomobject]) { Die 'extensions/package.json 必须是 JSON 对象' }
if ($null -ne $pkg.dependencies -and $pkg.dependencies -isnot [pscustomobject]) { Die 'dependencies 必须是 JSON 对象' }
$existingLink = Get-Item -LiteralPath $link -Force -ErrorAction SilentlyContinue
if ($existingLink -and -not ($existingLink.Attributes -band [System.IO.FileAttributes]::ReparsePoint)) { Die "目标已存在且不是链接：$link" }
$payload = @('package.json', 'src', 'assets', 'dist', 'describe.json', 'install.ps1', 'tools', 'docs', 'README.md', 'CHANGELOG.md')
foreach ($item in $payload) { if (-not (Test-Path -LiteralPath (Join-Path $PluginDir $item))) { Die "缺少交付文件：$item" } }
if ($WhatIf) {
  Write-Host "[DryRun] 将安装 $($meta.name) 到 $dest，并配置 worlds.fishx"
  exit 0
}
if (Test-Path $extPackage) { Copy-Item $extPackage "$extPackage.bak-$stamp" -Force }
if (Test-Path $configPath) { Copy-Item $configPath "$configPath.bak-$stamp" -Force }
New-Item -ItemType Directory -Path $vendor -Force | Out-Null
if (Test-Path $dest) { Move-Item $dest "$dest.bak-$stamp" }
New-Item -ItemType Directory -Path $dest -Force | Out-Null
foreach ($item in $payload) { Copy-Item -LiteralPath (Join-Path $PluginDir $item) -Destination $dest -Recurse -Force }
if ($null -eq $pkg.dependencies) { $pkg | Add-Member -MemberType NoteProperty -Name dependencies -Value ([pscustomobject]@{}) -Force }
$pkg.dependencies | Add-Member -MemberType NoteProperty -Name 'cortico-world-fishx' -Value ('file:' + ($dest -replace '\\', '/')) -Force
WriteJsonNoBom $extPackage ($pkg | ConvertTo-Json -Depth 30)

if ($null -eq $config.worlds) { $config | Add-Member -MemberType NoteProperty -Name worlds -Value ([pscustomobject]@{}) -Force }
if ($null -eq $config.worlds.fishx) { $config.worlds | Add-Member -MemberType NoteProperty -Name fishx -Value ([pscustomobject]@{}) -Force }
$section = $config.worlds.fishx
$defaults = [ordered]@{ enabled = $true; fishxRef = ''; fishxCard = ''; fishxStyle = ''; fishxNoRepeat = 3; fishxSend = $true; fishxSports = ''; fishxDrawTool = 'imggen_draw'; fishxImageSource = ''; fishxAutoOuting = $false; fishxAutoOutingHours = 8 }
foreach ($key in $defaults.Keys) { if (-not (@($section.PSObject.Properties.Name) -contains $key)) { $section | Add-Member -MemberType NoteProperty -Name $key -Value $defaults[$key] } }
$section | Add-Member -MemberType NoteProperty -Name enabled -Value $true -Force
WriteJsonNoBom $configPath ($config | ConvertTo-Json -Depth 60)

$linkParent = Split-Path $link -Parent
New-Item -ItemType Directory -Path $linkParent -Force | Out-Null
# Delete only the validated junction itself; never recurse into its vendor target.
if ($existingLink) {
  if ([System.IO.Path]::GetFullPath($existingLink.FullName) -ne [System.IO.Path]::GetFullPath($link)) { Die '链接路径校验失败' }
  [System.IO.Directory]::Delete($existingLink.FullName)
}
New-Item -ItemType Junction -Path $link -Target $dest | Out-Null
Write-Host "已安装 $($meta.cortico.displayName)。重启 Coo 后即可使用 worlds.fishx。"
