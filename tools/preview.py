"""Validate the catalog and render a faithful local copy of the Pages template."""
from __future__ import annotations

import argparse
import base64
import json
import re
import shutil
from datetime import datetime, timezone
from pathlib import Path
from urllib.parse import urlparse

import yaml

ROOT = Path(__file__).resolve().parents[1]
ASSETS = ROOT / "assets"
OUTPUT = ROOT / "dist" / "llm-museum"
DATA = ROOT / "_data" / "museum.yml"


class StrictLoader(yaml.SafeLoader):
    """Reject duplicate keys instead of dropping an earlier value silently."""

    def construct_mapping(self, node, deep=False):
        keys = [self.construct_object(k, deep=deep) for k, _ in node.value]
        if len(keys) != len(set(keys)):
            raise ValueError(f"Repeated YAML field near {node.start_mark}")
        return super().construct_mapping(node, deep=deep)


def require(ok, problem):
    if not ok:
        raise ValueError(problem)


def validate(data):
    ids = set()
    demos = set(re.findall(r"case '([^']+)':", (ASSETS / 'experiments.js').read_text()))
    def fields(node, *names):
        for key in names:
            require(isinstance(node.get(key), str) and node[key].strip(),
                    f"Expected {key} in {node.get('name', 'museum')}")
    def register(node):
        fields(node, 'id', 'name')
        slug = node['id']
        require(re.fullmatch('[a-z][a-z0-9-]*', slug) and slug not in ids, f"Invalid or repeated ID {slug}")
        ids.add(slug)
    fields(data['museum'], 'name', 'introduction', 'motto')
    require(isinstance(data['museum']['about'], list), 'About should be a list')
    require(data['halls'], 'Please include a hall')
    for hall in data['halls']:
        register(hall)
        fields(hall,'image','alt','intro','color')
        require(re.fullmatch('#[a-fA-F0-9]{6}',hall['color']), 'Use a six-digit hex color')
        image = hall['image']
        require(re.fullmatch(r'[a-zA-Z0-9_-]+\.(webp|jpe?g|png)', image) and
                (ASSETS / 'halls' / image).is_file(), f"Missing or invalid artwork {image}")
        require(type(hall.get('forecast',False)) is bool, 'forecast must be a boolean')
        require(hall['exhibits'], f"Empty hall {hall['id']}")
        for exhibit in hall['exhibits']:
            register(exhibit)
            fields(exhibit, 'idea', 'change')
            if not hall.get('forecast'):
                require(isinstance(exhibit.get('year'), int) and 1000 <= exhibit['year'] <= 9999,
                        f"Enter the year for {exhibit['id']} as a four-digit number")
            for title, url in exhibit.get('papers', []):
                address = urlparse(url)
                require(title and address.scheme == 'https' and address.hostname, f"Check source {url}")
            demo = exhibit.get('demo')
            if demo:
                require(demo in demos, f'Unknown demo {demo}')
            if demo == 'flow':
                require(len(exhibit['views']) > 1, 'Provide at least two views')
                for v in exhibit['views']:
                    fields(v, 'label', 'note')
                    require(isinstance(v['steps'], list) and v['steps'], 'Flow diagram needs steps')
            if demo == 'reverse':
                fields(exhibit, 'sentence')
    print(f"Catalog OK · {len(data['halls'])} halls · {len(ids)-len(data['halls'])} exhibits")


def embed(html):
    """Create a one-file preview for use without a web server."""
    def uri(media, name):
        encoded = base64.b64encode((ASSETS / name).read_bytes()).decode()
        return f'data:{media};base64,{encoded}'

    css = (ASSETS / 'museum.css').read_text()
    for f in (ASSETS / 'fonts').glob('*.woff'):
        css = css.replace('fonts/' + f.name, uri('font/woff','fonts/' + f.name))
    html = re.sub(r'  <link rel="preload".*?\n', '', html)
    html = html.replace('<link rel="stylesheet" href="assets/museum.css">', '<style>'+css+'</style>')
    images = {f.name: uri('image/'+('jpeg' if f.suffix == '.jpg' else f.suffix[1:]), 'halls/'+f.name)
              for f in (ASSETS / 'halls').iterdir() if f.is_file()}
    scripts = ['const offlineImages = '+json.dumps(images)+';']
    for name in ['experiments','museum']:
        html = html.replace(f'<script defer src="assets/{name}.js"></script>', '')
        scripts.append((ASSETS / f'{name}.js').read_text()
                       .replace("'assets/halls/' + encodeURIComponent(file)", 'offlineImages[file]'))
    html = html.replace('</body>', '<script>\n'+'\n'.join(scripts)+'</script></body>')
    return html.replace('assets/seal.svg', uri('image/svg+xml','seal.svg'))


def main():
    cli = argparse.ArgumentParser(description=__doc__)
    cli.add_argument('--check', action='store_true', help='Validate only')
    cli.add_argument('--standalone',action='store_true',help='Also generate dist/LLM-Museum.html')
    args = cli.parse_args()
    data = yaml.load(DATA.read_text(), Loader=StrictLoader)
    validate(data)
    if args.check:
        return
    template = (ROOT / 'index.html').read_text().split('---\n', 2)[-1]
    built = datetime.now(timezone.utc).isoformat(timespec='seconds')
    template = template.replace('{{ site.time | date_to_xmlschema }}', built)
    payload = json.dumps(data, ensure_ascii=False).replace('<', r'\u003c')
    html, count = re.subn(r'\{\{ site\.data\.museum .*? \}\}', lambda _: payload, template)
    require(count == 1, 'Check the Jekyll data tag in index.html')
    OUTPUT.mkdir(parents=True, exist_ok=True)
    shutil.copytree(ASSETS, OUTPUT / 'assets', dirs_exist_ok=True)
    (OUTPUT / 'index.html').write_text(html)
    if args.standalone:
        (OUTPUT.parent / 'LLM-Museum.html').write_text(embed(html))


if __name__ == '__main__':
    main()
