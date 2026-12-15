"""Read the topic manifest (assets/js/topics.js) from Python.

Topic ids never change; numbers and file names do (tools/renumber.py). Tools
that need a topic's file should look it up by id here instead of hard-coding
a file stem, so a renumber cannot break them.

    from topicmap import manifest, file_for, id_of
    manifest()          -> [{'id', 'num', 'title', 'short', 'file', 'group'}, ...] in reading order
    file_for('xgb')     -> pathlib.Path('topics/22-xgboost.html')  (absolute)
    id_of(path_or_src)  -> 'xgb'  (from the root  id="sec-<id>")
"""
import pathlib, re

ROOT = pathlib.Path(__file__).resolve().parent.parent
TOPICS_JS = ROOT / 'assets' / 'js' / 'topics.js'

_ENTRY = re.compile(
    r"\{ id: '(?P<id>\w+)', num: '(?P<num>\d+)', title: '(?P<title>(?:[^'\\]|\\.)*)',"
    r".*?short: '(?P<short>(?:[^'\\]|\\.)*)',\s*file: '(?P<file>[^']+)'", re.S)
_GROUP = re.compile(r"\n  \{\n    id: '(\w+)'")
_SEC = re.compile(r'<section class="section" id="sec-([\w-]+)"')


def manifest(src=None):
    src = TOPICS_JS.read_text() if src is None else src
    groups = [(m.start(), m.group(1)) for m in _GROUP.finditer(src)]
    out = []
    for m in _ENTRY.finditer(src):
        g = [gid for (pos, gid) in groups if pos < m.start()]
        d = m.groupdict()
        d['group'] = g[-1] if g else None
        out.append(d)
    return out


def file_for(topic_id):
    for t in manifest():
        if t['id'] == topic_id:
            return ROOT / t['file']
    raise KeyError(f'no topic with id {topic_id!r} in topics.js')


def id_of(path_or_src):
    s = path_or_src
    if isinstance(s, pathlib.Path) or (isinstance(s, str) and s.endswith('.html') and '\n' not in s):
        s = pathlib.Path(s).read_text()
    m = _SEC.search(s)
    return m.group(1) if m else None
