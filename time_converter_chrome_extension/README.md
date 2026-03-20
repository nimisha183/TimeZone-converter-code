# Time Zone Converter Chrome Extension

A powerful Chrome extension that automatically detects and highlights date/time text on web pages, allowing you to quickly convert them to Indian Standard Time (IST).

## Features

- **Automatic Detection**: Scans web pages for 15+ different date/time formats
- **Visual Highlighting**: Highlights detected date/time text with attractive styling
- **Context Menu Integration**: Right-click any selected text to convert to IST
- **Natural Language Support**: Understands "today", "tomorrow", "yesterday"
- **Multiple Timezone Recognition**: Supports PST, EST, UTC, GMT, and more
- **Real-time Conversion**: Instant conversion with detailed timezone information
- **Popup Interface**: Quick conversion tool with current IST time
- **Statistics Tracking**: Tracks conversion accuracy and usage

## Supported Date/Time Formats

- **Full dates**: "Tuesday, September 2, 2025 12:00 PM PST"
- **Time ranges**: "12:00 PM - 1:00 PM (Pacific Time UTC -07:00)"
- **ISO formats**: "2025-09-02T12:00:00Z"
- **US formats**: "09/02/2025 12:00 PM"
- **European formats**: "02.09.2025 12:00"
- **Natural language**: "today at 3:00 PM", "tomorrow at noon"
- **Timezone abbreviations**: "3:00 PM PST", "15:00 UTC"

## Installation

### For Arc Browser (Chromium-based)

1. **Download the Extension**
   - Clone or download this repository to your local machine
   - Note the path where you saved the folder

2. **Enable Developer Mode**
   - Open Arc browser
   - Go to `arc://extensions/` (or Settings > Extensions)
   - Toggle "Developer mode" in the top right corner

3. **Load the Extension**
   - Click "Load unpacked" button
   - Navigate to and select the `time_converter_chrome_extension` folder
   - The extension should now appear in your extensions list

4. **Pin the Extension** (Optional)
   - Click on the extension icon in the toolbar
   - Click the pin icon to keep it visible

### For Other Chromium Browsers

The same steps apply for:
- Google Chrome: `chrome://extensions/`
- Microsoft Edge: `edge://extensions/`
- Brave: `brave://extensions/`

## Usage

### Automatic Highlighting

1. **Browse any website** - The extension automatically scans pages for date/time text
2. **Look for highlighted text** - Date/time text will be highlighted in green
3. **Click highlighted text** - Instantly convert to IST with an alert popup
4. **Hover for preview** - See conversion hint in tooltip

### Context Menu Conversion

1. **Select any text** containing date/time information
2. **Right-click** on the selection
3. **Choose "Convert to IST"** from the context menu
4. **View the result** in an alert popup

### Popup Interface

1. **Click the extension icon** in the toolbar
2. **Enter date/time text** in the input field
3. **Click "Convert to IST"** button
4. **View current IST time** and conversion statistics

## Example Conversions

```
Input: "Tuesday, September 2, 2025 12:00 PM PST"
Output: "Tuesday, September 2, 2025 12:30:00 AM IST"

Input: "2025-09-02T15:00:00Z"
Output: "Tuesday, September 2, 2025 8:30:00 PM IST"

Input: "today at 3:00 PM EST"
Output: "Wednesday, August 27, 2025 1:30:00 AM IST"
```

## Timezone Support

The extension recognizes these timezone abbreviations:
- **UTC/GMT**: Coordinated Universal Time
- **PST/PDT**: Pacific Standard/Daylight Time
- **EST/EDT**: Eastern Standard/Daylight Time
- **CST/CDT**: Central Standard/Daylight Time
- **MST/MDT**: Mountain Standard/Daylight Time
- **BST**: British Summer Time
- **IST**: Indian Standard Time

## File Structure

```
time_converter_chrome_extension/
├── manifest.json              # Extension configuration
├── background.js              # Service worker for context menus
├── content-script.js          # Main functionality for page scanning
├── popup.html                 # Popup interface
├── popup.js                   # Popup functionality
├── styles.css                 # Styling for highlighted text
├── libs/
│   ├── moment.min.js          # Date/time parsing library
│   └── moment-timezone.min.js # Timezone conversion library
├── icons/
│   ├── icon16.svg             # 16x16 icon
│   ├── icon48.svg             # 48x48 icon
│   └── icon128.svg            # 128x128 icon
└── README.md                  # This file
```

## Technical Details

- **Manifest Version**: 3 (latest Chrome extension standard)
- **Permissions**: `activeTab`, `contextMenus`, `storage`
- **Libraries**: Moment.js and Moment Timezone for accurate parsing
- **Compatibility**: All Chromium-based browsers
- **Performance**: Debounced scanning for dynamic content

## Troubleshooting

### Extension Not Working

1. **Check Developer Mode**: Ensure developer mode is enabled
2. **Reload Extension**: Go to extensions page and click reload
3. **Check Console**: Open browser console for error messages
4. **Refresh Pages**: Reload web pages after installing

### Date/Time Not Detected

1. **Check Format**: Ensure the text matches supported formats
2. **Clear Selection**: Try selecting more context around the date/time
3. **Use Context Menu**: Right-click and manually convert
4. **Check Browser Console**: Look for parsing errors

### Popup Not Opening

1. **Click Extension Icon**: Make sure you're clicking the correct icon
2. **Check Permissions**: Verify extension has necessary permissions
3. **Reload Extension**: Disable and re-enable the extension

## Contributing

Feel free to contribute to this project by:
- Reporting bugs
- Suggesting new features
- Adding more date/time formats
- Improving the UI/UX
- Adding more timezone support

## License

This project is open source and available under the MIT License.

## Changelog

### Version 1.0.0
- Initial release
- Support for 15+ date/time formats
- Context menu integration
- Popup interface
- Automatic page scanning
- IST conversion
- Statistics tracking
