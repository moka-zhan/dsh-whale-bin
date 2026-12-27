"""Inspect published JS as data only. Never install or run upstream scripts."""
import argparse
import base64
import hashlib
import io
import json
import os
from pathlib import Path
import re
import tarfile
import urllib.request

REGISTRY = 'https://registry.npmjs.org/@deepseek-ai%2f'
SURFACES = {
    'dsh-workspace': 'attachSession detachSession sessionIds mainDirectory unpinSession unarchiveSession',
    'dsh-client-ui-workspace': 'sidebar.workspaces.session.row.action startSession',
    'dsh-session-persistence-jsonl': 'locate stat list acquireWriteLease',
    'dsh-client-ui-plugin-manager': 'plugins.detail.actions updateBundle',
    'dsh-api-session-controller': 'retainInfo refresh',
}


def get(url):
    with urllib.request.urlopen(url, timeout=30) as response:
        data = response.read(32 * 1024 * 1024 + 1)
    if len(data) > 32 * 1024 * 1024:
        raise ValueError('Oversize response')
    return data


def version_key(version):
    match = re.fullmatch(r'(\d+)\.(\d+)\.(\d+)(?:-(alpha|beta|rc)\.(\d+))?', version, re.ASCII)
    if not match:
        raise ValueError('Unexpected DSH version format')
    major, minor, patch, channel, number = match.groups()
    return (int(major), int(minor), int(patch), ['alpha', 'beta', 'rc', None].index(channel), int(number or 0))


def inspect_package(name, version):
    meta = json.loads(get(REGISTRY + name + '/' + version))
    if meta['version'] != version or meta['name'] != '@deepseek-ai/' + name:
        raise ValueError('Wrong package identity: ' + name)
    data = get(f'https://registry.npmjs.org/@deepseek-ai/{name}/-/{name}-{version}.tgz')
    if 'sha512-' + base64.b64encode(hashlib.sha512(data).digest()).decode() != meta['dist']['integrity']:
        raise ValueError('Integrity mismatch: ' + name)
    missing = set(SURFACES[name].split())
    with tarfile.open(fileobj=io.BytesIO(data), mode='r:gz') as archive:
        for entry in archive:
            if not (entry.isfile() and entry.name.startswith('package/lib/') and entry.name.endswith('.js')):
                continue
            source = archive.extractfile(entry).read(8 * 1024 * 1024).decode('utf8')
            missing = {key for key in missing if not re.search(r'\b' + re.escape(key) + r'\b', source)}
    if missing:
        raise ValueError(f'{name} missing: {sorted(missing)}')
    print(name, 'OK', flush=True)


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument('--version')
    parser.add_argument('--prepare', action='store_true')
    args = parser.parse_args()
    baseline = Path('.github/dsh-version')
    previous = baseline.read_text().strip()
    if args.version:
        version = args.version
    else:
        tags = json.loads(get(REGISTRY + 'dsh'))['dist-tags']
        version = max([tags['latest'], tags.get('next', tags['latest'])], key=version_key)
    newer = version_key(version) > version_key(previous)
    print(f'DSH {version}, reviewed baseline {previous}', flush=True)
    if os.getenv('GITHUB_OUTPUT'):
        with open(os.environ['GITHUB_OUTPUT'], 'a') as out:
            print(f'version={version}\nnewer={str(newer).lower()}', file=out)
    for name in SURFACES:
        inspect_package(name, version)
    if not args.prepare or not newer:
        return
    baseline.write_text(version + '\n')
    manifest = Path('package.json')
    package = json.loads(manifest.read_text(encoding='utf8'))
    ranges = package['engines']['dsh'].split(' || ')
    # Only extend the existing caret policy for 0.x. Major migrations need manual work.
    if version_key(version)[0] != 0 or not all(r.startswith('^0.') for r in ranges):
        raise ValueError('Review major version or changed range policy manually')
    if not any(version_key(r[1:])[:2] == version_key(version)[:2] and version_key(r[1:]) <= version_key(version) for r in ranges):
        package['engines']['dsh'] += ' || ^' + version
        manifest.write_text(json.dumps(package, ensure_ascii=False, indent=2) + '\n', encoding='utf8')


if __name__ == '__main__':
    main()
