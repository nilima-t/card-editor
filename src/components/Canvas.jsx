import React, { useCallback, useEffect, useRef, useState, useMemo } from 'react';
import { Stage, Layer, Rect, Circle, Text, Image as KonvaImage, Group, Line } from 'react-konva';
import { useHotkeys } from 'react-hotkeys-hook';
import { useCanvas } from '../context/CanvasContext';
import { useTheme } from '../context/ThemeContext';
import { Html } from 'react-konva-utils';
import { Transformer } from 'react-konva';
import { useDrop } from 'react-dnd';

const CANVAS_WIDTH = 600;
const CANVAS_HEIGHT = 350;

const ElementRenderer = React.memo(({ element, isSelected, onSelect, onChange, onTransformEnd }) => {
  const shapeRef = useRef();
  const trRef = useRef();
  const [isEditing, setIsEditing] = useState(false);
  const [text, setText] = useState(element.text || '');
  const [fontSize, setFontSize] = useState(element.fontSize || 16);
  const { theme } = useTheme();
  const [image, setImage] = useState(null);
  const [imageError, setImageError] = useState(false);
  const textRef = useRef();

  const handleDblClick = useCallback((e) => {
    e.cancelBubble = true;
    if (element.type === 'text' && isSelected) {
      setIsEditing(true);
    }
  }, [element.type, isSelected]);

  const fitTextToContainer = useCallback(() => {
    if (!textRef.current || element.type !== 'text') return;

    const textNode = textRef.current;
    const containerWidth = element.width || 100;
    const containerHeight = element.height || 50;
    const padding = 8;
    const maxWidth = containerWidth - (padding * 2);
    const maxHeight = containerHeight - (padding * 2);

    let currentSize = element.fontSize || 16;
    textNode.fontSize(currentSize);

    while (
      (textNode.width() > maxWidth || textNode.height() > maxHeight) &&
      currentSize > 8
    ) {
      currentSize--;
      textNode.fontSize(currentSize);
    }

    if (currentSize !== (element.fontSize || 16)) {
      setFontSize(currentSize);
      onChange({ fontSize: currentSize });
    }
  }, [element, onChange]);

  const handleTextChange = useCallback((e) => {
    const newText = e.currentTarget.innerHTML;
    setText(newText);

    const updates = { text: newText };

    if (!element.text) {
      updates.fontSize = 16;
      updates.fill = theme === 'dark' ? '#F3F4F6' : '#111827';
    }

    onChange(updates);

    setTimeout(fitTextToContainer, 0);
  }, [element, onChange, theme, fitTextToContainer]);

  const handleTextBlur = useCallback(() => {
    setIsEditing(false);
  }, []);

  const handleTransformEnd = useCallback(() => {
    if (!shapeRef.current) return;

    const node = shapeRef.current;
    const scaleX = node.scaleX();
    const scaleY = node.scaleY();

    node.scaleX(1);
    node.scaleY(1);

    const updates = {
      ...element,
      x: node.x(),
      y: node.y(),
      rotation: node.rotation(),
      width: Math.max(5, node.width() * scaleX),
      height: Math.max(5, node.height() * scaleY),
    };

    onTransformEnd(updates);

    if (element.type === 'text') {
      setTimeout(fitTextToContainer, 0);
    }
  }, [element, onTransformEnd, fitTextToContainer]);

  const commonProps = useMemo(() => ({
    ref: shapeRef,
    x: element.x || 0,
    y: element.y || 0,
    width: element.width || 100,
    height: element.height || 50,
    rotation: element.rotation || 0,
    draggable: !element.locked,
    onClick: (e) => {
      e.cancelBubble = true;
      onSelect(e);
    },
    onTap: (e) => {
      e.cancelBubble = true;
      onSelect(e);
    },
    onDblClick: handleDblClick,
    onDblTap: handleDblClick,
    onDragEnd: (e) => {
      onChange({
        ...element,
        x: e.target.x(),
        y: e.target.y(),
      });
    },
    onTransformEnd: handleTransformEnd,
  }), [element, onSelect, onChange, handleDblClick, handleTransformEnd]);

  useEffect(() => {
    if (element.type === 'image' && element.src) {
      const img = new window.Image();
      img.crossOrigin = 'Anonymous';
      img.src = element.src;

      const onLoad = () => {
        setImage(img);
        setImageError(false);
      };

      const onError = () => {
        console.error('Failed to load image:', element.src);
        setImage(null);
        setImageError(true);
      };

      img.addEventListener('load', onLoad);
      img.addEventListener('error', onError);

      return () => {
        img.removeEventListener('load', onLoad);
        img.removeEventListener('error', onError);
      };
    }
  }, [element.src, element.type]);

  useEffect(() => {
    if (isSelected && trRef.current) {
      trRef.current.nodes([shapeRef.current]);
      trRef.current.getLayer().batchDraw();
    }
  }, [isSelected]);

  const renderedElement = useMemo(() => {
    switch (element.type) {
      case 'rectangle':
        return (
          <Rect
            {...commonProps}
            fill={element.fill || (theme === 'dark' ? '#4B5563' : '#E5E7EB')}
            stroke={isSelected ? '#3B82F6' : 'transparent'}
            strokeWidth={isSelected ? 2 : 0}
            cornerRadius={element.cornerRadius || 0}
            opacity={element.opacity !== undefined ? element.opacity : 1}
          />
        );

      case 'circle':
        return (
          <Circle
            {...commonProps}
            x={(element.x || 0) + (element.width || 100) / 2}
            y={(element.y || 0) + (element.height || 100) / 2}
            radius={Math.min(element.width || 100, element.height || 100) / 2}
            fill={element.fill || (theme === 'dark' ? '#4B5563' : '#E5E7EB')}
            stroke={isSelected ? '#3B82F6' : 'transparent'}
            strokeWidth={isSelected ? 2 : 0}
            opacity={element.opacity !== undefined ? element.opacity : 1}
          />
        );

      case 'text':
        return (
          <>
            <Text
              ref={(node) => {
                textRef.current = node;
                shapeRef.current = node;
              }}
              text={element.text || 'Double click to edit'}
              x={element.x || 0}
              y={element.y || 0}
              width={element.width || 100}
              height={element.height || 50}
              fill={element.fill || (theme === 'dark' ? '#F3F4F6' : '#111827')}
              fontSize={fontSize}
              fontStyle={element.italic ? 'italic' : 'normal'}
              fontFamily={element.fontFamily || 'Inter, sans-serif'}
              textDecoration={element.underline ? 'underline' : ''}
              fontWeight={element.bold ? 'bold' : 'normal'}
              align={element.textAlign || 'left'}
              verticalAlign={element.verticalAlign || 'top'}
              padding={8}
              stroke={isSelected ? '#3B82F6' : 'transparent'}
              strokeWidth={isSelected ? 1 : 0}
              opacity={element.opacity !== undefined ? element.opacity : 1}
              perfectDrawEnabled={false}
              onTransformEnd={handleTransformEnd}
              draggable={!element.locked}
              onClick={(e) => onSelect(e)}
              onTap={(e) => onSelect(e)}
              onDblClick={(e) => {
                e.cancelBubble = true;
                if (isSelected) setIsEditing(true);
              }}
              onDblTap={(e) => {
                e.cancelBubble = true;
                if (isSelected) setIsEditing(true);
              }}
            />
            {isEditing && (
              <Html
                divProps={{
                  style: {
                    position: 'absolute',
                    left: `${element.x || 0}px`,
                    top: `${element.y || 0}px`,
                    width: `${Math.max(element.width || 100, 30)}px`,
                    height: 'auto',
                    minHeight: '30px',
                    zIndex: 10,
                    backgroundColor: theme === 'dark' ? '#1F2937' : '#FFFFFF',
                    border: '2px solid #3B82F6',
                    padding: '8px',
                    boxSizing: 'border-box',
                  },
                }}
              >
                <div
                  contentEditable
                  dangerouslySetInnerHTML={{ __html: text }}
                  onInput={handleTextChange}
                  onBlur={handleTextBlur}
                  style={{
                    width: '100%',
                    minHeight: '30px',
                    outline: 'none',
                    color: element.fill || (theme === 'dark' ? '#F3F4F6' : '#111827'),
                    fontSize: `${fontSize}px`,
                    fontFamily: element.fontFamily || 'Inter, sans-serif',
                    fontStyle: element.italic ? 'italic' : 'normal',
                    fontWeight: element.bold ? 'bold' : 'normal',
                    textDecoration: element.underline ? 'underline' : 'none',
                    textAlign: element.textAlign || 'left',
                    lineHeight: '1.5',
                    whiteSpace: 'pre-wrap',
                    wordBreak: 'break-word',
                  }}
                />
              </Html>
            )}
          </>
        );

      case 'image':
        if (imageError) {
          return (
            <Group {...commonProps}>
              <Rect
                width={element.width || 100}
                height={element.height || 100}
                fill="#ffebee"
                stroke="#ef9a9a"
                strokeWidth={1}
                dash={[5, 5]}
              />
              <Text
                text="Failed to load image"
                width={element.width || 100}
                height={element.height || 100}
                align="center"
                verticalAlign="middle"
                fill="#c62828"
                fontSize={12}
              />
            </Group>
          );
        }

        if (!image) {
          return (
            <Rect
              {...commonProps}
              fill="#f5f5f5"
              stroke="#e0e0e0"
              strokeWidth={1}
              dash={[5, 5]}
            />
          );
        }

        return (
          <KonvaImage
            {...commonProps}
            image={image}
            stroke={isSelected ? '#3B82F6' : 'transparent'}
            strokeWidth={isSelected ? 2 : 0}
            opacity={element.opacity !== undefined ? element.opacity : 1}
          />
        );

      case 'icon':
        return (
          <Group {...commonProps}>
            <Rect
              width={element.width || 40}
              height={element.height || 40}
              fill={element.fill || (theme === 'dark' ? '#4B5563' : '#E5E7EB')}
              stroke={isSelected ? '#3B82F6' : 'transparent'}
              strokeWidth={isSelected ? 2 : 0}
              cornerRadius={4}
              opacity={element.opacity !== undefined ? element.opacity : 1}
            />
            <Text
              text={element.icon || '?'}
              x={0}
              y={(element.height || 40) / 2 - 8}
              width={element.width || 40}
              align="center"
              fontSize={element.icon?.length === 1 ? 24 : 16}
              fill={theme === 'dark' ? '#F3F4F6' : '#111827'}
              fontFamily={element.icon?.length === 1 ? 'sans-serif' : 'Arial, sans-serif'}
              perfectDrawEnabled={false}
            />
          </Group>
        );
      default:
        return null;
    }
  }, [element, commonProps, isSelected, theme, text, isEditing, image, imageError, fontSize]);

  return (
    <>
      {renderedElement}
      {isSelected && (
        <Transformer
          ref={trRef}
          boundBoxFunc={(oldBox, newBox) => {
            if (newBox.width < 5 || newBox.height < 5) {
              return oldBox;
            }
            return newBox;
          }}
          enabledAnchors={element.locked ? [] : [
            'top-left', 'top-center', 'top-right',
            'middle-left', 'middle-right',
            'bottom-left', 'bottom-center', 'bottom-right'
          ]}
          rotateEnabled={!element.locked}
          rotationSnaps={[0, 45, 90, 135, 180, 225, 270, 315]}
          rotationSnapTolerance={5}
          anchorSize={8}
          borderDash={[3, 3]}
          borderStroke="#3B82F6"
          anchorStroke="#3B82F6"
          anchorFill="#ffffff"
          anchorCornerRadius={4}
          anchorStrokeWidth={1}
        />
      )}
    </>
  );
}, (prevProps, nextProps) => {
  return (
    prevProps.element === nextProps.element &&
    prevProps.isSelected === nextProps.isSelected &&
    prevProps.theme === nextProps.theme
  );
});

