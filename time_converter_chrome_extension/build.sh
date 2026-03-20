#!/bin/bash

# Chrome Extension Build Script for Time Zone Converter
# This script prepares the extension for Chrome Web Store submission

echo "🚀 Building Time Zone Converter Chrome Extension..."

# Create build directory
BUILD_DIR="time-converter-build"
rm -rf "$BUILD_DIR"
mkdir "$BUILD_DIR"

echo "📁 Creating build directory: $BUILD_DIR"

# Copy essential files
cp manifest.json "$BUILD_DIR/"
cp content-script.js "$BUILD_DIR/"
cp background.js "$BUILD_DIR/"
cp popup.html "$BUILD_DIR/"
cp popup.js "$BUILD_DIR/"
cp README.md "$BUILD_DIR/"

echo "📄 Copied core files"

# Copy icons directory
cp -r icons "$BUILD_DIR/"
echo "🎨 Copied icons"

# Copy libs directory
cp -r libs "$BUILD_DIR/"
echo "📚 Copied libraries"

# Remove SVG icons (keep only PNG)
rm -f "$BUILD_DIR/icons/"*.svg
echo "🗑️  Removed SVG icons (keeping PNG only)"

# Remove development/test files
rm -f "$BUILD_DIR/"*test*.html
rm -f "$BUILD_DIR/"*debug*.html
rm -f "$BUILD_DIR/"*preview*.html
rm -f "$BUILD_DIR/create_icons.py"

echo "🧹 Cleaned up development files"

# Create ZIP file for Chrome Web Store
cd "$BUILD_DIR"
zip -r "../time-converter-extension.zip" ./*
cd ..

echo "📦 Created ZIP file: time-converter-extension.zip"

# Display build summary
echo ""
echo "✅ Build Complete!"
echo "📋 Build Summary:"
echo "   • Extension files: $BUILD_DIR/"
echo "   • ZIP package: time-converter-extension.zip"
echo "   • Ready for Chrome Web Store submission"
echo ""
echo "📏 File sizes:"
du -sh "$BUILD_DIR"
du -sh time-converter-extension.zip

echo ""
echo "🎯 Next Steps:"
echo "   1. Test the extension from $BUILD_DIR/"
echo "   2. Upload time-converter-extension.zip to Chrome Web Store"
echo "   3. Follow the publishing guide in PUBLISHING_GUIDE.md"
