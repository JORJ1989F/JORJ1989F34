"""Run before every push: python3 tools/stamp.py
Puts a mark of its contents on every file the page loads, so that a browser never mixes old and new files after an update,
and sets the "last updated" time."""
import datetime, hashlib, json, pathlib, re, zoneinfo
D = pathlib.Path(__file__).resolve().parent.parent
mark = lambda f: hashlib.sha256((D / f).read_bytes()).hexdigest()[:8]
V = {str(p.relative_to(D)).replace("\\", "/"): mark(p) for k in ("data/*.json", "img/*.webp", "img/*.jpg") for p in sorted(D.glob(k))}
s = (D / "index.html").read_text()
s = re.sub(r"<script>window\.FOLD_V=.*?</script>\n", "", s)
s = re.sub(r'<script src="fold\.js', lambda m: "<script>window.FOLD_V=" + json.dumps(V, separators=(",", ":")) + "</script>\n" + m[0], s, count=1)
s = re.sub(r'(<script src="|<link rel="stylesheet" href=")(\w+\.(?:js|css))(?:\?\w+)?"', lambda m: f'{m[1]}{m[2]}?{mark(m[2])}"', s)
now = datetime.datetime.now(zoneinfo.ZoneInfo("America/New_York")).strftime("%Y-%m-%d %H:%M ET")
s = re.sub(r'data-updated="[^"]*"', f'data-updated="{now}"', s)
(D / "index.html").write_text(s)
print(now, len(V), "files marked")
