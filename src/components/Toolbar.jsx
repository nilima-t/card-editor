import React, { useCallback, useRef } from 'react';
import { useCanvas } from '../context/CanvasContext';
import { useTheme } from '../context/ThemeContext';
import { useDrag } from 'react-dnd';
import {
  Square, Circle, Type, Image, Star,
  ArrowUp, ArrowDown, Trash2, Layers, Sliders,
  Sun, Moon, Undo2, Redo2, Download,
  Copy as CopyIcon, Scissors, AlignLeft, AlignCenter, AlignRight,
  AlignVerticalJustifyCenter, AlignHorizontalJustifyCenter, Group, Ungroup,
  MousePointer, Link2, Link2Off
} from 'lucide-react';
import { saveAs } from 'file-saver';
import { toPng } from 'html-to-image';
import { jsPDF } from 'jspdf';

const ToolButton = ({ type, icon: Icon, label, width, height }) => {
  const [{ isDragging }, drag] = useDrag(() => ({
    type: 'tool',
    item: { type, width, height },
    collect: (monitor) => ({
      isDragging: !!monitor.isDragging(),
    }),
  }));

  return (
    <button
      ref={drag}
      className={`flex flex-col items-center justify-center p-2 rounded-md hover:bg-gray-100 dark:hover:bg-gray-700 transition-colors ${isDragging ? 'opacity-50' : ''
        }`}
      title={label}
    >
      <Icon className="w-5 h-5 mb-1" />
      <span className="text-xs">{label}</span>
    </button>
  );
};

