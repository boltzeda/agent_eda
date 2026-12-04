"""Install the isolated, version-pinned firmware toolchain for this checkout."""
from __future__ import annotations

import hashlib
import json
import os
import platform
import shutil
import subprocess
import sys
import tarfile
import tempfile
import urllib.request
import zipfile
from pathlib import Path

ROOT = Path(__file__).resolve().parent
WORKFLOW = ROOT / 'firmware_workflow'
ENV_ROOT = ROOT / 'tool_environments' / 'firmware_workflow'
if str(ROOT.parent) not in sys.path:
    sys.path.insert(0, str(ROOT.parent))
CLI_VERSION = '1.6.0'
CORE_VERSION = '1.8.8'
# Official Arduino release SHA-256: https://github.com/arduino/arduino-cli/releases/tag/v1.6.0
ARTIFACTS = {
    ('linux', 'x86_64'): ('Linux_64bit.tar.gz', '321ee249f44c78053234fec0f36101092bc6021bf24939e15e0cc2449c5ed250'),
    ('linux', 'aarch64'): ('Linux_ARM64.tar.gz', '2ed4e1436bb3be1265966af8eba95dd25e28f3a9f92d0a58d371ed14dbaf550f'),
    ('darwin', 'x86_64'): ('macOS_64bit.tar.gz', 'af6a30cf5f57cc076b45fe55c6fd389440156f70706e7f8d3302a11a9fe32913'),
    ('darwin', 'arm64'): ('macOS_ARM64.tar.gz', 'dc70f037fcbc8e7add892282bed5bab5eac317ff00bf0dd2f21e4a8e1d338a1c'),
    ('windows', 'amd64'): ('Windows_64bit.zip', '2769b9b282ce597db9679d8ec14d726d57004ca4205ef4d7a795bf36b6cdc9d8'),
    ('windows', 'arm64'): ('Windows_ARM64.zip', 'ac31be09fcb5ca34af5450ba5a3106ea23394561d6a187cb9f4074756d18b0c6'),
}


def cli_path():
    return ENV_ROOT / 'bin' / ('arduino-cli.exe' if os.name == 'nt' else 'arduino-cli')


def config_path():
    return ENV_ROOT / 'arduino-cli.json'


def arduino_env(base=None):
    # An inherited ARDUINO_* variable could override the config and target a user's installation.
    return {k: v for k, v in (os.environ if base is None else base).items()
            if not k.upper().startswith('ARDUINO_')}


def write_config():
    ENV_ROOT.mkdir(parents=True, exist_ok=True)
    dirs = {name: str((ENV_ROOT / name).resolve()) for name in ('data', 'downloads', 'user')}
    for value in dirs.values():
        Path(value).mkdir(parents=True, exist_ok=True)
    config_path().write_text(json.dumps({'directories': dirs}, indent=2) + '\n', encoding='utf-8')


def _command(*args):
    return subprocess.run([str(cli_path()), '--config-file', str(config_path()), *args],
                          env=arduino_env(), text=True, capture_output=True, timeout=900, check=False)


def _require(*args):
    result = _command(*args)
    if result.returncode:
        raise RuntimeError(f"arduino-cli {' '.join(args)} failed: {(result.stderr or result.stdout)[-4000:]}")
    return result


