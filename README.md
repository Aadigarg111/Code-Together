# MacBook Notch Overlay for Windows

A sleek, always-on-display notch overlay for Windows that mimics the MacBook's iconic notch design.

## Features

- 🖥️ **Always On Top**: Stays visible across all applications and full-screen apps
- 🎨 **MacBook-Style Design**: Authentic gradient and rounded corners matching the MacBook aesthetic
- 🪶 **Lightweight**: Minimal resource usage with Electron
- 🔒 **Non-Intrusive**: Click-through support and small footprint
- ✨ **Subtle Camera Effect**: Gentle pulsing animation on the camera indicator

## Screenshots

The overlay creates a realistic notch at the top-center of your screen, just like a MacBook Pro.

## Installation

### Prerequisites

- Node.js (v16 or higher)
- npm or yarn

### Setup

1. **Install Dependencies**

```powershell
npm install
```

2. **Run the Application**

```powershell
npm start
```

The notch overlay will appear at the top-center of your primary display.

## Usage

### Running in Development Mode

```powershell
npm run dev
```

This enables logging for debugging purposes.

### Building for Distribution

```powershell
npm run build
```

This creates a standalone executable in the `dist` folder.

## Customization

### Adjust Notch Size

Edit `main.js` to change the window dimensions:

```javascript
mainWindow = new BrowserWindow({
    width: 250,  // Change width
    height: 40,  // Change height
    // ...
});
```

### Modify Appearance

Edit `styles.css` to customize:
- **Notch width**: `.notch { width: 220px; }`
- **Notch height**: `.notch { height: 32px; }`
- **Colors**: Modify the `background` gradient values
- **Camera size**: `.camera-cutout { width: 6px; height: 6px; }`

### Disable Camera Pulse Animation

Remove or comment out the animation in `styles.css`:

```css
.camera-cutout {
    /* animation: pulse 4s ease-in-out infinite; */
}
```

## Closing the Application

By default, the window is protected from accidental closure. To quit:

1. **Using Task Manager**: End the "Notch Overlay" process
2. **Modify `main.js`**: Uncomment the line in the close event handler:

```javascript
mainWindow.on('close', (event) => {
    // event.preventDefault();
    mainWindow.destroy();  // Uncomment this line
});
```

## Auto-Start on Windows Boot (Optional)

1. Build the application: `npm run build`
2. Find the executable in `dist/win-unpacked/`
3. Press `Win + R`, type `shell:startup`, press Enter
4. Create a shortcut to the executable in the Startup folder

## Troubleshooting

### Notch doesn't appear
- Ensure Node.js and Electron are installed correctly
- Check the console for errors: `npm run dev`

### Notch appears but is not transparent
- Update your graphics drivers
- Ensure Windows transparency effects are enabled

### Notch position is off-center
- The app uses screen bounds to center itself automatically
- For multi-monitor setups, it appears on the primary display

## Technical Details

- **Framework**: Electron
- **Transparency**: Native frameless window with transparent background
- **Always-On-Top**: Uses Electron's `screen-saver` level priority
- **Click Behavior**: Currently allows interaction; can be made click-through

## License

MIT License - Feel free to modify and distribute!

## Credits

Inspired by the MacBook Pro notch design.
