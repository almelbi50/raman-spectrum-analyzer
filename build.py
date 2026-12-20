"""Inline src/core.js and src/app.js into src/app.html -> dist/raman-analyzer.html (one self-contained file)."""
import os
HERE = os.path.dirname(os.path.abspath(__file__))
rd = lambda p: open(os.path.join(HERE, 'src', p), encoding='utf-8').read()
html = rd('app.html')
for key, f in (('CORE', 'core.js'), ('APP', 'app.js')):
    html = html.replace('/*{{%s}}*/' % key, rd(f).replace('</script', '<\\/script'))
os.makedirs(os.path.join(HERE, 'dist'), exist_ok=True)
out = os.path.join(HERE, 'dist', 'raman-analyzer.html')
open(out, 'w', encoding='utf-8', newline='\n').write(html)
print(out, len(html) // 1024, 'KB')