const GridLines = React.memo(({ width, height, theme }) => {
  const gridLines = [];
  const gridSize = 20;

  for (let i = 0; i <= width; i += gridSize) {
    gridLines.push(
      <Line
        key={`v-${i}`}
        points={[i, 0, i, height]}
        stroke={theme === 'dark' ? '#374151' : '#E5E7EB'}
        strokeWidth={1}
        listening={false}
      />
    );
  }

  for (let i = 0; i <= height; i += gridSize) {
    gridLines.push(
      <Line
        key={`h-${i}`}
        points={[0, i, width, i]}
        stroke={theme === 'dark' ? '#374151' : '#E5E7EB'}
        strokeWidth={1}
        listening={false}
      />
    );
  }

  return <>{gridLines}</>;
});

const Canvas = React.memo(({ showGrid, gridSize }) => {
  const {
    state: { elements, selectedElementIds },
    addElement,
    updateElement,
    selectElement,
    deselectAll,
    deleteElement,
    undo,
    redo,
  } = useCanvas();

  const stageRef = useRef();
  const containerRef = useRef();
  const [dimensions, setDimensions] = useState({ width: CANVAS_WIDTH, height: CANVAS_HEIGHT });
  const [scale, setScale] = useState(1);
  const { theme } = useTheme();
  const lastUpdateTime = useRef(0);
  const updateQueue = useRef([]);
  const updateTimeout = useRef();

  const backgroundRect = useMemo(() => (
    <Rect
      x={0}
      y={0}
      width={dimensions.width}
      height={dimensions.height}
      fill={theme === 'dark' ? '#1F2937' : '#FFFFFF'}
      listening={false}
    />
  ), [dimensions.width, dimensions.height, theme]);

  const batchUpdateElements = useCallback((updates) => {
    const now = performance.now();

    updateQueue.current.push(...updates);

    if (updateTimeout.current) {
      return;
    }

    if (now - lastUpdateTime.current < 50) {
      updateTimeout.current = setTimeout(() => {
        const updatesToProcess = [...updateQueue.current];
        updateQueue.current = [];

        const updatesById = {};
        updatesToProcess.forEach(update => {
          updatesById[update.id] = { ...updatesById[update.id], ...update };
        });

        Object.entries(updatesById).forEach(([id, updates]) => {
          updateElement(id, updates);
        });

        lastUpdateTime.current = performance.now();
        updateTimeout.current = null;
      }, 50);
    } else {
      const updatesToProcess = [...updateQueue.current];
      updateQueue.current = [];

      const updatesById = {};
      updatesToProcess.forEach(update => {
        updatesById[update.id] = { ...updatesById[update.id], ...update };
      });

      Object.entries(updatesById).forEach(([id, updates]) => {
        updateElement(id, updates);
      });

      lastUpdateTime.current = now;
    }
  }, [updateElement]);

  useEffect(() => {
    const updateSize = () => {
      if (!containerRef.current) return;

      const container = containerRef.current;
      const containerWidth = container.clientWidth;
      const containerHeight = container.clientHeight;

      const scaleX = (containerWidth - 40) / CANVAS_WIDTH;
      const scaleY = (containerHeight - 40) / CANVAS_HEIGHT;
      const newScale = Math.min(scaleX, scaleY, 1);

      setScale(newScale);
      setDimensions({
        width: CANVAS_WIDTH,
        height: CANVAS_HEIGHT,
      });
    };

    const debouncedResize = debounce(updateSize, 100);

    updateSize();
    window.addEventListener('resize', debouncedResize);

    return () => {
      window.removeEventListener('resize', debouncedResize);
      debouncedResize.cancel();
    };
  }, []);

  useEffect(() => {
    return () => {
      if (updateTimeout.current) {
        clearTimeout(updateTimeout.current);
      }
    };
  }, []);

  const handleStageClick = useCallback((e) => {
    if (e.target === e.target.getStage()) {
      deselectAll();
    }
  }, [deselectAll]);

  const handleSelect = useCallback((e, id) => {
    e.cancelBubble = true;
    selectElement(id, e.evt.ctrlKey || e.evt.metaKey);
  }, [selectElement]);

  const handleUpdate = useCallback((id, updates) => {
    batchUpdateElements([{ id, ...updates }]);
  }, [batchUpdateElements]);

  const handleTransformEnd = useCallback((updates) => {
    batchUpdateElements([updates]);
  }, [batchUpdateElements]);

  const elementsLayer = useMemo(() => (
    <Layer>
      {backgroundRect}
      
      {showGrid && (
        <Group>
          {Array.from({ length: Math.ceil(dimensions.width / gridSize) + 1 }).map((_, i) => (
            <Line
              key={`v-${i}`}
              points={[i * gridSize, 0, i * gridSize, dimensions.height]}
              stroke={theme === 'dark' ? '#374151' : '#E5E7EB'}
              strokeWidth={1}
              listening={false}
            />
          ))}
          {Array.from({ length: Math.ceil(dimensions.height / gridSize) + 1 }).map((_, i) => (
            <Line
              key={`h-${i}`}
              points={[0, i * gridSize, dimensions.width, i * gridSize]}
              stroke={theme === 'dark' ? '#374151' : '#E5E7EB'}
              strokeWidth={1}
              listening={false}
            />
          ))}
        </Group>
      )}

      {elements.map((element) => (
        <ElementRenderer
          key={element.id}
          element={element}
          isSelected={selectedElementIds.includes(element.id)}
          onSelect={(e) => handleSelect(e, element.id)}
          onChange={(updates) => handleUpdate(element.id, updates)}
          onTransformEnd={handleTransformEnd}
        />
      ))}
    </Layer>
  ), [
    elements, 
    selectedElementIds, 
    handleSelect, 
    handleUpdate, 
    handleTransformEnd, 
    showGrid, 
    gridSize, 
    dimensions,
    theme,
    backgroundRect
  ]);

  useHotkeys('delete, backspace', () => {
    if (selectedElementIds.length > 0) {
      selectedElementIds.forEach(id => deleteElement(id));
    }
  }, [selectedElementIds, deleteElement]);

  useHotkeys('ctrl+z, cmd+z', (e) => {
    e.preventDefault();
    undo();
  }, [undo]);

  useHotkeys('ctrl+shift+z, cmd+shift+z', (e) => {
    e.preventDefault();
    redo();
  }, [redo]);

  const [{ isOver }, drop] = useDrop({
    accept: 'tool',
    drop: (item, monitor) => {
      const offset = monitor.getClientOffset();
      if (!offset || !stageRef.current) return;

      const stage = stageRef.current;
      if (!stage) return;
      const point = stage.getPointerPosition();

      const centerX = dimensions.width / 2;
      const centerY = dimensions.height / 2;
      const newElement = {
        id: `element-${Date.now()}`,
        type: item.type,
        x: centerX - (item.width || 100) / 2,
        y: centerY - (item.height || 50) / 2,
        width: item.width || 100,
        height: item.height || 50,
        rotation: 0,
        fill: theme === 'dark' ? '#F3F4F6' : '#111827',
      };

      if (item.type === 'text') {
        newElement.text = 'Double click to edit';
        newElement.fontSize = 16;
        newElement.fill = theme === 'dark' ? '#F3F4F6' : '#111827';
      } else if (item.type === 'icon') {
        newElement.icon = '⭐';
        newElement.width = 40;
        newElement.height = 40;
      }

      addElement(newElement);
    },
    collect: (monitor) => ({
      isOver: monitor.isOver(),
    }),
  });

  return (
    <div
      ref={(node) => {
        drop(node);
        containerRef.current = node;
      }}
      className={`relative w-full h-full flex items-center justify-center ${isOver ? 'bg-blue-50 dark:bg-blue-900/20' : ''}`}
    >
      <div
        className="relative"
        style={{
          width: `${dimensions.width}px`,
          height: `${dimensions.height}px`,
          transform: `scale(${scale})`,
          transformOrigin: 'center center',
        }}
      >
        <Stage
          ref={stageRef}
          width={dimensions.width}
          height={dimensions.height}
          onClick={handleStageClick}
          onTap={handleStageClick}
          className="stage-container"
          style={{
            '--grid-size': `${gridSize}px`,
          }}
        >
          {elementsLayer}
        </Stage>
      </div>
    </div>
  );
});

function debounce(func, wait) {
  let timeout;
  const debounced = function () {
    const context = this;
    const args = arguments;
    const later = function () {
      timeout = null;
      func.apply(context, args);
    };
    clearTimeout(timeout);
    timeout = setTimeout(later, wait);
  };

  debounced.cancel = function () {
    clearTimeout(timeout);
  };

  return debounced;
}

export default Canvas;
