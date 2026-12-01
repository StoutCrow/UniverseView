# Gives every version commit the title "UV x.y.z" (the old title moves into the commit body), in a COPY of this
# repository, so the real one is never touched. A version commit is the first commit that set a new version in
# manifest.json. Only messages change: the script then checks that every tag and the branch tip still point at
# exactly the same files as before, and writes the old-to-new commit list.
#
#   powershell -ExecutionPolicy Bypass -File dev/retitle-versions.ps1 -Work <empty folder> [-Branch main] [-DevVersions 5.1.0]
#
# -RetagToTip: versions whose existing tag is stale (a draft release was built from an older commit): the tag is ignored when choosing the version commit and is re-pointed at the branch tip afterwards.
# -DevVersions: versions not released yet, titled "UV x.y.z development build" (the release commit takes the exact title).
# Afterwards, in <Work>\copy: inspect `git log --oneline`, then (release day, with Oli_G's OK) push the branch and
# the moved tags with --force. Nothing here pushes.
param(
	[Parameter(Mandatory = $true)][string]$Work,
	[string]$Branch = "main",
	[string[]]$DevVersions = @(),
	[string[]]$RetagToTip = @()
)
$ErrorActionPreference = "Stop"
$src = (Get-Location).Path
if ((Test-Path $Work) -and (Get-ChildItem $Work -Force | Select-Object -First 1)) { throw "$Work is not empty" }
New-Item -ItemType Directory -Force $Work | Out-Null
$copy = Join-Path $Work "copy"
git clone --quiet --no-hardlinks $src $copy
if ($LASTEXITCODE) { throw "clone failed" }

# 1. Which commit is each version's commit. Candidates: the commit that first set the version in manifest.json, and
#    every commit whose title starts with the version ("Release 4.6.0: ...", "UniverseView 1.4.0: ...", "2.0.2",
#    "UV 5.1.0"). The version commit is the latest candidate that is not after the version's tag (a version with
#    no tag yet: the latest one). It becomes "UV x.y.z"; any earlier commit that carried the version number in
#    its title becomes "UV x.y.z (preparation)". Other commits are left alone.
Push-Location $copy
function IsAncestor($a, $b) { git merge-base --is-ancestor $a $b; return ($LASTEXITCODE -eq 0) }
$cand = @{}
$titleOf = @{}
$order = @{}
$n = 0
foreach ($line in (git log --reverse --format='%H|%s' $Branch)) {
	$h, $s = $line -split '\|', 2
	$order[$h] = $n++
	$titleOf[$h] = $s
	$m = [regex]::Match($s, '^(?:(?:Release|Version|UniverseView|UV)\s+)?(\d+\.\d+\.\d+)\b')
	if ($m.Success) { if (-not $cand.ContainsKey($m.Groups[1].Value)) { $cand[$m.Groups[1].Value] = @() }; $cand[$m.Groups[1].Value] += $h }
}
$prev = ""
foreach ($h in (git log --reverse --format=%H $Branch -- manifest.json)) {
	$m = [regex]::Match(((git show "${h}:manifest.json" 2>$null) -join "`n"), '"version"\s*:\s*"([^"]+)"')
	if (-not $m.Success) { continue }
	$v = $m.Groups[1].Value
	if ($v -ne $prev) {
		if (-not $cand.ContainsKey($v)) { $cand[$v] = @() }
		if ($cand[$v] -notcontains $h) { $cand[$v] = @($h) + $cand[$v]; }
	}
	$prev = $v
}
$tagCommit = @{}
foreach ($t in (git tag | Where-Object { $_ -match '^\d+\.\d+\.\d+$' -and $RetagToTip -notcontains $_ })) { $tagCommit[$t] = git rev-parse "$t^{commit}" }
$titles = @{}
foreach ($v in $cand.Keys) {
	$list = @($cand[$v] | Sort-Object { $order[$_] } -Unique)
	if ($tagCommit.ContainsKey($v)) {
		$tc = $tagCommit[$v]; $ok = @($list | Where-Object { ($_ -eq $tc) -or (IsAncestor $_ $tc) })
		if ($ok.Count) { $list = $ok }
	}
	$chosen = $list[-1]
	$dev = $DevVersions -contains $v
	$titles[$chosen] = if ($dev) { "UV $v development build" } else { "UV $v" }
	foreach ($o in $list) {
		if ($o -ne $chosen -and $titleOf[$o] -match '^(?:(?:Release|Version|UniverseView|UV)\s+)?\d+\.\d+\.\d+\b') { $titles[$o] = "UV $v (preparation)" }
	}
}
foreach ($t in $tagCommit.Keys) { if (-not ($cand.ContainsKey($t))) { $titles[$tagCommit[$t]] = "UV $t" } }
$map = New-Object System.Collections.Generic.List[string]
foreach ($k in $titles.Keys) { $map.Add("$k`t$($titles[$k])") }
Set-Content -Path (Join-Path $copy ".git\retitle-map.txt") -Value $map -Encoding ascii
"commits to retitle: $($map.Count) ($(@($titles.Values | Where-Object { $_ -notmatch 'preparation' }).Count) version commits, $(@($titles.Values | Where-Object { $_ -match 'preparation' }).Count) preparation)"
# 2. Before: the tree of every tag and of the branch tip.
$before = @{}
foreach ($t in (git tag)) { $before[$t] = git rev-parse "$t^{tree}" }
$before["branch:$Branch"] = git rev-parse "$Branch^{tree}"
$beforeCommit = @{}
foreach ($t in (git tag)) { $beforeCommit[$t] = git rev-parse "$t^{commit}" }

