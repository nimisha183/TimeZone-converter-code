/**
 * Content Script for Time Zone Converter Chrome Extension
 * Handles date/time detection and conversion to IST via context menu
 */

// Prevent multiple script loading
if (window.timeConverterLoaded) {
  console.log('Time converter script already loaded, skipping...');
  // Exit immediately if already loaded
} else {
window.timeConverterLoaded = true;

(function() {
  'use strict';

// Configuration
const CONFIG = {
  tooltipClass: 'time-converter-tooltip',
  debounceDelay: 500 // Will be updated based on site type
};

// Natural Language Date/Time Keywords and Patterns
const DATE_KEYWORDS = {
  days: ['monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday', 'sunday', 'mon', 'tue', 'wed', 'thu', 'fri', 'sat', 'sun'],
  months: ['january', 'february', 'march', 'april', 'may', 'june', 'july', 'august', 'september', 'october', 'november', 'december', 'jan', 'feb', 'mar', 'apr', 'may', 'jun', 'jul', 'aug', 'sep', 'sept', 'oct', 'nov', 'dec'],
  relative: ['today', 'tomorrow', 'yesterday', 'tonight', 'morning', 'afternoon', 'evening', 'night', 'noon', 'midnight'],
  modifiers: ['next', 'last', 'this', 'coming', 'past', 'previous', 'following'],
  timeWords: ['at', 'by', 'before', 'after', 'around', 'about', 'approximately', 'roughly'],
  timezones: ['pacific', 'eastern', 'central', 'mountain', 'atlantic', 'utc', 'gmt', 'pst', 'pdt', 'est', 'edt', 'cst', 'cdt', 'mst', 'mdt', 'ist', 'bst', 'time'],
  ordinals: ['1st', '2nd', '3rd', '4th', '5th', '6th', '7th', '8th', '9th', '10th', '11th', '12th', '13th', '14th', '15th', '16th', '17th', '18th', '19th', '20th', '21st', '22nd', '23rd', '24th', '25th', '26th', '27th', '28th', '29th', '30th', '31st'],
  contextWords: ['meeting', 'call', 'event', 'conference', 'appointment', 'deadline', 'due', 'scheduled', 'planned', 'session', 'webinar', 'interview']
};

/**
 * Intelligent natural language date/time detection
 * Uses semantic analysis instead of rigid regex patterns
 */
function findDateTimeInText(text) {
  const words = text.toLowerCase().split(/\s+/);
  const matches = [];
  
  for (let i = 0; i < words.length; i++) {
    const match = analyzeTextSegment(text, words, i);
    if (match) {
      matches.push(match);
      i = match.endIndex; // Skip processed words
    }
  }
  
  return matches;
}

/**
 * Analyze a segment of text starting at a specific word index
 * Now much more strict to avoid false positives
 */
function analyzeTextSegment(originalText, words, startIndex) {
  let currentIndex = startIndex;
  let hasDateComponent = false;
  let hasTimeComponent = false;
  let hasTimezoneComponent = false;
  let hasStrongContext = false;
  let startPos = -1;
  let endPos = -1;
  
  // Find the start position in original text more accurately
  let textPos = 0;
  let wordsSeen = 0;
  
  for (let i = 0; i < originalText.length; i++) {
    if (originalText[i].match(/\s+/)) {
      textPos = i + 1;
      continue;
    }
    
    if (wordsSeen === startIndex) {
      startPos = textPos;
      break;
    }
    
    // Move to next word
    while (i < originalText.length && !originalText[i].match(/\s/)) {
      i++;
    }
    wordsSeen++;
    textPos = i;
  }
  
  if (startPos === -1) return null;
  
  // Analyze consecutive words with stricter criteria
  const maxWords = 8; // Limit scan to reasonable length
  let wordsProcessed = 0;
  
  while (currentIndex < words.length && wordsProcessed < maxWords) {
    const word = words[currentIndex].replace(/[^\w]/g, '').toLowerCase();
    const originalWord = words[currentIndex];
    
    // Strong date indicators
    if (DATE_KEYWORDS.days.includes(word) || 
        DATE_KEYWORDS.months.includes(word)) {
      hasDateComponent = true;
      hasStrongContext = true;
    }
    
    // Strong time indicators with format patterns
    if (word.match(/^\d{1,2}:\d{2}/) || // 12:30, 3:45
        originalWord.match(/\d{1,2}:\d{2}\s*(am|pm|AM|PM)/i) || // 12:30 PM
        word.match(/^\d{1,2}(am|pm)$/) || // 3pm
        ['noon', 'midnight'].includes(word)) {
      hasTimeComponent = true;
      hasStrongContext = true;
    }
    
    // Timezone indicators (only strong ones)
    if (DATE_KEYWORDS.timezones.includes(word.toUpperCase()) ||
        originalWord.match(/\b(pacific|eastern|central|mountain)\s+time\b/i) ||
        word.match(/^[+-]\d{2}:?\d{2}$/)) { // UTC offset
      hasTimezoneComponent = true;
      hasStrongContext = true;
    }
    
    // Date patterns (only strong formats)
    if (word.match(/^\d{1,2}\/\d{1,2}\/\d{2,4}$/) || // 12/25/2024
        word.match(/^\d{4}-\d{1,2}-\d{1,2}$/) || // 2024-12-25
        word.match(/^\d{1,2}-\d{1,2}-\d{2,4}$/)) { // 25-12-2024
      hasDateComponent = true;
      hasStrongContext = true;
    }
    
    // Context words that connect date/time elements
    const isConnector = ['at', 'on', 'for', 'scheduled', 'meeting', 'deadline', 'due'].includes(word);
    
    // Date ordinals with context (1st, 2nd, 3rd, etc.)
    if (word.match(/^\d{1,2}(st|nd|rd|th)$/) && hasStrongContext) {
      hasDateComponent = true;
    }
    
    // Numbers that could be dates/times (only with strong context)
    if (word.match(/^\d{1,4}$/) && hasStrongContext) {
      // Could be year, day, or hour - accept only if we already have context
      if (parseInt(word) > 1900 && parseInt(word) < 2100) {
        hasDateComponent = true; // Likely a year
      } else if (parseInt(word) <= 31 && hasDateComponent) {
        hasDateComponent = true; // Likely a day
      } else if (parseInt(word) <= 24 && hasTimeComponent) {
        hasTimeComponent = true; // Likely an hour
      }
    }
    
    // Stop conditions - be more aggressive about stopping
    const isRelevantWord = hasStrongContext || isConnector || 
                          word.match(/^\d/) || 
                          ['in', 'to', 'and', 'the'].includes(word) ||
                          word.match(/^[,\.\-:]$/);
    
    if (!isRelevantWord && (hasDateComponent || hasTimeComponent)) {
      break;
    }
    
    // Also stop if we don't have any components and see irrelevant words
    if (!hasDateComponent && !hasTimeComponent && !isConnector && 
        !word.match(/^\d/) && wordsProcessed > 2) {
      break;
    }
    
    currentIndex++;
    wordsProcessed++;
  }
  
  // Require STRONG evidence - must have either:
  // 1. Both date and time components, OR
  // 2. Strong context + at least one component, OR  
  // 3. Multiple strong indicators
  const hasMinimumEvidence = (hasDateComponent && hasTimeComponent) ||
                            (hasStrongContext && (hasDateComponent || hasTimeComponent)) ||
                            hasTimezoneComponent;
  
  if (!hasMinimumEvidence) {
    return null;
  }
  
  // Calculate end position
  endPos = startPos;
  for (let i = startIndex; i < currentIndex && i < words.length; i++) {
    endPos += words[i].length;
    if (i < currentIndex - 1) endPos += 1; // Add space
  }
  
  // Extract matched text
  const matchedText = originalText.substring(startPos, endPos).trim();
  
  // Final validation - must look like a real date/time
  if (matchedText.length < 3 || matchedText.length > 100) {
    return null;
  }
  
  return {
    text: matchedText,
    startIndex: currentIndex - 1,
    endIndex: currentIndex - 1,
    startPos: startPos,
    endPos: endPos,
    hasDate: hasDateComponent,
    hasTime: hasTimeComponent,
    hasTimezone: hasTimezoneComponent
  };
}

// Timezone mapping for common abbreviations
const TIMEZONE_MAP = {
  'UTC': 'UTC',
  'GMT': 'GMT',
  'PST': 'America/Los_Angeles',    // Pacific Standard Time (Winter)
  'PDT': 'America/Los_Angeles',    // Pacific Daylight Time (Summer)
  'EST': 'America/New_York',       // Eastern Standard Time (Winter)
  'EDT': 'America/New_York',       // Eastern Daylight Time (Summer)
  'CST': 'America/Chicago',        // Central Standard Time (Winter)
  'CDT': 'America/Chicago',        // Central Daylight Time (Summer)
  'MST': 'America/Denver',         // Mountain Standard Time (Winter)
  'MDT': 'America/Denver',         // Mountain Daylight Time (Summer)
  'BST': 'Europe/London',          // British Summer Time
  'IST': 'Asia/Kolkata',           // Indian Standard Time
  'JST': 'Asia/Tokyo',             // Japan Standard Time
  'AEST': 'Australia/Sydney',      // Australian Eastern Standard Time
  'CET': 'Europe/Paris',           // Central European Time
  'PT': 'America/Los_Angeles',     // Pacific Time (generic)
  'ET': 'America/New_York',        // Eastern Time (generic)
  'CT': 'America/Chicago',         // Central Time (generic)
  'MT': 'America/Denver',          // Mountain Time (generic)
  // Full timezone names
  'PACIFIC TIME': 'America/Los_Angeles',
  'EASTERN TIME': 'America/New_York',
  'CENTRAL TIME': 'America/Chicago',
  'MOUNTAIN TIME': 'America/Denver'
};

let debounceTimer = null;

/**
 * Initialize the content script
 */
function init() {
  // Check if we're in a valid environment
  if (!window || !document) {
    setTimeout(init, 100);
    return;
  }
  
  console.log('Time Zone Converter content script loaded on:', window.location.hostname);
  
  // Wait for moment.js to be available
  if (typeof moment === 'undefined') {
    setTimeout(init, 100);
    return;
  }
  
  // Wait for body to be available (especially important for Gmail)
  if (!document.body) {
    setTimeout(init, 100);
    return;
  }
  
  // For Gmail and other dynamic sites, wait a bit more for content to load
  if (isGmailOrDynamicSite()) {
    console.log('Detected dynamic site, setting up observers...');
    CONFIG.debounceDelay = 1000; // Longer delay for dynamic sites
    setTimeout(() => {
      observeContentChanges();
    }, 2000); // Wait 2 seconds for Gmail to load
  } else {
    // Set up observers for static sites
    observeContentChanges();
  }
  
  // Listen for messages from background script
  if (chrome.runtime && chrome.runtime.onMessage) {
    chrome.runtime.onMessage.addListener(handleMessage);
  }
}

/**
 * Check if current site is Gmail or other dynamic site
 */
function isGmailOrDynamicSite() {
  const hostname = window.location.hostname.toLowerCase();
  return hostname.includes('gmail.com') || 
         hostname.includes('mail.google.com') ||
         hostname.includes('outlook.com') ||
         hostname.includes('office.com') ||
         hostname.includes('slack.com') ||
         hostname.includes('discord.com') ||
         hostname.includes('teams.microsoft.com');
}

/**
 * Get the appropriate root element to scan based on the site
 */
function getRootElementToScan() {
  // For Gmail, try to get the main content area
  if (isGmailOrDynamicSite()) {
    const gmailRoot = document.querySelector('[role="main"]') || 
                     document.querySelector('.nH') ||
                     document.querySelector('#\\:2') ||
                     document.querySelector('.aDF') ||
                     document.body;
    
    const className = gmailRoot.className;
    const classNameStr = typeof className === 'string' ? className : 
                        (className && className.toString ? className.toString() : '');
    
    console.log('Using Gmail root element:', classNameStr || gmailRoot.tagName);
    return gmailRoot;
  }
  
  return document.body;
}

/**
 * Convert date/time text and show result
 * @param {string} dateTimeText - Text containing date/time to convert
 */
function convertAndShowTime(dateTimeText) {
  try {
    const result = parseAndConvertToIST(dateTimeText);
    
    if (result.success) {
      // Show alert with converted time
      alert(`Original: ${dateTimeText}\n\nConverted to IST:\n${result.istTime}\n\nDetected timezone: ${result.detectedTimezone || 'Local timezone'}`);
      
      // Also send to background for logging (optional)
      try {
        chrome.runtime.sendMessage({
          action: 'logConversion',
          originalText: dateTimeText,
          convertedTime: result.istTime,
          timezone: result.detectedTimezone
        }).catch(error => {
          // Ignore connection errors for logging
          console.log('Background script not available for logging');
        });
      } catch (error) {
        // Ignore if background script is not available
        console.log('Background script not available');
      }
    } else {
      alert(`Could not parse the date/time: ${dateTimeText}\n\nError: ${result.error}`);
    }
  } catch (error) {
    console.error('Error converting time:', error);
    alert(`Error converting time: ${error.message}`);
  }
}

/**
 * Parse and convert date/time to IST
 * @param {string} text - Text containing date/time
 * @returns {Object} Conversion result
 */
function parseAndConvertToIST(text) {
  try {
    console.log('Parsing text:', text);
    
    let parsedDate;
    let detectedTimezone = null;
    let isTimeRange = false;
    let startTime = null;
    let endTime = null;
    
    // Check for time ranges first (e.g., "12:00 PM - 1:00 PM")
    const timeRangeMatch = text.match(/(\d{1,2}:\d{2}\s*(?:AM|PM|am|pm))\s*-\s*(\d{1,2}:\d{2}\s*(?:AM|PM|am|pm))/i);
    if (timeRangeMatch) {
      isTimeRange = true;
      console.log('Detected time range:', timeRangeMatch[1], 'to', timeRangeMatch[2]);
    }
    
    // Extract timezone from text - improved regex to catch "Pacific Time", "Eastern Time", etc.
    const timezoneMatch = text.match(/\(([^)]*(?:UTC|GMT|PST|EST|CST|MST|PDT|EDT|CDT|MDT|IST|BST|Pacific|Eastern|Central|Mountain)[^)]*)\)|(Pacific|Eastern|Central|Mountain)(?:\s+Time)|\b(PST|PDT|EST|EDT|CST|CDT|MST|MDT|PT|ET|CT|MT)\b|(?:UTC|GMT|IST|BST)(?:\s*[+-]\d{1,2}:?\d{2})?/i);
    
    if (timezoneMatch) {
      const timezoneText = timezoneMatch[1] || timezoneMatch[2] || timezoneMatch[3] || timezoneMatch[0];
      console.log('Timezone text found:', timezoneText);
      detectedTimezone = extractTimezone(timezoneText);
      console.log('Extracted timezone:', detectedTimezone);
    }
    
    // Parse the date part - look for full date patterns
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
      // For ranges, use the start time for the date
      timeText = timeRangeMatch[1];
    } else {
      const timeMatch = text.match(/\d{1,2}:\d{2}\s*(?:AM|PM|am|pm)?/i);
      if (timeMatch) {
        timeText = timeMatch[0];
      }
    }
    
    console.log('Date text:', dateText, 'Time text:', timeText);
    
    // Combine date and time
    let fullDateTime = '';
    if (dateText && timeText) {
      fullDateTime = `${dateText} ${timeText}`;
    } else if (dateText) {
      fullDateTime = dateText;
    } else if (timeText) {
      // Use today's date if only time is provided
      fullDateTime = `${moment().format('MMMM D, YYYY')} ${timeText}`;
    } else {
      fullDateTime = text.replace(/\([^)]*\)/g, '').trim();
    }
    
    console.log('Full date time to parse:', fullDateTime);
    
    // Parse with moment.js using the detected timezone
    if (detectedTimezone && TIMEZONE_MAP[detectedTimezone.toUpperCase()]) {
      const timezoneName = TIMEZONE_MAP[detectedTimezone.toUpperCase()];
      console.log('Using timezone:', timezoneName);
      
      // Debug: Check if timezone is available
      console.log('Available timezone data for', timezoneName, ':', moment.tz.zone(timezoneName));
      
      // Try parsing with different format combinations
      const formats = [
        'dddd, MMMM D, YYYY h:mm A',
        'MMMM D, YYYY h:mm A',
        'MMMM D, YYYY h:mm a',
        'dddd, MMMM D, YYYY h:mm a'
      ];
      
      let success = false;
      for (const format of formats) {
        // Method 1: Parse with timezone directly
        parsedDate = moment.tz(fullDateTime, format, timezoneName);
        console.log(`Method 1 - Format ${format}:`, parsedDate.isValid() ? parsedDate.format() : 'Invalid');
        
        if (parsedDate.isValid() && parsedDate.tz() === timezoneName) {
          console.log(`Successfully parsed with timezone format: ${format}`);
          console.log('Parsed timezone:', parsedDate.tz());
          console.log('Parsed UTC offset:', parsedDate.utcOffset());
          success = true;
          break;
        }
        
        // Method 2: Parse locally then manually set timezone
        const localParsed = moment(fullDateTime, format);
        if (localParsed.isValid()) {
          console.log(`Method 2 - Local parsed:`, localParsed.format());
          
          // Get the timezone offset for the target timezone at this date
          const tempMoment = moment.tz(localParsed.format('YYYY-MM-DD'), timezoneName);
          const targetOffset = tempMoment.utcOffset();
          console.log('Target timezone offset:', targetOffset, 'minutes');
          
          // Create the moment with the correct timezone offset
          parsedDate = moment.tz({
            year: localParsed.year(),
            month: localParsed.month(),
            date: localParsed.date(),
            hour: localParsed.hour(),
            minute: localParsed.minute(),
            second: 0
          }, timezoneName);
          
          console.log(`Method 2 - Timezone adjusted:`, parsedDate.format());
          console.log('Method 2 - Timezone:', parsedDate.tz());
          console.log('Method 2 - UTC offset:', parsedDate.utcOffset());
          
          if (parsedDate.isValid()) {
            success = true;
            break;
          }
        }
      }
      
      // Method 3: Manual offset calculation as last resort
      if (!success || !parsedDate.isValid()) {
        console.log('All parsing methods failed, using manual offset calculation');
        
        // Parse as local time first
        const localParsed = moment(fullDateTime, 'MMMM D, YYYY h:mm A');
        if (localParsed.isValid()) {
          // Get UTC offsets
          const sourceOffsetMinutes = getTimezoneOffset(timezoneName, localParsed);
          const istOffsetMinutes = 330; // IST is always UTC+5:30
          
          console.log('Source timezone offset:', sourceOffsetMinutes, 'minutes');
          console.log('IST offset:', istOffsetMinutes, 'minutes');
          
          // Create moment in UTC, then apply source timezone offset
          const utcMoment = moment.utc({
            year: localParsed.year(),
            month: localParsed.month(),
            date: localParsed.date(),
            hour: localParsed.hour(),
            minute: localParsed.minute(),
            second: 0
          }).subtract(sourceOffsetMinutes, 'minutes');
          
          parsedDate = utcMoment.utcOffset(sourceOffsetMinutes);
          console.log('Manual method - Source time:', parsedDate.format());
        }
      }
    } else {
      // Parse without timezone (assumes local time)
      const formats = [
        'dddd, MMMM D, YYYY h:mm A',
        'MMMM D, YYYY h:mm A',
        'MMMM D, YYYY h:mm a',
        'dddd, MMMM D, YYYY h:mm a',
        'MMMM D, YYYY',
        'dddd, MMMM D, YYYY'
      ];
      
      for (const format of formats) {
        parsedDate = moment(fullDateTime, format);
        if (parsedDate.isValid()) {
          console.log(`Successfully parsed with format: ${format}`);
          break;
        }
      }
    }
    
    console.log('Parsed moment:', parsedDate.toString(), 'Valid:', parsedDate.isValid());
    console.log('Parsed moment timezone:', parsedDate.tz());
    console.log('Parsed moment UTC offset:', parsedDate.utcOffset(), 'minutes');
    
    // Convert to IST with robust fallback
    let istTime;
    
    if (parsedDate && parsedDate.isValid()) {
      console.log('Converting to IST from:', parsedDate.format());
      console.log('Source timezone:', parsedDate.tz() || 'undefined');
      console.log('Source UTC offset:', parsedDate.utcOffset());
      
      // Check if we have a proper timezone conversion or need manual calculation
      const hasProperTimezone = parsedDate.tz() && parsedDate.tz() !== 'Asia/Kolkata';
      const isLocalTime = parsedDate.utcOffset() === 330; // 330 minutes = IST offset
      const hasDetectedTimezone = detectedTimezone && TIMEZONE_MAP[detectedTimezone.toUpperCase()];
      
      console.log('Conversion decision factors:');
      console.log('  hasProperTimezone:', hasProperTimezone);
      console.log('  isLocalTime:', isLocalTime);
      console.log('  hasDetectedTimezone:', hasDetectedTimezone);
      console.log('  detectedTimezone:', detectedTimezone);
      console.log('  TIMEZONE_MAP lookup:', detectedTimezone ? TIMEZONE_MAP[detectedTimezone.toUpperCase()] : 'N/A');
      
      if (hasProperTimezone) {
        // We have a proper source timezone, use moment-timezone conversion
        istTime = parsedDate.clone().tz('Asia/Kolkata');
        console.log('Method A - Timezone conversion:', istTime.format());
      } else if (hasDetectedTimezone && isLocalTime) {
        // Manual conversion - the parsing failed and we're in local time, but we detected a timezone
        console.log('Method B - Manual UTC conversion (timezone parsing failed)');
        const timezoneName = TIMEZONE_MAP[detectedTimezone.toUpperCase()];
        const sourceOffset = getTimezoneOffset(timezoneName, parsedDate);
        const istOffset = 330; // IST is UTC+5:30
        
        console.log('Manual - Source timezone:', timezoneName);
        console.log('Manual - Source offset:', sourceOffset, 'minutes');
        console.log('Manual - IST offset:', istOffset, 'minutes');
        console.log('Manual - Total offset difference:', istOffset - sourceOffset, 'minutes');
        
        // The parsedDate is in IST (local time), but we want to treat it as if it were in the source timezone
        // So we need to: 
        // 1. Convert the IST time back to what it would be in the source timezone
        // 2. Then properly convert that to IST
        
        // Step 1: Take the time values and create a moment in the source timezone
        const sourceTime = moment.tz({
          year: parsedDate.year(),
          month: parsedDate.month(),
          date: parsedDate.date(),
          hour: parsedDate.hour(),
          minute: parsedDate.minute()
        }, timezoneName);
        
        console.log('Manual - Source time created:', sourceTime.format());
        console.log('Manual - Source time timezone:', sourceTime.tz());
        console.log('Manual - Source time offset:', sourceTime.utcOffset());
        
        // Step 2: Convert to IST
        istTime = sourceTime.clone().tz('Asia/Kolkata');
        console.log('Manual - Final IST time:', istTime.format());
      } else {
        // Fallback to simple conversion (probably won't work but better than crashing)
        istTime = parsedDate.clone().tz('Asia/Kolkata');
        console.log('Method C - Fallback conversion:', istTime.format());
      }
      
      console.log('Final IST result:', istTime.format('dddd, MMMM D, YYYY h:mm A z'));
    } else {
      console.error('Failed to parse date');
      return {
        success: false,
        error: `Could not parse the date/time format. Tried to parse: "${fullDateTime}"`
      };
    }    let resultText = '';
    
    if (isTimeRange && timeRangeMatch) {
      // Handle time ranges
      const startTimeStr = timeRangeMatch[1];
      const endTimeStr = timeRangeMatch[2];
      
      // Parse start time
      const startDateTime = dateText ? `${dateText} ${startTimeStr}` : `${moment().format('MMMM D, YYYY')} ${startTimeStr}`;
      let startParsed;
      if (detectedTimezone && TIMEZONE_MAP[detectedTimezone.toUpperCase()]) {
        startParsed = moment.tz(startDateTime, 'MMMM D, YYYY h:mm A', TIMEZONE_MAP[detectedTimezone.toUpperCase()]);
      } else {
        startParsed = moment(startDateTime, 'MMMM D, YYYY h:mm A');
      }
      
      // Parse end time
      const endDateTime = dateText ? `${dateText} ${endTimeStr}` : `${moment().format('MMMM D, YYYY')} ${endTimeStr}`;
      let endParsed;
      if (detectedTimezone && TIMEZONE_MAP[detectedTimezone.toUpperCase()]) {
        endParsed = moment.tz(endDateTime, 'MMMM D, YYYY h:mm A', TIMEZONE_MAP[detectedTimezone.toUpperCase()]);
      } else {
        endParsed = moment(endDateTime, 'MMMM D, YYYY h:mm A');
      }
      
      const startIST = startParsed.tz('Asia/Kolkata');
      const endIST = endParsed.tz('Asia/Kolkata');
      
      resultText = `${startIST.format('dddd, MMMM D, YYYY h:mm A')} - ${endIST.format('h:mm A [IST]')}`;
    } else {
      resultText = istTime.format('dddd, MMMM D, YYYY h:mm A [IST]');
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

/**
 * Get timezone offset for a specific timezone at a given date
 * @param {string} timezoneName - Timezone name like 'America/Los_Angeles'
 * @param {moment} date - Date to check offset for
 * @returns {number} Offset in minutes from UTC
 */
function getTimezoneOffset(timezoneName, date) {
  // Standard timezone offsets (in minutes from UTC)
  const standardOffsets = {
    'America/Los_Angeles': date.month() >= 2 && date.month() <= 10 ? -420 : -480, // PDT vs PST
    'America/New_York': date.month() >= 2 && date.month() <= 10 ? -240 : -300,    // EDT vs EST
    'America/Chicago': date.month() >= 2 && date.month() <= 10 ? -300 : -360,     // CDT vs CST
    'America/Denver': date.month() >= 2 && date.month() <= 10 ? -360 : -420       // MDT vs MST
  };
  
  return standardOffsets[timezoneName] || -420; // Default to PDT
}

/**
 * Extract timezone from text
 * @param {string} text - Text containing timezone
 * @returns {string|null} Detected timezone
 */
function extractTimezone(text) {
  const upperText = text.toUpperCase();
  console.log('Extracting timezone from:', text);
  
  // Check for Pacific Time variations
  if (upperText.includes('PACIFIC TIME') || upperText.includes('PACIFIC')) {
    console.log('Detected Pacific Time');
    return 'PACIFIC TIME';
  }
  
  if (upperText.includes('PT ') || upperText.includes('PDT') || upperText.includes('PST')) {
    console.log('Detected Pacific Time abbreviation');
    return 'PACIFIC TIME';
  }
  
  // Check for Eastern Time variations
  if (upperText.includes('EASTERN TIME') || upperText.includes('EASTERN')) {
    return 'EASTERN TIME';
  }
  
  if (upperText.includes('ET ') || upperText.includes('EDT') || upperText.includes('EST')) {
    return 'EASTERN TIME';
  }
  
  // Check for Central Time variations
  if (upperText.includes('CENTRAL TIME') || upperText.includes('CENTRAL')) {
    return 'CENTRAL TIME';
  }
  
  if (upperText.includes('CT ') || upperText.includes('CDT') || upperText.includes('CST')) {
    return 'CENTRAL TIME';
  }
  
  // Check for Mountain Time variations
  if (upperText.includes('MOUNTAIN TIME') || upperText.includes('MOUNTAIN')) {
    return 'MOUNTAIN TIME';
  }
  
  if (upperText.includes('MT ') || upperText.includes('MDT') || upperText.includes('MST')) {
    return 'MOUNTAIN TIME';
  }
  
  // Check for common timezone abbreviations
  for (const [abbr, timezone] of Object.entries(TIMEZONE_MAP)) {
    if (upperText.includes(abbr)) {
      console.log('Found timezone abbreviation:', abbr);
      return abbr;
    }
  }
  
  // Check for UTC offset patterns like "UTC -07:00"
  const offsetMatch = text.match(/UTC\s*([+-]\d{1,2}:?\d{2})/i);
  if (offsetMatch) {
    const offset = offsetMatch[1];
    console.log('Found UTC offset:', offset);
    
    // Map common UTC offsets to timezone abbreviations
    const offsetMap = {
      '-08:00': 'PST',
      '-07:00': 'PDT',
      '-06:00': 'CST',
      '-05:00': 'EST',
      '-04:00': 'EDT',
      '+00:00': 'UTC',
      '+05:30': 'IST'
    };
    
    return offsetMap[offset] || `UTC${offset}`;
  }
  
  console.log('No timezone detected');
  return null;
}

/**
 * Observe content changes for dynamic websites
 */
function observeContentChanges() {
  const observer = new MutationObserver((mutations) => {
    let shouldRescan = false;
    
    mutations.forEach(mutation => {
      if (mutation.type === 'childList' && mutation.addedNodes.length > 0) {
        mutation.addedNodes.forEach(node => {
          try {
            if (node.nodeType === Node.ELEMENT_NODE || node.nodeType === Node.TEXT_NODE) {
              // For Gmail, check if it's a significant content change
              if (isGmailOrDynamicSite()) {
                const isSignificantChange = 
                  node.nodeType === Node.ELEMENT_NODE && (
                    node.querySelector && (
                      node.querySelector('.ii') ||  // Gmail email content
                      node.querySelector('.im') ||  // Gmail message content
                      node.querySelector('.adn') || // Gmail conversation content
                      node.querySelector('[data-message-id]') ||
                      (node.className && typeof node.className === 'string' && (
                        node.className.includes('ii') ||
                        node.className.includes('im') ||
                        node.className.includes('adn') ||
                        node.className.includes('gs')
                      )) ||
                      (node.classList && (
                        node.classList.contains('ii') ||
                        node.classList.contains('im') ||
                        node.classList.contains('adn') ||
                        node.classList.contains('gs')
                      ))
                    )
                  ) ||
                  (node.nodeType === Node.TEXT_NODE && node.textContent.trim().length > 20);
                
                if (isSignificantChange) {
                  shouldRescan = true;
                  console.log('Gmail content change detected, will rescan');
                }
              } else {
                shouldRescan = true;
              }
            }
          } catch (error) {
            console.warn('Error processing mutation node:', error);
            // Continue processing other nodes
          }
        });
      }
    });
    
    if (shouldRescan) {
      clearTimeout(debounceTimer);
      debounceTimer = setTimeout(() => {
        console.log('Content changes detected - context menu ready');
      }, CONFIG.debounceDelay);
    }
  });
  
  try {
    // Observe the appropriate root element
    const rootElement = getRootElementToScan();
    observer.observe(rootElement, {
      childList: true,
      subtree: true,
      characterData: true  // Also observe text changes
    });
  } catch (error) {
    console.error('Error setting up mutation observer:', error);
  }
  
  // For Gmail, also observe the entire document for major changes
  if (isGmailOrDynamicSite()) {
    const documentObserver = new MutationObserver((mutations) => {
      let hasSignificantChange = false;
      
      mutations.forEach(mutation => {
        if (mutation.addedNodes.length > 0) {
          mutation.addedNodes.forEach(node => {
            try {
              if (node.nodeType === Node.ELEMENT_NODE && 
                  node.tagName && 
                  (node.tagName.toLowerCase() === 'div' || node.tagName.toLowerCase() === 'span') &&
                  node.textContent && node.textContent.length > 50) {
                hasSignificantChange = true;
              }
            } catch (error) {
              console.warn('Error processing document mutation node:', error);
            }
          });
        }
      });
      
      if (hasSignificantChange) {
        clearTimeout(debounceTimer);
        debounceTimer = setTimeout(() => {
          console.log('Document-level change detected in Gmail');
        }, CONFIG.debounceDelay * 2); // Longer delay for document changes
      }
    });
    
    try {
      documentObserver.observe(document.body, {
        childList: true,
        subtree: true
      });
    } catch (error) {
      console.error('Error setting up document mutation observer:', error);
    }
  }
}

/**
 * Handle messages from background script
 * @param {Object} request - Message request
 * @param {Object} sender - Message sender
 * @param {Function} sendResponse - Response callback
 */
function handleMessage(request, sender, sendResponse) {
  try {
    if (request.action === 'convertSelectedText') {
      convertAndShowTime(request.text);
      sendResponse({ success: true, message: 'Conversion completed' });
    }
  } catch (error) {
    console.error('Error handling message:', error);
    sendResponse({ success: false, error: error.message });
  }
  
  // Return true to indicate we will send a response asynchronously
  return true;
}

// Initialize when DOM is ready
if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', init);
} else {
  init();
}

// Add global function to check status
window.timeConverterStatus = function() {
  console.log('Time Converter Extension Status:');
  console.log('- Current site type:', isGmailOrDynamicSite() ? 'Dynamic (Gmail/etc)' : 'Static');
  console.log('- Moment.js loaded:', typeof moment !== 'undefined');
  
  const rootElement = getRootElementToScan();
  const className = rootElement.className;
  const classNameStr = typeof className === 'string' ? className : 
                      (className && className.toString ? className.toString() : '');
  
  console.log('- Root element:', rootElement.tagName, classNameStr);
};

})(); // End of IIFE

} // End of timeConverterLoaded check
