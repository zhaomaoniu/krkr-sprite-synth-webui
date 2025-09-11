# Debug Guide for Layer Image Finding

When the sprite synthesis fails to find layer images, check the browser console for debug logs that will help identify the issue.

## Debug Log Format

The system outputs detailed logs when searching for layer images:

```
[DEBUG] Looking for layer <layer_name>:<layer_id>
[DEBUG] Character: <character_name>, InfoType: <info_type>, AssetsPath: <assets_path>
[DEBUG] Available files for checking: [<file_list>]
[DEBUG] Testing file <filename> with pattern ^.+<info_type>_<layer_id>\.png$: <true/false>
[DEBUG] Matching files found: [<matching_files>]
[DEBUG] Selected path: <final_path>
```

## Common Issues & Solutions

### 1. **No Files Found**
```
[DEBUG] Available files for checking: []
```
**Problem**: The file discovery system isn't finding any files
**Solution**: 
- Verify your assets path is correct
- Ensure files follow naming pattern: `*{infoType}_{layerId}.png`
- Check file permissions

### 2. **Pattern Mismatch**
```
[DEBUG] Testing file example_a_123.png with pattern ^.+a_123\.png$: false
```
**Problem**: File exists but doesn't match the expected pattern
**Solutions**:
- **Without character name**: Files should match `*{infoType}_{layerId}.png`
- **With character name**: Files should match exactly `{characterName}{infoType}_{layerId}.png`

### 3. **Wrong Info Type**
```
[DEBUG] InfoType: a, but files are named with 'b'
```
**Problem**: The parser selected wrong info type (a vs b)
**Solution**: Check your info file configuration for the specific dress/pose combination

### 4. **Character Name Issues**
```
[DEBUG] Character: undefined, but files require character name
```
**Problem**: Files need character name but it's not set
**Solution**: Set the character name in the file upload section

## File Naming Examples

### Without Character Name (Pattern Match):
✅ `sprite_a_123.png` - matches `^.+a_123\.png$`
✅ `character_a_123.png` - matches `^.+a_123\.png$`  
✅ `abc_a_123.png` - matches `^.+a_123\.png$`
❌ `a_123.png` - doesn't match (no prefix)
❌ `sprite_b_123.png` - wrong info type

### With Character Name "妹红" (Exact Match):
✅ `妹红a_123.png` - exact match
❌ `character_妹红a_123.png` - has extra prefix
❌ `妹红_a_123.png` - has extra underscore
❌ `妹红a_124.png` - wrong layer ID

## Troubleshooting Workflow

1. **Open browser console** (F12 → Console tab)
2. **Upload your files** and set assets path
3. **Try to generate a sprite** 
4. **Check debug logs** for each layer being processed
5. **Identify which layers are failing** and why
6. **Adjust file names or character name** accordingly

## Browser File System Limitations

**Important**: This web UI uses `file://` protocol to access local files. This works in:
- **Local HTML files** opened directly in browser
- **Development servers** with proper CORS setup
- **Electron apps** or similar native wrappers

For security reasons, web browsers normally can't access arbitrary local files. If you need full file system access, consider:
- Running as a local Electron app
- Using Tauri for native file access
- Setting up a simple local HTTP server to serve assets

## File Discovery System

The current implementation generates potential file names (0-1000 layer IDs) because browsers can't list directory contents. In a local environment, this could be improved by:
- Actually reading directory contents
- Caching available file lists
- Providing file discovery tools
