# junta o modo zumbi num arquivo só (js3d/zumbi.js)
cd /home/claude/zumbi_src && ln -sfn /home/claude/germine_ro/js3d /tmp/js3d_l
L=""; for f in regiao kit gente oficinas cabine; do L="$L --external:./$f.js"; done
/home/claude/oficina/node_modules/.bin/esbuild tela.js --bundle --format=esm --minify-whitespace --external:three $L --banner:js='// 🧟 Últimos Dias, o modo zumbi à parte. Fontes em fonte/zumbi/ — criado por Diorge Terra' --charset=utf8 --outfile=/home/claude/germine_ro/js3d/zumbi.js
mkdir -p /home/claude/germine/fonte/zumbi && cp *.js *.py monta.sh /home/claude/blender/zumbi.py /home/claude/germine/fonte/zumbi/
