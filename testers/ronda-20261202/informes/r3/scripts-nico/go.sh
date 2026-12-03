#!/bin/bash
# uso: ./go.sh "y,m,d,h,mi" '[["p"]]' [offline]
cd "$(dirname "$0")"; ACC="$2" node run.mjs "$1" acc.mjs $3
