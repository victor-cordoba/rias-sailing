#!/bin/bash
# hoja.sh CARPETA SALIDA.jpg toma... : una fila por toma con sus fotogramas
d=$1;out=$2;shift 2;ins="";fc="";lay="";i=0;r=0
for n in "$@"; do c=0; for f in $(ls $d/$n/*.jpg); do ins="$ins -i $f"; fc="$fc[$i]scale=400:225[v$i];"; lay="$lay$((c*400))_$((r*225))|"; i=$((i+1)); c=$((c+1)); done; r=$((r+1)); done
for ((j=0;j<i;j++)); do fc="$fc[v$j]"; done
ffmpeg -v error -y $ins -filter_complex "${fc}xstack=inputs=$i:fill=black:layout=${lay%|}" -q:v 4 $out
