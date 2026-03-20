#!/usr/bin/env python3

from PIL import Image, ImageDraw
import math

def create_clock_icon(size, filename):
    """Create a clock icon showing 5:30 PM at the specified size"""
    
    # Create image with transparent background
    img = Image.new('RGBA', (size, size), (255, 255, 255, 0))
    draw = ImageDraw.Draw(img)
    
    # Calculate center and radius
    center = size // 2
    radius = size // 2 - 4
    
    # Draw clock face circle
    line_width = max(1, size // 32)
    draw.ellipse([center - radius, center - radius, center + radius, center + radius], 
                 outline='black', width=line_width)
    
    # Draw hour markers
    marker_size = max(1, size // 32)
    
    # Main hour markers (12, 3, 6, 9)
    marker_radius = max(2, size // 20)
    positions = [
        (center, center - radius + marker_radius),  # 12
        (center + radius - marker_radius, center),  # 3
        (center, center + radius - marker_radius),  # 6
        (center - radius + marker_radius, center),  # 9
    ]
    
    for x, y in positions:
        draw.ellipse([x - marker_radius, y - marker_radius, 
                     x + marker_radius, y + marker_radius], fill='black')
    
    # Additional hour markers for larger sizes
    if size >= 48:
        small_marker = max(1, size // 40)
        angle_step = 30  # 360 degrees / 12 hours
        
        for hour in [1, 2, 4, 5, 7, 8, 10, 11]:
            angle = math.radians(hour * angle_step - 90)  # -90 to start from 12 o'clock
            marker_distance = radius - small_marker * 2
            x = center + marker_distance * math.cos(angle)
            y = center + marker_distance * math.sin(angle)
            
            draw.ellipse([x - small_marker, y - small_marker, 
                         x + small_marker, y + small_marker], fill='black')
    
    # Draw center dot
    center_size = max(2, size // 20)
    draw.ellipse([center - center_size, center - center_size, 
                 center + center_size, center + center_size], fill='black')
    
    # Draw clock hands for 5:30 PM
    hand_width = max(1, size // 20)
    
    # Hour hand (pointing to 5:30 - halfway between 5 and 6)
    # 5:30 = 5.5 hours = 5.5 * 30 = 165 degrees from 12 o'clock
    hour_angle = math.radians(165 - 90)  # -90 to start from 12 o'clock
    hour_length = radius * 0.6
    hour_end_x = center + hour_length * math.cos(hour_angle)
    hour_end_y = center + hour_length * math.sin(hour_angle)
    
    # Draw hour hand
    draw.line([center, center, hour_end_x, hour_end_y], 
              fill='black', width=max(2, hand_width * 2))
    
    # Minute hand (pointing to 6 - 30 minutes = 180 degrees)
    minute_angle = math.radians(180 - 90)
    minute_length = radius * 0.8
    minute_end_x = center + minute_length * math.cos(minute_angle)
    minute_end_y = center + minute_length * math.sin(minute_angle)
    
    # Draw minute hand
    draw.line([center, center, minute_end_x, minute_end_y], 
              fill='black', width=hand_width)
    
    # Save the image
    img.save(filename, 'PNG')
    print(f"Created {filename} ({size}x{size})")

# Create icons in different sizes
icon_sizes = [
    (16, 'icon16.png'),
    (48, 'icon48.png'),
    (128, 'icon128.png')
]

for size, filename in icon_sizes:
    create_clock_icon(size, filename)

print("All PNG icons created successfully!")
