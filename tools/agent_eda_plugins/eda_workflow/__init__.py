"""BoltzPCB's workflow tool and generation gates, through the public plugin API."""
from __future__ import annotations

import hashlib
import json
from pathlib import Path

from hermes_constants import get_hermes_home
from .state import STAGES, TARGETS, Workflow, atomic_json


def _binding(session_id):
    if not session_id:
        raise ValueError('A session ID is required to bind the circuit project')
    key = hashlib.sha256(str(session_id).encode()).hexdigest()
    return get_hermes_home() / 'cache' / 'eda-workflow-sessions' / f'{key}.json'


def workflow_tool(args, session_id=None, **kwargs):
    try:
        flow = Workflow(args['project_dir'])
        with flow.locked():
            action = args['action']
            if action == 'init':
                state = flow.initialize(args.get('deliverable', 'pcb'))
            elif action == 'status':
                state = flow.read()
            elif action == 'approve_routing':
                state = flow.approve_routing(args.get('user_quote', ''))
            else:
                state = flow.update(action, args.get('stage', ''), args.get('note', ''),
                                    args.get('artifacts', []), args.get('user_quote', ''),
                                    args.get('library_report', ''))
            if session_id:
                atomic_json(_binding(session_id), {'project_dir': str(flow.root)})
            target = STAGES[TARGETS[state['deliverable']]]
            return json.dumps({'success': True, 'state_file': str(flow.path), 'state': state,
                               'remaining': flow.check(state, target)})
    except (OSError, ValueError, KeyError, TypeError) as exc:
        return json.dumps({'success': False, 'error': str(exc)})


def generation_gate(tool_name, args, next_call, session_id=None, **kwargs):
    target = None
    if tool_name == 'kicad_schematic_generate':
        target = 'schematic'
    elif tool_name == 'pcb_workflow':
        target = {'place': 'placement', 'route': 'routing'}.get(args.get('stage'))
    if target is None:
        return next_call(args)
    try:
        binding = json.loads(_binding(session_id).read_text())
        flow = Workflow(binding['project_dir'])
        with flow.locked():
            state = flow.read()
            if STAGES.index(target) > TARGETS[state['deliverable']]:
                raise ValueError('This stage exceeds the requested deliverable; update the scope explicitly')
            previous = STAGES[STAGES.index(target) - 1]
            blockers = flow.check(state, previous)
            if blockers:
                raise ValueError('; '.join(blockers))
            if target == 'schematic':
                input_path = Path(args['script_path']).resolve()
            else:
                input_path = Path(args['arguments'][0])
                if not input_path.is_absolute():
                    raise ValueError('PCB input paths must be absolute')
                input_path = input_path.resolve()
            if not input_path.exists() or not input_path.is_relative_to(flow.root):
                raise ValueError('Generation input must exist inside the bound circuit project')
            if target == 'routing':
                if not state.get('routing_approval') or args.get('routing_approved') is not True:
                    raise ValueError('Review placement and record explicit routing approval first')
                placement = state['stages']['placement']
                if placement['status'] == 'complete' and str(input_path) not in {
                        item['path'] for item in placement['artifacts']}:
                    raise ValueError('Route the exact reviewed placement artifact')
            # A retry/regeneration invalidates downstream sign-offs before execution.
            for stage in STAGES[STAGES.index(target):]:
                state['stages'].pop(stage, None)
            if target != 'routing':
                state['routing_approval'] = None
            state['history'].append({'action': 'tool_started', 'stage': target, 'tool': tool_name})
            atomic_json(flow.path, state)
    except Exception as exc:
        # Middleware exceptions otherwise fail open in core; return a tool error instead.
        return json.dumps({'success': False, 'error': f'EDA workflow prerequisite: {exc}',
                           'next_step': 'Use eda_workflow to initialize/read the project and complete prerequisites, '
                                        'or record a step the user explicitly asked to skip.'})
    return next_call(args)


SCHEMA = {
    'name': 'eda_workflow',
    'description': 'Track a circuit project, artifact evidence, explicit skipped checks, and routing approval.',
    'parameters': {
        'type': 'object', 'additionalProperties': False,
        'properties': {
            'action': {'type': 'string', 'enum': ['init', 'status', 'complete', 'skip', 'approve_routing']},
            'project_dir': {'type': 'string', 'description': 'Existing absolute circuit-project directory.'},
            'deliverable': {'type': 'string', 'enum': list(TARGETS)},
            'stage': {'type': 'string', 'enum': list(STAGES)},
            'note': {'type': 'string', 'description': 'Evidence summary or consequences of skipping.'},
            'artifacts': {'type': 'array', 'items': {'type': 'string'}},
            'library_report': {'type': 'string', 'description': 'Reviewed component-to-library mapping JSON for the libraries stage.'},
            'user_quote': {'type': 'string', 'description': 'Actual user instruction authorizing a skip or routing; never invent consent.'},
        },
        'required': ['action', 'project_dir'],
    },
}


def register(ctx):
    ctx.register_tool(name='eda_workflow', toolset='eda_workflow', schema=SCHEMA,
                      handler=workflow_tool, description=SCHEMA['description'], emoji='▦')
    ctx.register_system_prompt_section(
        'boltzpcb.eda-workflow',
        'For circuit-design deliverables follow the auto-loaded eda-design-workflow guidance. '
        'Use BoltzPCB EDA skills and native tools where appropriate; the recommended sequence '
        'and evidence practices do not gate direct calls to other tools. '
        'This protocol does not turn discussion or standalone component-library requests into a full PCB project.')
