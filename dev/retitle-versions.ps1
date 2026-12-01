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
	[string[]]$RetagToTip = @(),
	[switch]$PrefixAll,
	[switch]$TitleOnly
)
# -TitleOnly (with -PrefixAll): every commit's title becomes just "UV x.y.z" (x.y.z taken from the "UV x.y.z: " it
# already has, else the first version that contains it); what the old title said moves into the commit body.
# -PrefixAll: every other commit gets "UV x.y.z: " in front of its title, x.y.z being the first version that
# contains it, so no commit title goes unlabelled. Safe to run again on history that is already rewritten.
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
	# A version commit's title is the old style ("Release 4.6.0: ...", "1.8.0: ...") or exactly "UV x.y.z"; a title that
	# only starts with "UV x.y.z: " is an ordinary commit that was labelled by an earlier run.
	$m = [regex]::Match($s, '^(?:(?:Release|Version|UniverseView)\s+)?(\d+\.\d+\.\d+)\b|^UV (\d+\.\d+\.\d+)(?: development build)?$')
	if ($m.Success) { $cv = if ($m.Groups[1].Success) { $m.Groups[1].Value } else { $m.Groups[2].Value }; if (-not $cand.ContainsKey($cv)) { $cand[$cv] = @() }; $cand[$cv] += $h }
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
		if ($o -ne $chosen -and $titleOf[$o] -match '^(?:(?:Release|Version|UniverseView)\s+)?\d+\.\d+\.\d+\b|^UV \d+\.\d+\.\d+(?: development build)?$') { $titles[$o] = if ($TitleOnly) { "UV $v" } else { "UV $v (preparation)" } }
	}
}
foreach ($t in $tagCommit.Keys) { if (-not ($cand.ContainsKey($t))) { $titles[$tagCommit[$t]] = "UV $t" } }
$map = New-Object System.Collections.Generic.List[string]
# Map lines: hash, mode, text. R = the title becomes the text and the old title moves into the body (skipped when
# the commit already has exactly that title); P = the text is put in front of the old title.
foreach ($k in $titles.Keys) { if ($titleOf[$k] -ne $titles[$k]) { $map.Add("$k`tR`t$($titles[$k])") } }
if ($PrefixAll) {
	# The version of every other commit: the first tag (oldest first) that reaches it.
	$assigned = @{}
	$sorted = @(git tag | Where-Object { $_ -match '^\d+\.\d+\.\d+$' } | Sort-Object { [version]$_ })
	foreach ($tg in $sorted) {
		foreach ($h in (git rev-list $tg)) {
			if ($assigned.ContainsKey($h)) { continue }
			$assigned[$h] = $tg
		}
	}
	foreach ($h in $titleOf.Keys) {
		if ($titles.ContainsKey($h) -or $titleOf[$h] -match '^UV \d+\.\d+\.\d+$') { continue }
		$ver = if ($assigned.ContainsKey($h)) { $assigned[$h] } else { $sorted[-1] }
		if ($TitleOnly) {
			$own = [regex]::Match($titleOf[$h], '^UV (\d+\.\d+\.\d+)')
			if ($own.Success) { $ver = $own.Groups[1].Value }
			$map.Add("$h`tT`tUV $ver")
		} elseif ($titleOf[$h] -notmatch '^UV ') {
			$map.Add("$h`tP`tUV ${ver}: ")
		}
	}
}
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
line=$(grep "^$h" "$RETITLE_MAP")
mode=$(printf '%s' "$line" | cut -f2)
t=$(printf '%s' "$line" | cut -f3)
if [ "$mode" = "R" ]; then
  old=$(cat)
  printf "%s\n\n%s\n" "$t" "$old"
elif [ "$mode" = "P" ]; then
  sed "1s/^/$t/"
elif [ "$mode" = "T" ]; then
  msg=$(cat)
  first=$(printf '%s\n' "$msg" | head -n1)
  rest=$(printf '%s\n' "$msg" | tail -n +2)
  case "$first" in
    "UV "*": "*) detail="${first#*: }" ;;
    "UV "*"(preparation)") detail="" ;;
    "UV "*"development build") detail="" ;;
    *) detail="$first" ;;
  esac
  if [ -n "$detail" ]; then
    printf "%s\n\n%s\n%s\n" "$t" "$detail" "$rest"
  else
    printf "%s\n%s\n" "$t" "$rest"
  fi
else
  cat
fi
'@
[IO.File]::WriteAllText($filterFile, ($script -replace "`r`n", "`n"), (New-Object Text.UTF8Encoding $false))
$filter = "sh " + ($filterFile -replace '\\', '/')
# The filter runs elsewhere (a temporary folder): hand it the map's full path, with forward slashes.
$env:RETITLE_MAP = ((Join-Path $copy ".git\retitle-map.txt") -replace '\\', '/')
$env:FILTER_BRANCH_SQUELCH_WARNING = "1"
$ErrorActionPreference = "Continue"   # filter-branch warns on stderr about tags it leaves unchanged
git filter-branch -f --msg-filter $filter --tag-name-filter cat -- $Branch --tags 2>&1 | ForEach-Object { "$_" } | Select-Object -Last 3
$fb = $LASTEXITCODE
$ErrorActionPreference = "Stop"
if ($fb) { throw "filter-branch failed" }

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
$unlabelled = @(git log --format=%s $Branch | Where-Object { $_ -notmatch '^UV ' })
$notExact = @(git log --format=%s $Branch | Where-Object { $_ -notmatch '^UV \d+\.\d+\.\d+$' })
"tags checked: $((git tag | Measure-Object).Count); trees changed: $bad; old-style version titles left: $(($still | Measure-Object).Count); titles not starting with UV: $($unlabelled.Count); titles not exactly UV x.y.z: $($notExact.Count)"
Pop-Location
"copy: $copy   tag map: $(Join-Path $Work 'tag-map.tsv')"
if ($bad) { exit 1 }
