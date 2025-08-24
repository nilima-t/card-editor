import React, { useState, useEffect, useCallback } from 'react';
import { CanvasProvider } from './context/CanvasContext';
import { ThemeProvider, useTheme } from './context/ThemeContext';
import Canvas from './components/Canvas';
import Toolbar from './components/Toolbar';
import PropertiesPanel from './components/PropertiesPanel';
import LayersPanel from './components/LayersPanel';
import { Toaster } from 'react-hot-toast';
import { DndProvider } from 'react-dnd';
import { HTML5Backend } from 'react-dnd-html5-backend';

const App = () => {
  const [showLayersPanel, setShowLayersPanel] = useState(true);
  const [showPropertiesPanel, setShowPropertiesPanel] = useState(true);
  const [gridSize, setGridSize] = useState(20);
  const [snapToGrid, setSnapToGrid] = useState(true);
  const [showGrid, setShowGrid] = useState(true);
  const { theme } = useTheme();

  useEffect(() => {
    document.documentElement.classList.toggle('dark', theme === 'dark');
  }, [theme]);

  useEffect(() => {
    const handleKeyDown = (e) => {
      if ((e.ctrlKey || e.metaKey) && e.key === '\\') {
        if (e.shiftKey) {
          setShowPropertiesPanel(prev => !prev);
        } else {
          setShowLayersPanel(prev => !prev);
        }
        e.preventDefault();
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, []);

  const handleGridSizeChange = (size) => {
    setGridSize(size);
  };

  const toggleSnapToGrid = () => {
    setSnapToGrid(!snapToGrid);
  };

  const toggleShowGrid = () => {
    setShowGrid(!showGrid);
  };

  return (
    <DndProvider backend={HTML5Backend}>
      <div className="flex flex-col h-screen bg-gray-100 dark:bg-gray-900 text-gray-900 dark:text-gray-100">
        <Toolbar
          onToggleLayersPanel={() => setShowLayersPanel(prev => !prev)}
          onTogglePropertiesPanel={() => setShowPropertiesPanel(prev => !prev)}
          showLayersPanel={showLayersPanel}
          showPropertiesPanel={showPropertiesPanel}
          gridSize={gridSize}
          onGridSizeChange={handleGridSizeChange}
          snapToGrid={snapToGrid}
          onToggleSnapToGrid={toggleSnapToGrid}
          showGrid={showGrid}
          onToggleShowGrid={toggleShowGrid}
        />

        <div className="flex flex-1 overflow-hidden">
          {showLayersPanel && <LayersPanel />}

          <div className="flex-1 flex items-center justify-center p-4 overflow-auto">
            <Canvas
              gridSize={gridSize}
              snapToGrid={snapToGrid}
              showGrid={showGrid}
              onGridSizeChange={handleGridSizeChange}
              onToggleSnapToGrid={toggleSnapToGrid}
              onToggleShowGrid={toggleShowGrid}
            />
          </div>

          {showPropertiesPanel && <PropertiesPanel />}
        </div>

        <div className="h-6 bg-white dark:bg-gray-800 border-t border-gray-200 dark:border-gray-700 flex items-center px-4 text-xs text-gray-500 dark:text-gray-400">
          <span>Canvas: 600×350px</span>
          <span className="ml-4">
            {showLayersPanel ? 'Layers' : ''}
            {showPropertiesPanel ? (showLayersPanel ? '• Properties' : 'Properties') : ''}
          </span>
          <span className="ml-auto">
            {new Date().toLocaleString()}
          </span>
        </div>

        <Toaster
          position="bottom-center"
          toastOptions={{
            className: '!bg-white dark:!bg-gray-800 !text-gray-900 dark:!text-white !shadow-lg',
            duration: 3000,
            success: {
              className: '!bg-green-50 dark:!bg-green-900/30 !text-green-800 dark:!text-green-200',
              iconTheme: {
                primary: '#10B981',
                secondary: 'white',
              },
            },
            error: {
              className: '!bg-red-50 dark:!bg-red-900/30 !text-red-800 dark:!text-red-200',
              iconTheme: {
                primary: '#EF4444',
                secondary: 'white',
              },
            },
          }}
        />
      </div>
    </DndProvider>
  );
};

const AppWithProviders = () => (
  <ThemeProvider>
    <CanvasProvider>
      <App />
    </CanvasProvider>
  </ThemeProvider>
);

export default AppWithProviders;
