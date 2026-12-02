from hashlib import sha256
from pathlib import Path
from zipfile import ZIP_DEFLATED, ZipFile

root = Path(__file__).resolve().parent.parent
destination = root.parent / '交付与备份' / 'lijing-ai-classroom-v5.zip'
top_level = [
    'index.html', '.nojekyll', '.gitignore', 'README.md', 'DEVELOPMENT.md',
    'presenter-guide.md', 'independent-review.md', 'QA-report.md',
    'DELIVERY.json', 'THIRD-PARTY-LICENSES.txt', 'skill-template.md',
    'package.json', 'package-lock.json', 'dist/prototypes.html',
]
directories = ['src', 'scripts', 'runtime', 'docs', 'vendor', 'evidence/course', 'evidence/recordings', 'evidence/independent']
optional_evidence = sorted(str(path.relative_to(root)) for path in (root / 'evidence').glob('v5-*') if path.is_file())
optional_evidence += [str(path.relative_to(root)) for pattern in ('*-smoke.json', 'opencode-review*', 'runtime-preflight.json', 'agent-runtime-verification.md', 'accessibility-v5.json', 'delivery-v5-*.log') for path in (root / 'evidence').glob(pattern)]
ignored_parts = {'node_modules', '__pycache__', '.venv', '.pytest_cache', '.git'}
files = [root / name for name in top_level]
for name in directories:
    folder = root / name
    if not folder.is_dir():
        raise FileNotFoundError(folder)
    files.extend(path for path in sorted(folder.rglob('*'))
                 if path.is_file() and not ignored_parts.intersection(path.relative_to(root).parts)
                 and path.suffix not in {'.gguf', '.pyc', '.webm'})
files.extend(root / name for name in optional_evidence if (root / name).is_file())

with ZipFile(destination, 'w', ZIP_DEFLATED, compresslevel=8) as release:
    for path in files:
        release.write(path, root.name + '/' + path.relative_to(root).as_posix())

with ZipFile(destination) as release:
    assert release.testzip() is None
    assert sum(name.endswith('.mp4') for name in release.namelist()) == 3
    for name in release.namelist():
        path = root / name.removeprefix(root.name + '/')
        assert release.read(name) == path.read_bytes(), name
    print(f'{len(release.namelist())} files · {destination.stat().st_size:,} bytes')
print(f'SHA-256 {sha256(destination.read_bytes()).hexdigest()}')
