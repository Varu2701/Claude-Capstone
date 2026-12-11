# SessionStart hook: if an SDLC run exists, tell Claude (stdout is added as context) where it stands.
$root = if ($env:CLAUDE_PROJECT_DIR) { $env:CLAUDE_PROJECT_DIR } else { (Get-Location).Path }
$state = Join-Path $root '.sdlc/state.md'
if (Test-Path $state) {
    $head = (Get-Content $state -TotalCount 4) -join "`n"
    Write-Output "An Agentic SDLC run exists (.sdlc/state.md). Offer /resume-sdlc if the user wants to continue.`n$head"
}
exit 0
