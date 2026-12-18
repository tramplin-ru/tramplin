#!/bin/sh
# Ставит новую метку версии на style.css и *.js во всех страницах, чтобы браузеры не брали старый кэш.
V=$(date -u +%Y%m%d%H%M)
for f in *.html; do
  sed -i -E "s#(href=\"style\.css)(\?v=[0-9]+)?\"#\1?v=$V\"#; s#(src=\"[a-z]+\.js)(\?v=[0-9]+)?\"#\1?v=$V\"#g" "$f"
done
sed -i -E "s#const CACHE = \"tramplin-[^\"]*\"#const CACHE = \"tramplin-$V\"#" sw.js
echo "версия $V"