# 3. Rewrite messages only: the new title, a blank line, then everything the message said before.
# The filter is a file (PowerShell would strip the quotes from a one-line filter given on the command line).
$filterFile = Join-Path $Work "msgfilter.sh"
$script = @'
h=$GIT_COMMIT
t=$(grep "^$h" "$RETITLE_MAP" | cut -f2)
if [ -n "$t" ]; then
  old=$(cat)
  printf "%s\n\n%s\n" "$t" "$old"
else
  cat
fi
'@
[IO.File]::WriteAllText($filterFile, ($script -replace "`r`n", "`n"), (New-Object Text.UTF8Encoding $false))
$filter = "sh " + ($filterFile -replace '\\', '/')
# The filter runs elsewhere (a temporary folder): hand it the map's full path, with forward slashes.
$env:RETITLE_MAP = ((Join-Path $copy ".git\retitle-map.txt") -replace '\\', '/')
$env:FILTER_BRANCH_SQUELCH_WARNING = "1"
git filter-branch -f --msg-filter $filter --tag-name-filter cat -- $Branch --tags 2>&1 | Select-Object -Last 3
if ($LASTEXITCODE) { throw "filter-branch failed" }

# Stale tags move to the tip (the version commit of a release being made now).
foreach ($t in $RetagToTip) { git tag -f $t $Branch | Out-Null }
# 4. After: every tag and the tip must have identical files; list the changes.
$bad = 0
$lines = @("old commit`tnew commit`ttag")
foreach ($t in (git tag)) {
	$after = git rev-parse "$t^{tree}"
	if ($before[$t] -ne $after -and $RetagToTip -notcontains $t) { "TREE CHANGED for tag $t"; $bad++ }
	$lines += "$($beforeCommit[$t])`t$(git rev-parse "$t^{commit}")`t$t"
}
if ($before["branch:$Branch"] -ne (git rev-parse "$Branch^{tree}")) { "TREE CHANGED for $Branch"; $bad++ }
Set-Content -Path (Join-Path $Work "tag-map.tsv") -Value $lines -Encoding ascii
$still = git log --format=%s $Branch | Where-Object { $_ -match '^(UniverseView \d|Release \d|Version \d)' }
"tags checked: $((git tag | Measure-Object).Count); trees changed: $bad; old-style version titles left: $(($still | Measure-Object).Count)"
Pop-Location
"copy: $copy   tag map: $(Join-Path $Work 'tag-map.tsv')"
if ($bad) { exit 1 }
