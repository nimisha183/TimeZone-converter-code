/**
 * Popup Script for Time Zone Converter Chrome Extension
 * Handles the popup interface and quick conversion functionality
 */

// DOM elements
let elements = {};

/**
 * Initialize popup when DOM is loaded
 */
document.addEventListener('DOMContentLoaded', function() {
    initializeElements();
    updateCurrentTime();
    loadStatistics();
    setupEventListeners();
    
    // Update time every second
    setInterval(updateCurrentTime, 1000);
});

/**
 * Initialize DOM element references
 */
function initializeElements() {
    elements = {
        dateTimeInput: document.getElementById('dateTimeInput'),
        convertBtn: document.getElementById('convertBtn'),
        result: document.getElementById('result'),
        currentTime: document.getElementById('currentTime'),
        detectedCount: document.getElementById('detectedCount'),
        convertedCount: document.getElementById('convertedCount'),
        accuracy: document.getElementById('accuracy')
    };
}

/**
 * Setup event listeners
 */
function setupEventListeners() {
    // Convert button click
    elements.convertBtn.addEventListener('click', handleConversion);
    
    // Enter key in input field
    elements.dateTimeInput.addEventListener('keypress', function(e) {
        if (e.key === 'Enter') {
            handleConversion();
        }
    });
    
    // Clear result when input changes
    elements.dateTimeInput.addEventListener('input', function() {
        elements.result.innerHTML = '';
    });
}

/**
 * Handle time conversion from popup input
 */
function handleConversion() {
    const inputText = elements.dateTimeInput.value.trim();
    
    if (!inputText) {
        showResult('Please enter a date/time to convert.', 'error');
        return;
    }
    
    try {
        const result = parseAndConvertToIST(inputText);
        
        if (result.success) {
            showResult(`
                <div style="color: #4ade80; font-weight: 600; margin-bottom: 8px;">✓ Successfully Converted</div>
                <div style="font-size: 13px; line-height: 1.4;">
                    <strong>IST:</strong> ${result.istTime}<br>
                    <strong>From:</strong> ${result.detectedTimezone || 'Local timezone'}
                </div>
            `, 'success');
            
            // Update statistics
            incrementConvertedCount();
        } else {
            showResult(`
                <div style="color: #f87171; font-weight: 600; margin-bottom: 8px;">✗ Conversion Failed</div>
                <div style="font-size: 12px; opacity: 0.8;">${result.error}</div>
            `, 'error');
        }
    } catch (error) {
        showResult(`
            <div style="color: #f87171; font-weight: 600; margin-bottom: 8px;">✗ Error</div>
            <div style="font-size: 12px; opacity: 0.8;">${error.message}</div>
        `, 'error');
    }
}

/**
 * Show conversion result
 * @param {string} html - HTML content to show
 * @param {string} type - Result type (success, error)
 */
function showResult(html, type) {
    elements.result.innerHTML = `
        <div style="
            margin-top: 10px;
            padding: 10px;
            border-radius: 6px;
            background: rgba(255, 255, 255, 0.1);
            border-left: 3px solid ${type === 'success' ? '#4ade80' : '#f87171'};
            font-size: 12px;
        ">
            ${html}
        </div>
    `;
}

/**
 * Update current IST time display
 */
function updateCurrentTime() {
    if (typeof moment === 'undefined') {
        elements.currentTime.textContent = 'Loading...';
        return;
    }
    
    const now = moment.tz('Asia/Kolkata');
    elements.currentTime.textContent = now.format('dddd, MMMM D, YYYY h:mm:ss A');
}

/**
 * Load and display statistics
 */
async function loadStatistics() {
    try {
        const stats = await getStoredStatistics();
        elements.detectedCount.textContent = stats.detected || 0;
        elements.convertedCount.textContent = stats.converted || 0;
        
        // Calculate accuracy (simplified)
        const accuracy = stats.converted > 0 ? 
            Math.round((stats.converted / (stats.converted + (stats.failed || 0))) * 100) : 
            100;
        elements.accuracy.textContent = accuracy + '%';
    } catch (error) {
        console.error('Error loading statistics:', error);
    }
}

/**
 * Get stored statistics from Chrome storage
 * @returns {Promise<Object>} Statistics object
 */
function getStoredStatistics() {
    return new Promise((resolve) => {
        if (chrome.storage && chrome.storage.local) {
            chrome.storage.local.get(['timeConverterStats'], (result) => {
                resolve(result.timeConverterStats || {});
            });
        } else {
            // Fallback to localStorage for testing
            const stats = localStorage.getItem('timeConverterStats');
            resolve(stats ? JSON.parse(stats) : {});
        }
    });
}

