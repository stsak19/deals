#!/usr/bin/env python3
"""Γράφει στο index.html μια έκδοση που βγαίνει από το περιεχόμενο των αρχείων.
Τρέχει πριν από κάθε commit, για να μη δείχνουν οι browsers παλιά αρχεία από την cache."""
import hashlib, pathlib, re

root = pathlib.Path(__file__).resolve().parent.parent
page = root / 'index.html'
html = page.read_text(encoding='utf-8')
digest = hashlib.sha256(re.sub(r'(\?v=|data-version=")\w*', r'\1', html).encode())
for name in ['style.css', 'js/main.js', 'js/data.js', 'js/scene.js', 'js/stages.js']:
    digest.update((root / name).read_bytes())
version = digest.hexdigest()[:10]
page.write_text(re.sub(r'(\?v=|data-version=")\w*', rf'\g<1>{version}', html), encoding='utf-8')
print(version)
