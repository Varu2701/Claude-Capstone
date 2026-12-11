# PostToolUse hook (Write|Edit|MultiEdit|NotebookEdit): records workspace-relative changed paths
# in .sdlc/pending-doc-sync.txt as a hint for the docs-sync agent. Never blocks; never approves/commits/publishes.
$ErrorActionPreference = 'Stop'

function ConvertTo-SafeRelativePath([string]$candidate, [string]$root) {
    if ([string]::IsNullOrWhiteSpace($candidate) -or $candidate -match "[`0`r`n]") { return $null }
    $full = [System.IO.Path]::GetFullPath($(if ([System.IO.Path]::IsPathRooted($candidate)) { $candidate } else { Join-Path $root $candidate }))
    $prefix = $root.TrimEnd('\', '/') + [System.IO.Path]::DirectorySeparatorChar
    if (-not $full.StartsWith($prefix, [System.StringComparison]::OrdinalIgnoreCase)) { return $null }
    return $full.Substring($prefix.Length).Replace('\', '/')
}

try {
    $inputText = [Console]::In.ReadToEnd()
    if (-not [string]::IsNullOrWhiteSpace($inputText)) {
        $event = $inputText | ConvertFrom-Json
        $root = if ($env:CLAUDE_PROJECT_DIR) { $env:CLAUDE_PROJECT_DIR } elseif ($event.cwd) { $event.cwd } else { (Get-Location).Path }
        $root = [System.IO.Path]::GetFullPath($root)
        $candidate = $event.tool_input.file_path
        if (-not $candidate) { $candidate = $event.tool_input.notebook_path }
        $rel = ConvertTo-SafeRelativePath $candidate $root
        if ($rel -and $rel -ne '.sdlc/pending-doc-sync.txt') {
            $dir = Join-Path $root '.sdlc'
            [System.IO.Directory]::CreateDirectory($dir) | Out-Null
            $file = Join-Path $dir 'pending-doc-sync.txt'
            $existing = if (Test-Path $file) { [System.IO.File]::ReadAllLines($file) } else { @() }
            if ($existing -notcontains $rel) {
                [System.IO.File]::AppendAllText($file, $rel + "`n", [System.Text.UTF8Encoding]::new($false))
            }
        }
    }
} catch {
    [Console]::Error.WriteLine("record-changed-files: $($_.Exception.Message)")
}
exit 0