/**
 * Save statistics to Chrome storage
 * @param {Object} stats - Statistics to save
 */
function saveStatistics(stats) {
    if (chrome.storage && chrome.storage.local) {
        chrome.storage.local.set({ timeConverterStats: stats });
    } else {
        // Fallback to localStorage
        localStorage.setItem('timeConverterStats', JSON.stringify(stats));
    }
}

/**
 * Increment converted count in statistics
 */
async function incrementConvertedCount() {
    const stats = await getStoredStatistics();
    stats.converted = (stats.converted || 0) + 1;
    saveStatistics(stats);
    loadStatistics(); // Refresh display
}

/**
 * Parse and convert date/time to IST (same logic as content script)
 * @param {string} text - Text containing date/time
 * @returns {Object} Conversion result
 */
function parseAndConvertToIST(text) {
  try {
    console.log('Parsing text:', text);
    
    let parsedDate;
    let detectedTimezone = null;
    let isTimeRange = false;
    
    // Common timezone abbreviations mapping
    const TIMEZONE_MAP = {
      'UTC': 'UTC',
      'GMT': 'GMT',
      'PST': 'America/Los_Angeles',
      'PDT': 'America/Los_Angeles', 
      'EST': 'America/New_York',
      'EDT': 'America/New_York',
      'CST': 'America/Chicago',
      'CDT': 'America/Chicago',
      'MST': 'America/Denver',
      'MDT': 'America/Denver',
      'BST': 'Europe/London',
      'IST': 'Asia/Kolkata',
      'PT': 'America/Los_Angeles',
      'ET': 'America/New_York',
      'CT': 'America/Chicago',
      'MT': 'America/Denver'
    };
    
    // Check for time ranges first
    const timeRangeMatch = text.match(/(\d{1,2}:\d{2}\s*(?:AM|PM|am|pm))\s*-\s*(\d{1,2}:\d{2}\s*(?:AM|PM|am|pm))/i);
    if (timeRangeMatch) {
      isTimeRange = true;
      console.log('Detected time range:', timeRangeMatch[1], 'to', timeRangeMatch[2]);
    }
    
    // Extract timezone from text - improved detection
    const timezoneMatch = text.match(/\(([^)]*(?:UTC|GMT|PST|EST|CST|MST|PDT|EDT|CDT|MDT|IST|BST|Pacific|Eastern|Central|Mountain)[^)]*)\)|(?:UTC|GMT|PST|EST|CST|MST|PDT|EDT|CDT|MDT|IST|BST)(?:\s*[+-]\d{1,2}:?\d{2})?/i);
    
    if (timezoneMatch) {
      const timezoneText = timezoneMatch[1] || timezoneMatch[0];
      console.log('Timezone text found:', timezoneText);
      
      // Enhanced timezone extraction
      const upperText = timezoneText.toUpperCase();
      
      if (upperText.includes('PACIFIC TIME') || upperText.includes('PACIFIC')) {
        detectedTimezone = 'PDT';
      } else if (upperText.includes('EASTERN TIME') || upperText.includes('EASTERN')) {
        detectedTimezone = 'EDT';
      } else if (upperText.includes('CENTRAL TIME') || upperText.includes('CENTRAL')) {
        detectedTimezone = 'CDT';
      } else if (upperText.includes('MOUNTAIN TIME') || upperText.includes('MOUNTAIN')) {
        detectedTimezone = 'MDT';
      } else {
        // Check for direct abbreviations
        for (const [abbr] of Object.entries(TIMEZONE_MAP)) {
          if (upperText.includes(abbr)) {
            detectedTimezone = abbr;
            break;
          }
        }
        
        // Check for UTC offset
        const offsetMatch = timezoneText.match(/UTC\s*([+-]\d{1,2}:?\d{2})/i);
        if (offsetMatch) {
          const offset = offsetMatch[1];
          const offsetMap = {
            '-08:00': 'PST', '-07:00': 'PDT', '-06:00': 'CST', 
            '-05:00': 'EST', '-04:00': 'EDT', '+00:00': 'UTC', '+05:30': 'IST'
          };
          detectedTimezone = offsetMap[offset] || 'UTC';
        }
      }
      
      console.log('Extracted timezone:', detectedTimezone);
    }
    
    // Parse the date part
    let dateText = '';
    let timeText = '';
    
    // Match full date patterns like "Tuesday, September 2, 2025"
    const fullDateMatch = text.match(/((?:Monday|Tuesday|Wednesday|Thursday|Friday|Saturday|Sunday),?\s+)?([A-Za-z]+)\s+(\d{1,2}),?\s+(\d{4})/i);
    if (fullDateMatch) {
      const monthName = fullDateMatch[2];
      const day = fullDateMatch[3];
      const year = fullDateMatch[4];
      dateText = `${monthName} ${day}, ${year}`;
      console.log('Parsed date:', dateText);
    }
    
    // Extract time part
    if (isTimeRange) {
      timeText = timeRangeMatch[1]; // Use start time for parsing
    } else {
      const timeMatch = text.match(/\d{1,2}:\d{2}\s*(?:AM|PM|am|pm)?/i);
      if (timeMatch) {
        timeText = timeMatch[0];
      }
    }
    
    // Combine date and time
    let fullDateTime = '';
    if (dateText && timeText) {
      fullDateTime = `${dateText} ${timeText}`;
    } else if (dateText) {
      fullDateTime = dateText;
    } else if (timeText) {
      fullDateTime = `${moment().format('MMMM D, YYYY')} ${timeText}`;
    } else {
      fullDateTime = text.replace(/\([^)]*\)/g, '').trim();
    }
    
    console.log('Full date time to parse:', fullDateTime);
    
    // Parse with moment.js
    if (detectedTimezone && TIMEZONE_MAP[detectedTimezone]) {
      const timezoneName = TIMEZONE_MAP[detectedTimezone];
      console.log('Using timezone:', timezoneName);
      parsedDate = moment.tz(fullDateTime, [
        'MMMM D, YYYY h:mm A',
        'MMMM D, YYYY h:mm a',
        'dddd, MMMM D, YYYY h:mm A',
        'dddd, MMMM D, YYYY h:mm a'
      ], timezoneName);
    } else {
      parsedDate = moment(fullDateTime, [
        'MMMM D, YYYY h:mm A',
        'MMMM D, YYYY h:mm a',
        'dddd, MMMM D, YYYY h:mm A',
        'dddd, MMMM D, YYYY h:mm a'
      ]);
    }
    
    console.log('Parsed moment:', parsedDate.toString(), 'Valid:', parsedDate.isValid());
    
    if (!parsedDate.isValid()) {
      return {
        success: false,
        error: `Could not parse the date/time format. Tried to parse: "${fullDateTime}"`
      };
    }
    
    // Convert to IST
    const istTime = parsedDate.clone().tz('Asia/Kolkata');
    
    let resultText = '';
    if (isTimeRange && timeRangeMatch) {
      // Handle time ranges
      const startTimeStr = timeRangeMatch[1];
      const endTimeStr = timeRangeMatch[2];
      
      const startDateTime = dateText ? `${dateText} ${startTimeStr}` : `${moment().format('MMMM D, YYYY')} ${startTimeStr}`;
      const endDateTime = dateText ? `${dateText} ${endTimeStr}` : `${moment().format('MMMM D, YYYY')} ${endTimeStr}`;
      
      let startParsed, endParsed;
      if (detectedTimezone && TIMEZONE_MAP[detectedTimezone]) {
        startParsed = moment.tz(startDateTime, 'MMMM D, YYYY h:mm A', TIMEZONE_MAP[detectedTimezone]);
        endParsed = moment.tz(endDateTime, 'MMMM D, YYYY h:mm A', TIMEZONE_MAP[detectedTimezone]);
      } else {
        startParsed = moment(startDateTime, 'MMMM D, YYYY h:mm A');
        endParsed = moment(endDateTime, 'MMMM D, YYYY h:mm A');
      }
      
      const startIST = startParsed.tz('Asia/Kolkata');
      const endIST = endParsed.tz('Asia/Kolkata');
      
      resultText = `${startIST.format('dddd, MMMM D, YYYY h:mm A')} - ${endIST.format('h:mm A [IST]')}`;
    } else {
      resultText = istTime.format('dddd, MMMM D, YYYY h:mm:ss A [IST]');
    }
    
    return {
      success: true,
      istTime: resultText,
      detectedTimezone: detectedTimezone,
      originalMoment: parsedDate,
      istMoment: istTime
    };
    
  } catch (error) {
    console.error('Error in parseAndConvertToIST:', error);
    return {
      success: false,
      error: error.message
    };
  }
}