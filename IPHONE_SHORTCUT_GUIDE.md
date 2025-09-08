# iPhone Shortcuts Integration Guide

## Quick Setup

1. **Create New Shortcut**
2. **Add these actions in order:**

### Action 1: Get Text from Input
- **Purpose**: Get the Threads URL from share sheet
- **Settings**: 
  - Input: Shortcut Input
  - Text: Text from "Input"

### Action 2: Get Contents of URL  
- **Purpose**: Send URL to our API
- **Settings**:
  - URL: `https://your-render-app.onrender.com/api/threads/download`
  - Method: `POST` 
  - Request Body: `JSON`
  - JSON Body:
    ```json
    {
      "url": "Text from Get Text from Input"
    }
    ```
  - Headers:
    - `Content-Type`: `application/json`

### Action 3: Get Value from Dictionary
- **Purpose**: Extract the media array
- **Settings**:
  - Dictionary: Contents of URL (from step 2)
  - Get Value for: `media`

### Action 4: Repeat with Each
- **Purpose**: Process each media item
- **Settings**: 
  - Input: Value from Get Value from Dictionary

### Action 5: Get Value from Dictionary (inside repeat)
- **Purpose**: Get the media URL
- **Settings**:
  - Dictionary: Items from Repeat
  - Get Value for: `url`

### Action 6: Get Contents of URL (inside repeat)
- **Purpose**: Download the actual media file
- **Settings**:
  - URL: Value from Get Value from Dictionary (step 5)
  - Method: `GET`

### Action 7: Save to Photo Album (inside repeat)
- **Purpose**: Save to device
- **Settings**:
  - Input: Contents of URL (from step 6)
  - Album: (choose your preferred album)

## Advanced Configuration

### Error Handling
Add "If" statements to check:
- If API response is successful
- If media array has items
- If individual downloads succeed

### Notifications
Add "Show Notification" actions for:
- Download started
- Download completed  
- Error occurred

## Example Shortcut Flow

```
Share Threads URL → Get Text → POST to API → Extract media URLs → Download each file → Save to Photos
```

## Testing

1. Find a Threads post with images/videos
2. Share → Your Shortcut
3. Check Photos app for downloaded media

## Troubleshooting

- **No media downloaded**: Check if the Threads post is public
- **API errors**: Verify your API endpoint URL
- **Network issues**: Test with different posts
- **Quality issues**: The API automatically selects highest quality