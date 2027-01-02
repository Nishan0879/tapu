#!/bin/sh
# Builds edge/OrlaEdge.exe, the touchpad part of Orla, on any system. First: pip install ziglang
cd "$(dirname "$0")" || exit 1
PY=${PYTHON:-python3}; V=$(sed -n 's/^  "version": "\(.*\)",/\1/p' ../package.json)
printf '#pragma once\n#define ORLA_VER L"%s"\n#define ORLA_VER_A "%s"\n#define ORLA_VER_N %s,0\n' "$V" "$V" "$(echo "$V" | tr . ,)" > version.h
$PY -m ziglang rc app.rc app.res && $PY -m ziglang c++ -target x86_64-windows-gnu -std=c++17 -O2 -s -fno-exceptions -fno-rtti -municode -Wl,--subsystem,windows -Wall -Wno-missing-braces -o OrlaEdge.exe main.cpp app.res -lgdiplus -lhid -lcomctl32 -lole32 -loleaut32 -lgdi32 -luser32 -lshell32 -ladvapi32