const Toolbar = ({
  onToggleLayersPanel,
  onTogglePropertiesPanel,
  showLayersPanel,
  showPropertiesPanel,
  gridSize,
  onGridSizeChange,
  snapToGrid,
  onToggleSnapToGrid,
  showGrid,
  onToggleShowGrid
}) => {
  const {
    undo,
    redo,
    clearCanvas,
    state: { elements, selectedElementIds },
    updateElement,
    bringForward,
    bringToFront,
    sendBackward,
    sendToBack,
    groupElements,
    ungroupElements,
    deleteElement,
  } = useCanvas();

  const { theme, toggleTheme } = useTheme();
  const fileInputRef = useRef(null);
  const exportRef = useRef();

  const isMultipleSelected = selectedElementIds.length > 1;

  const handleImageUpload = useCallback((e) => {
    const file = e.target.files[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (event) => {
      const img = new window.Image();
      img.src = event.target.result;

      img.onload = () => {
        const aspectRatio = img.width / img.height;
        const maxWidth = 200;
        const maxHeight = 200;

        let width = maxWidth;
        let height = maxWidth / aspectRatio;

        if (height > maxHeight) {
          height = maxHeight;
          width = maxHeight * aspectRatio;
        }

        updateElement(selectedElementIds[0], {
          type: 'image',
          src: event.target.result,
          width,
          height,
        });
      };
    };

    reader.readAsDataURL(file);
  }, [updateElement, selectedElementIds]);

  const handleExportPNG = useCallback(async () => {
    if (!exportRef.current) return;

    try {
      const dataUrl = await toPng(exportRef.current, {
        backgroundColor: theme === 'dark' ? '#1F2937' : '#FFFFFF',
        pixelRatio: 2,
      });

      saveAs(dataUrl, 'card.png');
    } catch (error) {
      console.error('Error exporting to PNG:', error);
    }
  }, [theme]);

  const handleExportJPEG = useCallback(async () => {
    if (!exportRef.current) return;

    try {
      const dataUrl = await toPng(exportRef.current, {
        backgroundColor: theme === 'dark' ? '#1F2937' : '#FFFFFF',
        pixelRatio: 2,
      });

      const img = new window.Image();
      img.src = dataUrl;

      img.onload = () => {
        const canvas = document.createElement('canvas');
        canvas.width = img.width;
        canvas.height = img.height;

        const ctx = canvas.getContext('2d');
        ctx.fillStyle = theme === 'dark' ? '#1F2937' : '#FFFFFF';
        ctx.fillRect(0, 0, canvas.width, canvas.height);
        ctx.drawImage(img, 0, 0);

        canvas.toBlob((blob) => {
          saveAs(blob, 'card.jpg');
        }, 'image/jpeg', 0.95);
      };
    } catch (error) {
      console.error('Error exporting to JPEG:', error);
    }
  }, [theme]);

  const handleExportPDF = useCallback(async () => {
    if (!exportRef.current) return;

    try {
      const dataUrl = await toPng(exportRef.current, {
        backgroundColor: theme === 'dark' ? '#1F2937' : '#FFFFFF',
        pixelRatio: 2,
      });

      const pdf = new jsPDF({
        orientation: 'landscape',
        unit: 'mm',
      });

      const imgProps = pdf.getImageProperties(dataUrl);
      const pdfWidth = pdf.internal.pageSize.getWidth();
      const pdfHeight = (imgProps.height * pdfWidth) / imgProps.width;

      pdf.addImage(dataUrl, 'PNG', 0, 0, pdfWidth, pdfHeight);
      pdf.save('card.pdf');
    } catch (error) {
      console.error('Error exporting to PDF:', error);
    }
  }, [theme]);

  const handleAlign = useCallback((alignment) => {
    if (selectedElementIds.length === 0) return;

    const selectedElements = elements.filter(el => selectedElementIds.includes(el.id));
    if (selectedElements.length === 0) return;

    const firstElement = selectedElements[0];

    selectedElements.forEach((element, index) => {
      if (index === 0) return;

      const updates = { ...element };

      switch (alignment) {
        case 'left':
          updates.x = firstElement.x;
          break;
        case 'center':
          updates.x = firstElement.x + (firstElement.width - element.width) / 2;
          break;
        case 'right':
          updates.x = firstElement.x + firstElement.width - element.width;
          break;
        case 'top':
          updates.y = firstElement.y;
          break;
        case 'middle':
          updates.y = firstElement.y + (firstElement.height - element.height) / 2;
          break;
        case 'bottom':
          updates.y = firstElement.y + firstElement.height - element.height;
          break;
        default:
          return;
      }

      updateElement(element.id, updates);
    });
  }, [elements, selectedElementIds, updateElement]);

  const handleDistribute = useCallback((direction) => {
    if (selectedElementIds.length < 3) return;

    const selectedElements = [...elements]
      .filter(el => selectedElementIds.includes(el.id))
      .sort((a, b) => (direction === 'horizontal' ? a.x - b.x : a.y - b.y));

    if (selectedElements.length < 3) return;

    const first = selectedElements[0];
    const last = selectedElements[selectedElements.length - 1];

    const start = direction === 'horizontal' ? first.x : first.y;
    const end = direction === 'horizontal'
      ? last.x + last.width
      : last.y + last.height;

    const totalSpace = end - start;
    const elementsWidth = selectedElements.reduce((sum, el) =>
      sum + (direction === 'horizontal' ? el.width : el.height), 0);

    const gap = (totalSpace - elementsWidth) / (selectedElements.length - 1);

    let currentPos = start;

    selectedElements.forEach((element, index) => {
      if (index === 0) {
        currentPos += direction === 'horizontal' ? element.width : element.height;
        return;
      }

      const updates = { ...element };

      if (direction === 'horizontal') {
        updates.x = currentPos;
        currentPos += element.width + gap;
      } else {
        updates.y = currentPos;
        currentPos += element.height + gap;
      }

      updateElement(element.id, updates);
    });
  }, [elements, selectedElementIds, updateElement]);

  return (
    <div className="flex items-center justify-between p-2 border-b dark:border-gray-700">
      <div className="flex items-center space-x-2">

        <div className="flex items-center space-x-1 border-r border-gray-200 dark:border-gray-700 pr-2">
          <ToolButton type="rectangle" icon={Square} label="Rectangle" width={100} height={60} />
          <ToolButton type="circle" icon={Circle} label="Circle" width={60} height={60} />
          <ToolButton type="text" icon={Type} label="Text" width={100} height={40} />
          <ToolButton type="icon" icon={Star} label="Icon" width={40} height={40} />

          <input
            type="file"
            ref={fileInputRef}
            className="hidden"
            accept="image/*"
            onChange={handleImageUpload}
          />
          <button
            className="flex flex-col items-center justify-center p-2 rounded-md hover:bg-gray-100 dark:hover:bg-gray-700 transition-colors"
            onClick={() => fileInputRef.current?.click()}
            title="Insert Image"
          >
            <Image className="w-5 h-5 mb-1" />
            <span className="text-xs">Image</span>
          </button>
        </div>

        <button
          onClick={onToggleShowGrid}
          className={`p-2 rounded-md ${showGrid ? 'bg-blue-100 dark:bg-blue-900/50' : 'hover:bg-gray-100 dark:hover:bg-gray-700'}`}
          title={showGrid ? 'Hide Grid' : 'Show Grid'}
        >
          <Layers className="w-4 h-4" />
        </button>

        <button
          onClick={onToggleSnapToGrid}
          className={`p-2 rounded-md ${snapToGrid ? 'bg-blue-100 dark:bg-blue-900/50' : 'hover:bg-gray-100 dark:hover:bg-gray-700'}`}
          title={snapToGrid ? 'Disable Snap to Grid' : 'Enable Snap to Grid'}
        >
          {snapToGrid ? (
            <Link2 className="w-4 h-4 text-blue-500" />
          ) : (
            <Link2Off className="w-4 h-4" />
          )}
        </button>

        <select
          value={gridSize}
          onChange={(e) => onGridSizeChange(Number(e.target.value))}
          className="text-xs border border-gray-300 dark:border-gray-600 rounded px-2 py-1 bg-white dark:bg-gray-700 text-gray-900 dark:text-white"
          title="Grid Size"
        >
          {[5, 10, 20, 25, 50, 100].map((size) => (
            <option key={size} value={size}>
              {size}px
            </option>
          ))}
        </select>


        <div className="h-8 w-px bg-gray-300 dark:bg-gray-600 mx-2"></div>

        <div className="flex items-center space-x-1 border-r border-gray-200 dark:border-gray-700 px-2">
          <button
            className={`p-2 rounded-md hover:bg-gray-100 dark:hover:bg-gray-700 transition-colors ${selectedElementIds.length === 0 ? 'opacity-50 cursor-not-allowed' : ''
              }`}
            onClick={bringForward}
            disabled={selectedElementIds.length === 0}
            title="Bring Forward"
          >
            <ArrowUp className="w-5 h-5" />
          </button>
          <button
            className={`p-2 rounded-md hover:bg-gray-100 dark:hover:bg-gray-700 transition-colors ${selectedElementIds.length === 0 ? 'opacity-50 cursor-not-allowed' : ''
              }`}
            onClick={bringToFront}
            disabled={selectedElementIds.length === 0}
            title="Bring to Front"
          >
            <ArrowUp className="w-5 h-5" />
          </button>
          <button
            className={`p-2 rounded-md hover:bg-gray-100 dark:hover:bg-gray-700 transition-colors ${selectedElementIds.length === 0 ? 'opacity-50 cursor-not-allowed' : ''
              }`}
            onClick={sendBackward}
            disabled={selectedElementIds.length === 0}
            title="Send Backward"
          >
            <ArrowDown className="w-5 h-5" />
          </button>
          <button
            className={`p-2 rounded-md hover:bg-gray-100 dark:hover:bg-gray-700 transition-colors ${selectedElementIds.length === 0 ? 'opacity-50 cursor-not-allowed' : ''
              }`}
            onClick={sendToBack}
            disabled={selectedElementIds.length === 0}
            title="Send to Back"
          >
            <ArrowDown className="w-5 h-5" />
          </button>

          <div className="h-6 w-px bg-gray-200 dark:bg-gray-700 mx-1" />

          <button
            className={`p-2 rounded-md hover:bg-gray-100 dark:hover:bg-gray-700 transition-colors ${selectedElementIds.length < 2 ? 'opacity-50 cursor-not-allowed' : ''
              }`}
            onClick={groupElements}
            disabled={selectedElementIds.length < 2}
            title="Group"
          >
            <Group className="w-5 h-5" />
          </button>
          <button
            className={`p-2 rounded-md hover:bg-gray-100 dark:hover:bg-gray-700 transition-colors ${selectedElementIds.length === 0 ? 'opacity-50 cursor-not-allowed' : ''
              }`}
            onClick={ungroupElements}
            disabled={selectedElementIds.length === 0}
            title="Ungroup"
          >
            <Ungroup className="w-5 h-5" />
          </button>
          <button
            className={`p-2 rounded-md hover:bg-gray-100 dark:hover:bg-gray-700 transition-colors ${selectedElementIds.length === 0 ? 'opacity-50 cursor-not-allowed' : ''
              }`}
            onClick={() => {
              if (selectedElementIds.length > 0) {
                selectedElementIds.forEach(id => deleteElement(id));
              }
            }}
            disabled={selectedElementIds.length === 0}
            title="Delete"
          >
            <Trash2 className="w-5 h-5" />
          </button>
        </div>

        <div className="flex items-center space-x-1 border-r border-gray-200 dark:border-gray-700 px-2">
          <button
            className={`p-2 rounded-md hover:bg-gray-100 dark:hover:bg-gray-700 transition-colors ${selectedElementIds.length < 2 ? 'opacity-50 cursor-not-allowed' : ''
              }`}
            onClick={() => handleAlign('left')}
            disabled={selectedElementIds.length < 2}
            title="Align Left"
          >
            <AlignLeft className="w-5 h-5" />
          </button>
          <button
            className={`p-2 rounded-md hover:bg-gray-100 dark:hover:bg-gray-700 transition-colors ${selectedElementIds.length < 2 ? 'opacity-50 cursor-not-allowed' : ''
              }`}
            onClick={() => handleAlign('center')}
            disabled={selectedElementIds.length < 2}
            title="Align Center"
          >
            <AlignCenter className="w-5 h-5" />
          </button>
          <button
            className={`p-2 rounded-md hover:bg-gray-100 dark:hover:bg-gray-700 transition-colors ${selectedElementIds.length < 2 ? 'opacity-50 cursor-not-allowed' : ''
              }`}
            onClick={() => handleAlign('right')}
            disabled={selectedElementIds.length < 2}
            title="Align Right"
          >
            <AlignRight className="w-5 h-5" />
          </button>
          <div className="h-6 w-px bg-gray-200 dark:bg-gray-700 mx-1" />
          <button
            className={`p-2 rounded-md hover:bg-gray-100 dark:hover:bg-gray-700 transition-colors ${selectedElementIds.length < 3 ? 'opacity-50 cursor-not-allowed' : ''
              }`}
            onClick={() => handleDistribute('horizontal')}
            disabled={selectedElementIds.length < 3}
            title="Distribute Horizontally"
          >
            <AlignHorizontalJustifyCenter className="w-5 h-5" />
          </button>
          <button
            className={`p-2 rounded-md hover:bg-gray-100 dark:hover:bg-gray-700 transition-colors ${selectedElementIds.length < 3 ? 'opacity-50 cursor-not-allowed' : ''
              }`}
            onClick={() => handleDistribute('vertical')}
            disabled={selectedElementIds.length < 3}
            title="Distribute Vertically"
          >
            <AlignVerticalJustifyCenter className="w-5 h-5" />
          </button>
        </div>
      </div>

      <div className="flex items-center space-x-1">
        <div className="flex items-center space-x-1 border-r border-gray-200 dark:border-gray-700 px-2">
          <button
            className="p-2 rounded-md hover:bg-gray-100 dark:hover:bg-gray-700 transition-colors"
            onClick={undo}
            title="Undo (Ctrl+Z)"
          >
            <Undo2 className="w-5 h-5" />
          </button>
          <button
            className="p-2 rounded-md hover:bg-gray-100 dark:hover:bg-gray-700 transition-colors"
            onClick={redo}
            title="Redo (Ctrl+Shift+Z)"
          >
            <Redo2 className="w-5 h-5" />
          </button>
          <button
            className="p-2 rounded-md hover:bg-gray-100 dark:hover:bg-gray-700 transition-colors"
            onClick={clearCanvas}
            disabled={elements.length === 0}
            title="Clear Canvas"
          >
            <Trash2 className="w-5 h-5" />
          </button>
        </div>

        <div className="flex items-center space-x-1 border-r border-gray-200 dark:border-gray-700 px-2">
          <button
            className={`p-2 rounded-md hover:bg-gray-100 dark:hover:bg-gray-700 transition-colors ${showLayersPanel ? 'bg-gray-100 dark:bg-gray-700' : ''
              }`}
            onClick={onToggleLayersPanel}
            title="Toggle Layers Panel (Ctrl+\, L)"
          >
            <Layers className="w-5 h-5" />
          </button>
          <button
            className={`p-2 rounded-md hover:bg-gray-100 dark:hover:bg-gray-700 transition-colors ${showPropertiesPanel ? 'bg-gray-100 dark:bg-gray-700' : ''
              }`}
            onClick={onTogglePropertiesPanel}
            title="Toggle Properties Panel (Ctrl+\, P)"
          >
            <Sliders className="w-5 h-5" />
          </button>
          <button
            className="p-2 rounded-md hover:bg-gray-100 dark:hover:bg-gray-700 transition-colors"
            onClick={toggleTheme}
            title={`Switch to ${theme === 'dark' ? 'Light' : 'Dark'} Mode`}
          >
            {theme === 'dark' ? (
              <Sun className="w-5 h-5" />
            ) : (
              <Moon className="w-5 h-5" />
            )}
          </button>
        </div>

        <div className="relative group">
          <button
            className="flex items-center px-3 py-2 text-sm font-medium text-white bg-blue-600 rounded-md hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500"
            onClick={() => { }}
          >
            <Download className="w-4 h-4 mr-2" />
            Export
          </button>
          <div className="absolute right-0 z-10 w-40 mt-1 origin-top-right bg-white rounded-md shadow-lg dark:bg-gray-800 ring-1 ring-black ring-opacity-5 focus:outline-none opacity-0 invisible group-hover:opacity-100 group-hover:visible transition-opacity duration-200">
            <div className="py-1">
              <button
                className="flex items-center w-full px-4 py-2 text-sm text-gray-700 hover:bg-gray-100 dark:text-gray-200 dark:hover:bg-gray-700"
                onClick={handleExportPNG}
              >
                <span>PNG</span>
              </button>
              <button
                className="flex items-center w-full px-4 py-2 text-sm text-gray-700 hover:bg-gray-100 dark:text-gray-200 dark:hover:bg-gray-700"
                onClick={handleExportJPEG}
              >
                <span>JPEG</span>
              </button>
              <button
                className="flex items-center w-full px-4 py-2 text-sm text-gray-700 hover:bg-gray-100 dark:text-gray-200 dark:hover:bg-gray-700"
                onClick={handleExportPDF}
              >
                <span>PDF</span>
              </button>
            </div>
          </div>
        </div>
      </div>

      <div className="fixed -top-full -left-full opacity-0">
        <div
          ref={exportRef}
          className="bg-white dark:bg-gray-800"
          style={{
            width: '600px',
            height: '350px',
            position: 'relative',
            overflow: 'hidden',
          }}
        >
          {elements
            .filter(el => el.visible !== false)
            .map((element) => {
              const style = {
                position: 'absolute',
                left: `${element.x}px`,
                top: `${element.y}px`,
                width: `${element.width}px`,
                height: `${element.height}px`,
                transform: `rotate(${element.rotation || 0}deg)`,
                transformOrigin: 'top left',
                opacity: element.opacity !== undefined ? element.opacity : 1,
              };

              switch (element.type) {
                case 'rectangle':
                  return (
                    <div
                      key={element.id}
                      style={{
                        ...style,
                        backgroundColor: element.fill || (theme === 'dark' ? '#4B5563' : '#E5E7EB'),
                        borderRadius: element.cornerRadius ? `${element.cornerRadius}px` : 0,
                      }}
                    />
                  );

                case 'circle':
                  return (
                    <div
                      key={element.id}
                      style={{
                        ...style,
                        backgroundColor: element.fill || (theme === 'dark' ? '#4B5563' : '#E5E7EB'),
                        borderRadius: '50%',
                        width: `${Math.min(element.width, element.height)}px`,
                        height: `${Math.min(element.width, element.height)}px`,
                      }}
                    />
                  );

                case 'text':
                  return (
                    <div
                      key={element.id}
                      style={{
                        ...style,
                        color: element.fill || (theme === 'dark' ? '#F3F4F6' : '#111827'),
                        fontSize: `${element.fontSize || 16}px`,
                        fontFamily: element.fontFamily || 'Inter, sans-serif',
                        fontStyle: element.fontStyle || 'normal',
                        textDecoration: element.textDecoration || '',
                        textAlign: element.textAlign || 'left',
                        padding: '8px',
                        whiteSpace: 'pre-wrap',
                        wordBreak: 'break-word',
                      }}
                    >
                      {element.text || ''}
                    </div>
                  );

                case 'image':
                  return (
                    <img
                      key={element.id}
                      src={element.src}
                      alt=""
                      style={{
                        ...style,
                        objectFit: 'contain',
                      }}
                    />
                  );

                case 'icon':
                  return (
                    <div
                      key={element.id}
                      style={{
                        ...style,
                        backgroundColor: element.fill || (theme === 'dark' ? '#4B5563' : '#E5E7EB'),
                        borderRadius: '4px',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        fontSize: '24px',
                      }}
                    >
                      {element.icon || '?'}
                    </div>
                  );

                default:
                  return null;
              }
            })}
        </div>
      </div>
    </div>
  );
};

export default React.memo(Toolbar);
