# Moves an unpublished version's tag to main's head and rebuilds its GitHub draft release.
# Use it when main changed after tagging, before the release is published. Run from the repository folder:
#   powershell -ExecutionPolicy Bypass -File dev/retag.ps1            (the version in package.json)
#   powershell -ExecutionPolicy Bypass -File dev/retag.ps1 -Version 5.1.0
# It stops, changing nothing, if the release is already published, main isn't checked out, there are
# uncommitted changes, main differs from origin/main, or CI hasn't passed on main's head.
param([string]$Version = (Get-Content package.json -Raw | ConvertFrom-Json).version)
$ErrorActionPreference = "Stop"
$env:PATH = "$env:LOCALAPPDATA\Programs\MinGit\cmd;$env:LOCALAPPDATA\Programs\gh\bin;$env:PATH"
$repo = "StoutCrow/UniverseView"
function Stop-With([string]$why) { Write-Host "Stopped: $why" -ForegroundColor Red; exit 1 }

if ((git rev-parse --abbrev-ref HEAD) -ne "main") { Stop-With "check out main first." }
if (git status --porcelain) { Stop-With "commit or put away the changes in this folder first." }
git fetch -q origin
$head = git rev-parse HEAD
if ($head -ne (git rev-parse origin/main)) { Stop-With "main and origin/main differ: pull or push first." }

$release = gh release view $Version -R $repo --json isDraft 2>$null | ConvertFrom-Json
if ($release -and -not $release.isDraft) { Stop-With "$Version is already published; a published tag is never moved." }

$ci = gh run list -R $repo --workflow ci.yml --commit $head --json conclusion,status 2>$null | ConvertFrom-Json | Select-Object -First 1
if (-not $ci -or $ci.conclusion -ne "success") { Stop-With "CI hasn't passed on main's head ($($head.Substring(0,7))) yet." }

$old = git rev-parse -q --verify "refs/tags/$Version" 2>$null
if ($old -eq $head) { Write-Host "$Version already points at main's head; nothing to move."; exit 0 }
Write-Host "Moving $Version from $(if ($old) { $old.Substring(0,7) } else { 'nowhere' }) to $($head.Substring(0,7))."

if ($release) { gh release delete $Version -R $repo --yes; Write-Host "Old draft deleted (drafts are not public)." }
if ($old) { git push -q origin ":refs/tags/$Version"; git tag -d $Version | Out-Null }
git tag $Version
git push -q origin $Version

Write-Host "Waiting for the Release workflow..."
Start-Sleep 20
$run = gh run list -R $repo --workflow release.yml --commit $head --json databaseId --limit 1 | ConvertFrom-Json | Select-Object -First 1
if (-not $run) { Stop-With "no Release run found for the tag yet; check GitHub's Actions tab." }
gh run watch $run.databaseId -R $repo --exit-status | Out-Null
if ($LASTEXITCODE -ne 0) { Stop-With "the Release workflow failed: gh run view $($run.databaseId) -R $repo --log-failed" }
$draft = gh release view $Version -R $repo --json isDraft,assets | ConvertFrom-Json
Write-Host "Draft $Version rebuilt from $($head.Substring(0,7)): $($draft.assets.name -join ', '). Not published." -ForegroundColor Green
