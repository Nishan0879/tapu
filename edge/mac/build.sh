#!/bin/sh
# Makes edge/mac/OrlaEdge.app, the trackpad part of Orla, on a Mac with the Xcode command line tools. One file for Apple chips and Intel.
set -e
cd "$(dirname "$0")"
A=OrlaEdge.app/Contents; rm -rf OrlaEdge.app; mkdir -p $A/MacOS $A/Resources
clang++ -std=c++17 -fobjc-arc -O2 -Wall -Wno-deprecated-declarations -arch arm64 -arch x86_64 -mmacosx-version-min=13.0 -framework Cocoa -framework Carbon -framework CoreAudio -framework AudioToolbox -framework QuartzCore -o $A/MacOS/OrlaEdge main.mm
cp Info.plist $A/Info.plist; cp ../../app/icon.icns $A/Resources/icon.icns
codesign --force --sign - OrlaEdge.app
