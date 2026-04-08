"""
repo_fetcher.py — Fetches and aggregates content from a GitHub repository.
Used by the /api/analyze-repo endpoint to build a Gemini-ready payload.
"""
import asyncio
import base64
import re
from typing import Optional

import httpx

GITHUB_API       = "https://api.github.com"
MAX_FILE_CHARS   = 8_000   # chars kept per file to avoid context overflow
MAX_TOTAL_CHARS  = 45_000  # total chars sent to Gemini

# Files always attempted first, in priority order
PRIORITY_FILES = [
    "README.md", "README.rst", "README.txt", "readme.md",
    "package.json", "requirements.txt", "setup.py", "pyproject.toml",
    "Cargo.toml", "go.mod", "pom.xml", "build.gradle",
    "Dockerfile", "docker-compose.yml", "docker-compose.yaml",
    ".env.example", ".env.sample",
    "main.py", "app.py", "server.py", "wsgi.py", "asgi.py",
    "index.js", "index.ts", "main.js", "main.ts", "app.js", "app.ts",
    "src/main.py", "src/app.py",
    "src/index.js", "src/index.ts",
    "src/main.jsx", "src/main.tsx",
    "src/App.jsx", "src/App.tsx",
]

# Source file extensions worth including beyond the priority list
SOURCE_EXTS = {
    ".py", ".js", ".ts", ".jsx", ".tsx", ".go", ".rs", ".java",
    ".kt", ".swift", ".rb", ".php", ".c", ".cpp", ".h", ".cs",
}


def parse_github_url(url: str) -> tuple[str, str]:
    """Extract (owner, repo) from a GitHub URL or 'owner/repo' shorthand."""
    url = url.strip().rstrip("/")
    match = re.search(r"github\.com/([^/]+)/([^/\s\.]+)", url)
    if match:
        owner = match.group(1)
        repo  = match.group(2).removesuffix(".git")
        return owner, repo
    parts = [p for p in url.split("/") if p]
    if len(parts) == 2:
        return parts[0], parts[1].removesuffix(".git")
    raise ValueError(
        f"Cannot parse GitHub URL or repo shorthand: '{url}'. "
        "Expected 'https://github.com/owner/repo' or 'owner/repo'."
    )


async def fetch_repo_content(
    repo_url: str,
    token: Optional[str] = None,
) -> dict:
    """
    Fetches metadata + key source files from a GitHub repository.

    Returns a dict with:
      owner, repo, description, language, stars, forks, topics,
      files_analyzed, total_files, content (aggregated text for Gemini)
    """
    owner, repo = parse_github_url(repo_url)

    headers = {
        "Accept":            "application/vnd.github+json",
        "X-GitHub-Api-Version": "2022-11-28",
    }
    if token:
        headers["Authorization"] = f"Bearer {token}"

    async with httpx.AsyncClient(headers=headers, timeout=40) as client:
        # ── 1. Repo metadata ──────────────────────────────────────────────
        meta_resp = await client.get(f"{GITHUB_API}/repos/{owner}/{repo}")
        if meta_resp.status_code == 404:
            raise ValueError(f"Repository '{owner}/{repo}' not found or is private.")
        if meta_resp.status_code == 403:
            raise ValueError(
                "GitHub API rate limit exceeded or the repo is private. "
                "Provide a GitHub token to increase limits."
            )
        meta_resp.raise_for_status()
        meta = meta_resp.json()

        # ── 2. Full file tree ─────────────────────────────────────────────
        branch = meta.get("default_branch", "main")
        tree_resp = await client.get(
            f"{GITHUB_API}/repos/{owner}/{repo}/git/trees/{branch}?recursive=1"
        )
        tree_resp.raise_for_status()
        all_blobs: list[str] = [
            item["path"]
            for item in tree_resp.json().get("tree", [])
            if item["type"] == "blob"
        ]

        # ── 3. Select files ───────────────────────────────────────────────
        files_to_fetch: list[str] = []

        # Priority files first
        for priority in PRIORITY_FILES:
            for blob in all_blobs:
                if (
                    blob.lower() == priority.lower()
                    or blob.lower().endswith("/" + priority.lower())
                ):
                    if blob not in files_to_fetch:
                        files_to_fetch.append(blob)
                    break

        # Additional source files (up to 25 more)
        for blob in all_blobs:
            if (
                blob not in files_to_fetch
                and any(blob.endswith(ext) for ext in SOURCE_EXTS)
                and not any(skip in blob for skip in ("node_modules/", "venv/", ".git/", "__pycache__/", "dist/", "build/"))
            ):
                files_to_fetch.append(blob)
                if len(files_to_fetch) >= len(PRIORITY_FILES) + 25:
                    break

        # ── 4. Fetch file contents concurrently ───────────────────────────
        async def _get_file(path: str) -> Optional[tuple[str, str]]:
            try:
                r = await client.get(
                    f"{GITHUB_API}/repos/{owner}/{repo}/contents/{path}"
                )
                if r.status_code != 200:
                    return None
                data = r.json()
                if data.get("encoding") == "base64":
                    raw = base64.b64decode(data["content"]).decode("utf-8", errors="replace")
                    return path, raw[:MAX_FILE_CHARS]
            except Exception:
                pass
            return None

        collected: list[str] = []
        total = 0

        # Process in batches of 5 to avoid hammering the API
        for i in range(0, min(len(files_to_fetch), 40), 5):
            batch   = files_to_fetch[i : i + 5]
            results = await asyncio.gather(*[_get_file(p) for p in batch])
            for item in results:
                if item and total < MAX_TOTAL_CHARS:
                    path, content = item
                    excerpt = content[: MAX_FILE_CHARS]
                    collected.append(f"### FILE: {path}\n```\n{excerpt}\n```")
                    total += len(excerpt)
            if total >= MAX_TOTAL_CHARS:
                break

        return {
            "owner":          owner,
            "repo":           repo,
            "description":    meta.get("description") or "",
            "language":       meta.get("language") or "Unknown",
            "stars":          meta.get("stargazers_count", 0),
            "forks":          meta.get("forks_count", 0),
            "topics":         meta.get("topics", []),
            "files_analyzed": len(collected),
            "total_files":    len(all_blobs),
            "content":        "\n\n".join(collected),
        }