def _install_cli():
    key = (platform.system().lower(), platform.machine().lower())
    if key not in ARTIFACTS:
        raise RuntimeError(f'No pinned Arduino CLI download for {key}; firmware setup is unavailable on this platform.')
    suffix, expected = ARTIFACTS[key]
    filename = f'arduino-cli_{CLI_VERSION}_{suffix}'
    url = f'https://github.com/arduino/arduino-cli/releases/download/v{CLI_VERSION}/{filename}'
    with tempfile.TemporaryDirectory(prefix='eda-arduino-') as tmp:
        archive = Path(tmp) / filename
        try:
            with urllib.request.urlopen(url, timeout=45) as source, archive.open('wb') as dest:
                shutil.copyfileobj(source, dest)
        except OSError as exc:
            raise RuntimeError(f'Cannot download pinned Arduino CLI from {url}: {exc}') from exc
        with archive.open('rb') as downloaded:
            digest = hashlib.file_digest(downloaded, 'sha256').hexdigest()
        if digest != expected:
            raise RuntimeError('Arduino CLI archive checksum mismatch; installation stopped.')
        target_name = 'arduino-cli.exe' if os.name == 'nt' else 'arduino-cli'
        if suffix.endswith('.zip'):
            with zipfile.ZipFile(archive) as data:
                content = data.read(target_name)
        else:
            with tarfile.open(archive, 'r:gz') as data:
                member = data.getmember(target_name)
                if not member.isfile():
                    raise RuntimeError('Arduino CLI archive has no regular executable.')
                content = data.extractfile(member).read()
        cli_path().parent.mkdir(parents=True, exist_ok=True)
        staged = cli_path().with_suffix('.tmp')
        staged.write_bytes(content)
        staged.chmod(0o755)
        os.replace(staged, cli_path())


def setup_arduino():
    write_config()
    cli = cli_path()
    valid = False
    if cli.is_file():
        try:
            result = subprocess.run([str(cli), 'version'], text=True, capture_output=True, timeout=15, check=False)
            valid = result.returncode == 0 and f'Version: {CLI_VERSION}' in result.stdout
        except OSError:
            pass
    if not valid:
        _install_cli()
    listed = _command('core', 'list', '--json')
    try:
        cores = json.loads(listed.stdout) if listed.returncode == 0 else []
    except json.JSONDecodeError as exc:
        raise RuntimeError('Arduino CLI returned an invalid core list.') from exc
    installed = cores if isinstance(cores, list) else cores.get('platforms', [])
    if not any(c.get('id') == 'arduino:avr' and c.get('installed_version') == CORE_VERSION for c in installed):
        _require('core', 'update-index')
        _require('core', 'install', f'arduino:avr@{CORE_VERSION}')
    print(f'Ready: Arduino CLI {CLI_VERSION}, arduino:avr {CORE_VERSION} -> {ENV_ROOT}', flush=True)


def setup_emulator():
    from hermes_constants import find_node_executable, with_hermes_node_path
    node, npm = find_node_executable('node'), find_node_executable('npm')
    if not node or not npm:
        raise RuntimeError('Managed Node/npm unavailable; complete Agent-EDA runtime setup first.')
    package = WORKFLOW / 'emulator' / 'node_modules' / 'avr8js' / 'package.json'
    if package.is_file():
        try:
            if json.loads(package.read_text(encoding='utf-8')).get('version') == '0.21.0':
                print('Ready: avr8js 0.21.0 (cached)', flush=True)
                return
        except (OSError, ValueError):
            pass
    npm_path = Path(npm)
    if os.name == 'nt' and npm_path.suffix.lower() in {'.cmd', '.bat'}:
        entry = npm_path.parent / 'node_modules/npm/bin/npm-cli.js'
        if not entry.is_file():
            raise RuntimeError('Managed npm-cli.js is unavailable; repair the Node/npm installation.')
        command = [node, str(entry)]
    else:
        command = [npm]
    command += ['ci', '--ignore-scripts', '--no-audit', '--no-fund']
    result = subprocess.run(command, cwd=WORKFLOW / 'emulator', env=with_hermes_node_path(arduino_env()),
                            text=True, capture_output=True, timeout=300, check=False)
    if result.returncode:
        raise RuntimeError(f'avr8js installation failed: {(result.stderr or result.stdout)[-4000:]}')
    print('Ready: avr8js 0.21.0', flush=True)


def main():
    try:
        setup_arduino()
        setup_emulator()
    except (OSError, RuntimeError, subprocess.TimeoutExpired) as exc:
        print(f'Firmware setup failed: {exc}', file=sys.stderr)
        return 1
    return 0


if __name__ == '__main__':
    raise SystemExit(main())
