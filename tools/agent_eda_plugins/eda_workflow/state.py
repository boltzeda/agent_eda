"""Project-local engineering evidence; completion is distinct from an explicit skip."""
from __future__ import annotations

import hashlib
import json
import os
import tempfile
import sqlite3
from contextlib import contextmanager
from pathlib import Path


STAGES = ('requirements', 'blocks', 'libraries', 'schematic', 'simulation', 'placement', 'routing')
TARGETS = {'schematic': 4, 'placement': 5, 'pcb': 6}


def digest(path):
    with path.open('rb') as stream:
        return hashlib.file_digest(stream, 'sha256').hexdigest()


def atomic_json(path, data):
    path.parent.mkdir(parents=True, exist_ok=True)
    fd, temporary = tempfile.mkstemp(prefix='.workflow-', dir=path.parent)
    try:
        with os.fdopen(fd, 'w') as stream:
            json.dump(data, stream, indent=2)
            stream.write('\n')
        os.replace(temporary, path)
    finally:
        Path(temporary).unlink(missing_ok=True)


class Workflow:
    def __init__(self, project):
        self.root = Path(project).expanduser()
        if not self.root.is_absolute() or not self.root.is_dir():
            raise ValueError('project_dir must be an existing absolute circuit-project directory')
        self.root = self.root.resolve()
        self.path = self.root / '.agent-eda-workflow.json'

    @contextmanager
    def locked(self):
        # SQLite provides a cross-platform process lock without optional packages.
        lock = sqlite3.connect(str(self.path) + '.lock.sqlite3', timeout=10, isolation_level=None)
        try:
            lock.execute('BEGIN IMMEDIATE')
            yield
        finally:
            lock.close()

    def read(self):
        if not self.path.is_file():
            raise ValueError('Initialize this project with eda_workflow action=init first')
        state = json.loads(self.path.read_text())
        if state.get('version') != 1 or state.get('project_dir') != str(self.root):
            raise ValueError('Workflow state version or project identity does not match')
        return state

    def initialize(self, deliverable):
        if deliverable not in TARGETS:
            raise ValueError('deliverable must be schematic, placement, or pcb')
        if self.path.exists():
            state = self.read()
            state['deliverable'] = deliverable
        else:
            state = dict(version=1, project_dir=str(self.root), deliverable=deliverable,
                         stages={}, history=[], routing_approval=None)
        atomic_json(self.path, state)
        return state

    def evidence(self, paths):
        evidence = []
        for raw in paths:
            path = Path(raw).expanduser()
            if not path.is_absolute():
                path = self.root / path
            path = path.resolve()
            if not path.is_file():
                raise ValueError(f'Evidence file is missing: {path}')
            evidence.append({'path': str(path), 'sha256': digest(path)})
        if not evidence:
            raise ValueError('Completion requires evidence artifacts, not a verbal claim')
        return evidence

    def check(self, state, through):
        blockers = []
        for stage in STAGES[:STAGES.index(through) + 1]:
            record = state['stages'].get(stage, {})
            if record.get('status') == 'skipped' and record.get('user_quote'):
                continue
            if record.get('status') != 'complete':
                blockers.append(f'{stage}: not completed or explicitly skipped')
                continue
            for artifact in record.get('artifacts', []):
                path = Path(artifact['path'])
                if not path.is_file() or digest(path) != artifact['sha256']:
                    blockers.append(f'{stage}: missing or changed evidence {path}')
        return blockers

    def library_evidence(self, report):
        path = Path(report)
        if not path.is_absolute():
            path = self.root / path
        data = json.loads(path.read_text())
        parts = data.get('components', [])
        if not parts:
            raise ValueError('Library report requires a non-empty components array')
        paths = [str(path)]
        refs = set()
        for part in parts:
            ref = part.get('reference')
            if not ref or ref in refs:
                raise ValueError('Library report needs unique component references')
            refs.add(ref)
            if not all(part.get(k) for k in ('mpn', 'package', 'symbol_id', 'footprint_id')):
                raise ValueError(f'{ref}: exact part/package and symbol/footprint IDs are required')
            if part.get('pin_map_verified') is not True:
                raise ValueError(f'{ref}: pin-to-pad mapping has not been reviewed')
            paths.extend([part['symbol_file'], part['footprint_file']])
        return paths

    def update(self, action, stage, note, paths=(), user_quote='', library_report=''):
        state = self.read()
        if stage not in STAGES or not note.strip():
            raise ValueError('A valid stage and a substantive note are required')
        index = STAGES.index(stage)
        if action == 'complete':
            if stage == 'routing' and not state.get('routing_approval'):
                raise ValueError('Routing completion requires recorded routing approval')
            blockers = self.check(state, STAGES[index - 1]) if index else []
            if blockers:
                raise ValueError('; '.join(blockers))
            extra = self.library_evidence(library_report) if stage == 'libraries' else []
            artifacts = self.evidence([*paths, *extra])
            suffix = {'schematic': '.kicad_sch', 'placement': '.kicad_pcb', 'routing': '.kicad_pcb'}.get(stage)
            if suffix and not any(a['path'].endswith(suffix) for a in artifacts):
                raise ValueError(f'{stage} requires its native {suffix} artifact')
            record = dict(status='complete', note=note, artifacts=artifacts)
        elif action == 'skip':
            if not user_quote.strip():
                raise ValueError('Skipping requires the actual explicit user instruction in user_quote')
            record = dict(status='skipped', note=note, user_quote=user_quote, artifacts=[])
        else:
            raise ValueError('Unsupported stage action')
        state['history'].append({'action': action, 'stage': stage, 'record': record})
        state['stages'][stage] = record
        for downstream in STAGES[index + 1:]:
            state['stages'].pop(downstream, None)
        state['routing_approval'] = None
        atomic_json(self.path, state)
        return state

    def approve_routing(self, quote):
        state = self.read()
        if not quote.strip():
            raise ValueError('Routing approval requires the actual explicit user instruction')
        blockers = self.check(state, 'placement')
        if blockers:
            raise ValueError('; '.join(blockers))
        state['routing_approval'] = {'user_quote': quote}
        state['history'].append({'action': 'approve_routing', 'user_quote': quote})
        atomic_json(self.path, state)
        return state
