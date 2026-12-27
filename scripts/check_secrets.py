"""Check publishable files for common credential formats and private paths."""
import re
import subprocess
import sys
from pathlib import Path

patterns = {
    "private key": r"-----BEGIN (?:[A-Z ]+ )?PRIVATE KEY-----",
    "GitHub token": r"\b(?:gh[pousr]_[A-Za-z0-9]{20,}|github_pat_[A-Za-z0-9_]{30,})",
    "cloud access key": r"\b(?:AKIA|ASIA)[A-Z0-9]{16}\b",
    "API token": r"\b(?:sk-[A-Za-z0-9_-]{24,}|sk_live_[A-Za-z0-9]{16,}|xox[baprs]-[A-Za-z0-9-]{20,})",
    "private path": r"/(?:Users|home)/[^/\s]+/",
}
files = subprocess.check_output(
    ["git", "ls-files", "-z", "--cached", "--others", "--exclude-standard"]
).decode().split("\0")
findings = []
for name in set(files):
    path = Path(name)
    if not name or not path.is_file() or name == ".github/FUNDING.yml":
        continue
    try:
        content = path.read_text()
    except UnicodeDecodeError:
        continue
    for label, pattern in patterns.items():
        for match in re.finditer(pattern, content):
            findings.append(f"{name}:{content.count(chr(10), 0, match.start()) + 1}: {label}")
if findings:
    print("\n".join(findings))
    sys.exit(1)
print("No common credential formats or private paths found in publishable files.")
