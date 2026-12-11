# PreToolUse hook (Write|Edit|MultiEdit): denies writes that contain real-looking secrets,
# and writes to real .env files. Values containing "FAKE" (test fixtures) are allowed.
# Exit code 2 = block; stderr is shown to Claude as the reason.
$ErrorActionPreference = 'Stop'

$patterns = @(
    'gh[pousr]_[A-Za-z0-9]{30,}',
    'github_pat_[A-Za-z0-9_]{30,}',
    'AKIA[0-9A-Z]{16}',
    '-----BEGIN [A-Z ]*PRIVATE KEY-----',
    'xox[baprs]-[A-Za-z0-9-]{10,}',
    'sk-[A-Za-z0-9]{32,}',
    '(?i)(token|secret|password|api[_-]?key)\s*[:=]\s*["'']?[A-Za-z0-9/+_\-]{24,}'
)

try {
    $inputText = [Console]::In.ReadToEnd()
    if ([string]::IsNullOrWhiteSpace($inputText)) { exit 0 }
    $event = $inputText | ConvertFrom-Json
    $ti = $event.tool_input

    $path = [string]$ti.file_path
    if ($path -match '(^|[\\/])\.env(\.[^\\/]*)?$' -and $path -notmatch '\.env\.example$') {
        [Console]::Error.WriteLine("Blocked: writing real .env files is not allowed. Edit .env.example (names + placeholders only).")
        exit 2
    }

    $texts = @($ti.content, $ti.new_string)
    if ($ti.edits) { foreach ($e in $ti.edits) { $texts += $e.new_string } }
    foreach ($text in $texts) {
        if ([string]::IsNullOrEmpty($text)) { continue }
        foreach ($p in $patterns) {
            foreach ($m in [regex]::Matches([string]$text, $p)) {
                if ($m.Value -match 'FAKE|EXAMPLE|PLACEHOLDER|<[^>]+>|\$\{') { continue }
                [Console]::Error.WriteLine("Blocked: content looks like a real secret (pattern '$p') in '$path'. Use an environment variable name or a FAKE placeholder; do not write the value.")
                exit 2
            }
        }
    }
} catch {
    [Console]::Error.WriteLine("block-secrets: hook error ignored: $($_.Exception.Message)")
}
exit 0
