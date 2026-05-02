#!/bin/bash
# Overlay custom Android files onto Capacitor-generated project
# Run after: npx cap add android

set -e

CUSTOM="android-custom"
TARGET="android/app/src/main"

if [ ! -d "$CUSTOM" ]; then
  echo "❌ android-custom/ directory not found"
  exit 1
fi

if [ ! -d "$TARGET" ]; then
  echo "❌ android/ project not found. Run 'npm run android:init' first."
  exit 1
fi

echo "📦 Overlaying custom Android files..."

# Manifest
cp "$CUSTOM/AndroidManifest.xml" "$TARGET/AndroidManifest.xml"
echo "  ✅ AndroidManifest.xml"

# Kotlin sources
mkdir -p "$TARGET/java/com/agentswitch/app"
cp "$CUSTOM/app/src/main/java/com/agentswitch/app/"*.kt "$TARGET/java/com/agentswitch/app/"
echo "  ✅ Kotlin sources (MainActivity + Plugin + AccessibilityService)"

# XML configs
mkdir -p "$TARGET/res/xml"
cp "$CUSTOM/app/src/main/res/xml/"*.xml "$TARGET/res/xml/"
echo "  ✅ XML configs"

# Strings
cp "$CUSTOM/app/src/main/res/values/strings.xml" "$TARGET/res/values/"
echo "  ✅ strings.xml"

echo ""
echo "🎉 Custom files overlaid successfully!"
echo "   Next: npm run android:sync"
