# Card Editor - Documentation

## State Management

The application uses React's Context API with useReducer for state management. This choice was made because:

1. **Simplicity**: No need for additional libraries
2. **Built-in Optimization**: Works well with React's rendering model
3. **Predictable State**: Reducer pattern ensures consistent updates
4. **Performance**: Combined with memoization, provides good performance

## Core Features Implementation

### Snapping System
The snapping system helps align elements to a grid and to other elements:

- **Grid Snapping**: Elements snap to a 10px grid when moved
- **Visual Feedback**: Shows grid lines and snap indicators
- **Configurable**: Grid size can be adjusted
- **Temporary Disable**: Hold Alt key to temporarily disable snapping

### Undo/Redo System
The undo/redo functionality is implemented using a command pattern:

- **History Stack**: Maintains a stack of previous states
- **Limited Depth**: Tracks last 20 actions to prevent memory issues
- **State Preservation**: Maintains selection state across undos
- **Batch Updates**: Groups related actions for better UX

### Export System
The export functionality supports multiple formats:

- **PNG**: High-quality raster export with transparency
- **JPEG**: Compressed format for photos
- **PDF**: Vector-based export for printing

## Performance Optimizations

1. **Memoization**
   - Components are wrapped in React.memo
   - Expensive calculations are memoized
   - Callbacks are memoized with useCallback

2. **Selective Rendering**
   - Only affected components re-render
   - Canvas layers are optimized
   - Event listeners are properly managed

3. **Resource Management**
   - Images are cached
   - Event listeners are cleaned up
   - Memory leaks are prevented

4. **Efficient Updates**
   - Batched state updates
   - Debounced resize events
   - Optimized event handlers

## Development Setup

1. Clone the repository
2. Install dependencies with `npm install`
3. Start the development server with `npm run dev`
4. Open http://localhost:5173 in your browser

## Dependencies

1. React 18
- Core UI library for building the application
- Enables component-based architecture
- Provides hooks for state and side effects

2. Konva.js
- 2D drawing library for the canvas
- Handles shapes, images, and text rendering
- Manages layers and transformations
- Provides event handling for canvas interactions

3. Tailwind CSS
- Utility-first CSS framework
- Enables rapid UI development
- Handles dark/light theming
- Provides responsive design utilities

4. React DnD
- Drag and drop functionality
- Manages drag sources and drop targets
- Handles drag previews and states
- Integrates with React's rendering cycle

5. jsPDF
- Client-side PDF generation
- Converts canvas content to PDF
- Handles page layout and formatting
- Supports vector graphics

6. file-saver
- Client-side file saving
- Handles file downloads
- Works across different browsers
- Manages file types and naming