"""Small standalone reader for KiCad S-expression files."""

from __future__ import annotations

import json


def tokenize(text: str) -> list[str]:
    tokens: list[str] = []
    i = 0
    while i < len(text):
        char = text[i]
        if char.isspace():
            i += 1
        elif char == ";":
            newline = text.find("\n", i)
            i = len(text) if newline < 0 else newline + 1
        elif char in "()":
            tokens.append(char)
            i += 1
        elif char == '"':
            start = i
            i += 1
            escaped = False
            while i < len(text):
                current = text[i]
                if current == '"' and not escaped:
                    i += 1
                    break
                if current == "\\" and not escaped:
                    escaped = True
                else:
                    escaped = False
                i += 1
            else:
                raise ValueError("unterminated quoted string in S-expression")
            tokens.append(text[start:i])
        else:
            start = i
            while i < len(text) and not text[i].isspace() and text[i] not in "();":
                i += 1
            tokens.append(text[start:i])
    return tokens


def _atom(token: str) -> str:
    if token.startswith('"'):
        try:
            return str(json.loads(token))
        except json.JSONDecodeError:
            return token[1:-1].replace('\\"', '"').replace("\\\\", "\\")
    return token


def parse_many(text: str) -> list[list]:
    roots: list = []
    current = roots
    stack: list[list] = []
    for token in tokenize(text):
        if token == "(":
            node: list = []
            current.append(node)
            stack.append(current)
            current = node
        elif token == ")":
            if not stack:
                raise ValueError("unexpected ')' in S-expression")
            current = stack.pop()
        else:
            current.append(_atom(token))
    if stack:
        raise ValueError("unclosed '(' in S-expression")
    if not all(isinstance(root, list) for root in roots):
        raise ValueError("expected S-expression roots")
    return roots


def parse(text: str) -> list:
    roots = parse_many(text)
    if len(roots) != 1 or not isinstance(roots[0], list):
        raise ValueError("expected exactly one S-expression root")
    return roots[0]


def children(node: list, tag: str) -> list[list]:
    return [item for item in node if isinstance(item, list) and item and item[0] == tag]


def child(node: list, tag: str) -> list | None:
    return next(iter(children(node, tag)), None)


def value(node: list, tag: str, default: str = "") -> str:
    item = child(node, tag)
    return str(item[1]) if item is not None and len(item) > 1 else default
