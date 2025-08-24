import React, { useCallback, useEffect, useState, useRef } from 'react';
import { useCanvas } from '../context/CanvasContext';
import { useTheme } from '../context/ThemeContext';
import {
  X, Move, Maximize2, RotateCw, Lock, Unlock, Eye, EyeOff,
  Type as TypeIcon, Image as ImageIcon, Circle, Square, Star,
  AlignLeft, AlignCenter, AlignRight, AlignCenterVertical, AlignCenterHorizontal,
  AlignVerticalJustifyCenter, AlignHorizontalJustifyCenter, Link2, Link2Off,
  Bold, Italic, Underline, AlignJustify, AlignStartVertical, AlignEndVertical, Trash2
} from 'lucide-react';
import { HexColorPicker } from 'react-colorful';
import { debounce } from 'lodash';

const FONT_FAMILIES = [
  { label: 'Inter', value: 'Inter, sans-serif' },
  { label: 'Arial', value: 'Arial, sans-serif' },
  { label: 'Helvetica', value: 'Helvetica, sans-serif' },
  { label: 'Times New Roman', value: 'Times New Roman, serif' },
  { label: 'Georgia', value: 'Georgia, serif' },
  { label: 'Courier New', value: 'Courier New, monospace' },
  { label: 'Verdana', value: 'Verdana, sans-serif' },
  { label: 'Impact', value: 'Impact, sans-serif' },
];

const FONT_SIZES = [8, 9, 10, 11, 12, 14, 16, 18, 20, 22, 24, 26, 28, 32, 36, 40, 48, 56, 64, 72];

const OPACITY_VALUES = [
  { label: '100%', value: 1 },
  { label: '90%', value: 0.9 },
  { label: '80%', value: 0.8 },
  { label: '70%', value: 0.7 },
  { label: '60%', value: 0.6 },
  { label: '50%', value: 0.5 },
  { label: '40%', value: 0.4 },
  { label: '30%', value: 0.3 },
  { label: '20%', value: 0.2 },
  { label: '10%', value: 0.1 },
];

const BORDER_RADIUS_OPTIONS = [
  { label: 'None', value: 0 },
  { label: 'Small', value: 4 },
  { label: 'Medium', value: 8 },
  { label: 'Large', value: 16 },
  { label: 'Full', value: 999 },
];

const getElementIcon = (type) => {
  switch (type) {
    case 'text':
      return <TypeIcon className="w-4 h-4" />;
    case 'image':
      return <ImageIcon className="w-4 h-4" />;
    case 'circle':
      return <Circle className="w-4 h-4" />;
    case 'rectangle':
      return <Square className="w-4 h-4" />;
    case 'icon':
      return <Star className="w-4 h-4" />;
    default:
      return <Square className="w-4 h-4" />;
  }
};

const PropertiesPanel = ({ isVisible, onClose }) => {
  const { theme } = useTheme();
  const {
    state: { elements, selectedElementIds },
    updateElement,
    toggleElementLock,
    toggleElementVisibility,
    deleteElement,
  } = useCanvas();

  const [showColorPicker, setShowColorPicker] = useState(null);
  const colorPickerRef = useRef(null);

  const selectedElement = selectedElementIds.length === 1
    ? elements.find(el => el.id === selectedElementIds[0])
    : null;

  useEffect(() => {
    const handleClickOutside = (event) => {
      if (colorPickerRef.current && !colorPickerRef.current.contains(event.target)) {
        setShowColorPicker(null);
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, []);

  const debouncedUpdate = useCallback(
    debounce((id, updates) => {
      updateElement(id, updates);
    }, 100),
    []
  );

  const handleChange = (key, value) => {
    if (!selectedElement) return;

    if (['x', 'y', 'width', 'height', 'rotation', 'fontSize', 'cornerRadius', 'opacity'].includes(key)) {
      value = parseFloat(value) || 0;
    }

    if (['bold', 'italic', 'underline'].includes(key)) {
      value = !selectedElement[key];
    }

    debouncedUpdate(selectedElement.id, { [key]: value });
  };

  const handleColorChange = (color, key) => {
    if (!selectedElement) return;
    updateElement(selectedElement.id, { [key]: color });
  };

  const toggleProperty = (property) => {
    if (!selectedElement) return;
    updateElement(selectedElement.id, { [property]: !selectedElement[property] });
  };

  const handleToggleLock = () => {
    if (!selectedElement) return;
    toggleElementLock(selectedElement.id);
  };

  const handleToggleVisibility = () => {
    if (!selectedElement) return;
    toggleElementVisibility(selectedElement.id);
  };

  const handleDelete = () => {
    if (!selectedElement) return;
    if (window.confirm('Are you sure you want to delete this element?')) {
      deleteElement(selectedElement.id);
    }
  };

  const renderProperties = () => {
    if (!selectedElement) return null;

    const commonProperties = (
      <>
        <div className="space-y-2">
          <h4 className="text-sm font-medium text-gray-700 dark:text-gray-300 flex items-center">
            <Move className="w-4 h-4 mr-2" />
            Position & Size
          </h4>
          <div className="grid grid-cols-2 gap-2">
            <div>
              <label className="block text-xs text-gray-500 dark:text-gray-400 mb-1">X</label>
              <input
                type="number"
                value={selectedElement.x || 0}
                onChange={(e) => handleChange('x', e.target.value)}
                className="w-full text-sm border border-gray-300 dark:border-gray-600 rounded px-2 py-1 bg-white dark:bg-gray-700 text-gray-900 dark:text-white"
                disabled={selectedElement.locked}
              />
            </div>
            <div>
              <label className="block text-xs text-gray-500 dark:text-gray-400 mb-1">Y</label>
              <input
                type="number"
                value={selectedElement.y || 0}
                onChange={(e) => handleChange('y', e.target.value)}
                className="w-full text-sm border border-gray-300 dark:border-gray-600 rounded px-2 py-1 bg-white dark:bg-gray-700 text-gray-900 dark:text-white"
                disabled={selectedElement.locked}
              />
            </div>
            <div>
              <label className="block text-xs text-gray-500 dark:text-gray-400 mb-1">Width</label>
              <input
                type="number"
                value={selectedElement.width || 0}
                onChange={(e) => handleChange('width', e.target.value)}
                className="w-full text-sm border border-gray-300 dark:border-gray-600 rounded px-2 py-1 bg-white dark:bg-gray-700 text-gray-900 dark:text-white"
                disabled={selectedElement.locked}
              />
            </div>
            <div>
              <label className="block text-xs text-gray-500 dark:text-gray-400 mb-1">Height</label>
              <input
                type="number"
                value={selectedElement.height || 0}
                onChange={(e) => handleChange('height', e.target.value)}
                className="w-full text-sm border border-gray-300 dark:border-gray-600 rounded px-2 py-1 bg-white dark:bg-gray-700 text-gray-900 dark:text-white"
                disabled={selectedElement.locked}
              />
            </div>
            <div>
              <label className="block text-xs text-gray-500 dark:text-gray-400 mb-1">Rotation</label>
              <div className="relative">
                <input
                  type="number"
                  value={selectedElement.rotation || 0}
                  onChange={(e) => handleChange('rotation', e.target.value)}
                  className="w-full text-sm border border-gray-300 dark:border-gray-600 rounded px-2 py-1 bg-white dark:bg-gray-700 text-gray-900 dark:text-white"
                  disabled={selectedElement.locked}
                />
                <span className="absolute right-2 top-1/2 transform -translate-y-1/2 text-xs text-gray-500">°</span>
              </div>
            </div>
            <div>
              <label className="block text-xs text-gray-500 dark:text-gray-400 mb-1">Opacity</label>
              <select
                value={selectedElement.opacity !== undefined ? selectedElement.opacity : 1}
                onChange={(e) => handleChange('opacity', e.target.value)}
                className="w-full text-sm border border-gray-300 dark:border-gray-600 rounded px-2 py-1 bg-white dark:bg-gray-700 text-gray-900 dark:text-white"
                disabled={selectedElement.locked}
              >
                {OPACITY_VALUES.map(({ label, value }) => (
                  <option key={value} value={value}>
                    {label}
                  </option>
                ))}
              </select>
            </div>
          </div>
        </div>
      </>
    );

    const textProperties = selectedElement.type === 'text' && (
      <div className="space-y-4 mt-4">
        <div>
          <h4 className="text-sm font-medium text-gray-700 dark:text-gray-300 mb-2 flex items-center">
            <TypeIcon className="w-4 h-4 mr-2" />
            Text
          </h4>

          <div className="flex flex-wrap gap-1 mb-3 p-1 bg-gray-100 dark:bg-gray-700 rounded">
            <select
              value={selectedElement.fontFamily || 'Inter, sans-serif'}
              onChange={(e) => handleChange('fontFamily', e.target.value)}
              className="text-xs border border-gray-300 dark:border-gray-600 rounded px-1.5 py-1 bg-white dark:bg-gray-700 text-gray-900 dark:text-white"
            >
              {FONT_FAMILIES.map(({ label, value }) => (
                <option key={value} value={value}>
                  {label}
                </option>
              ))}
            </select>

            <select
              value={selectedElement.fontSize || 16}
              onChange={(e) => handleChange('fontSize', e.target.value)}
              className="text-xs border border-gray-300 dark:border-gray-600 rounded px-1.5 py-1 bg-white dark:bg-gray-700 text-gray-900 dark:text-white"
            >
              {FONT_SIZES.map((size) => (
                <option key={size} value={size}>
                  {size}
                </option>
              ))}
            </select>

            <button
              type="button"
              onClick={() => toggleProperty('bold')}
              className={`p-1 rounded ${selectedElement.bold ? 'bg-blue-100 dark:bg-blue-900' : 'hover:bg-gray-200 dark:hover:bg-gray-600'}`}
              title="Bold"
            >
              <Bold className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={() => toggleProperty('italic')}
              className={`p-1 rounded ${selectedElement.italic ? 'bg-blue-100 dark:bg-blue-900' : 'hover:bg-gray-200 dark:hover:bg-gray-600'}`}
              title="Italic"
            >
              <Italic className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={() => toggleProperty('underline')}
              className={`p-1 rounded ${selectedElement.underline ? 'bg-blue-100 dark:bg-blue-900' : 'hover:bg-gray-200 dark:hover:bg-gray-600'}`}
              title="Underline"
            >
              <Underline className="w-4 h-4" />
            </button>

            <div className="border-l border-gray-300 dark:border-gray-600 h-6 mx-1"></div>
            <button
              type="button"
              onClick={() => handleChange('textAlign', 'left')}
              className={`p-1 rounded ${selectedElement.textAlign === 'left' ? 'bg-blue-100 dark:bg-blue-900' : 'hover:bg-gray-200 dark:hover:bg-gray-600'}`}
              title="Align Left"
            >
              <AlignLeft className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={() => handleChange('textAlign', 'center')}
              className={`p-1 rounded ${selectedElement.textAlign === 'center' ? 'bg-blue-100 dark:bg-blue-900' : 'hover:bg-gray-200 dark:hover:bg-gray-600'}`}
              title="Align Center"
            >
              <AlignCenter className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={() => handleChange('textAlign', 'right')}
              className={`p-1 rounded ${selectedElement.textAlign === 'right' ? 'bg-blue-100 dark:bg-blue-900' : 'hover:bg-gray-200 dark:hover:bg-gray-600'}`}
              title="Align Right"
            >
              <AlignRight className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={() => handleChange('textAlign', 'justify')}
              className={`p-1 rounded ${selectedElement.textAlign === 'justify' ? 'bg-blue-100 dark:bg-blue-900' : 'hover:bg-gray-200 dark:hover:bg-gray-600'}`}
              title="Justify"
            >
              <AlignJustify className="w-4 h-4" />
            </button>

            <div className="border-l border-gray-300 dark:border-gray-600 h-6 mx-1"></div>
            <div className="relative">
              <button
                type="button"
                onClick={() => setShowColorPicker(showColorPicker === 'text' ? null : 'text')}
                className="p-1 rounded hover:bg-gray-200 dark:hover:bg-gray-600"
                title="Text Color"
              >
                <div className="w-4 h-4 border border-gray-300 dark:border-gray-500"
                  style={{ backgroundColor: selectedElement.fill || (theme === 'dark' ? '#F3F4F6' : '#111827') }}
                />
              </button>
              {showColorPicker === 'text' && (
                <div
                  ref={colorPickerRef}
                  className="absolute z-10 top-8 left-0 bg-white dark:bg-gray-800 p-2 rounded shadow-lg border border-gray-200 dark:border-gray-700"
                >
                  <HexColorPicker
                    color={selectedElement.fill || (theme === 'dark' ? '#F3F4F6' : '#111827')}
                    onChange={(color) => handleColorChange(color, 'fill')}
                  />
                </div>
              )}
            </div>
          </div>

          <div className="mb-3">
            <label className="block text-xs text-gray-500 dark:text-gray-400 mb-1">Line Height</label>
            <input
              type="range"
              min="1"
              max="3"
              step="0.1"
              value={selectedElement.lineHeight || 1.2}
              onChange={(e) => handleChange('lineHeight', parseFloat(e.target.value))}
              className="w-full h-2 bg-gray-200 rounded-lg appearance-none cursor-pointer dark:bg-gray-700"
            />
            <div className="flex justify-between text-xs text-gray-500 dark:text-gray-400 mt-1">
              <span>1.0</span>
              <span>{selectedElement.lineHeight ? selectedElement.lineHeight.toFixed(1) : '1.2'}</span>
              <span>3.0</span>
            </div>
          </div>

          <div className="mb-3">
            <label className="block text-xs text-gray-500 dark:text-gray-400 mb-1">Letter Spacing</label>
            <input
              type="range"
              min="-5"
              max="20"
              step="0.5"
              value={selectedElement.letterSpacing || 0}
              onChange={(e) => handleChange('letterSpacing', parseFloat(e.target.value))}
              className="w-full h-2 bg-gray-200 rounded-lg appearance-none cursor-pointer dark:bg-gray-700"
            />
            <div className="flex justify-between text-xs text-gray-500 dark:text-gray-400 mt-1">
              <span>-5px</span>
              <span>{selectedElement.letterSpacing || 0}px</span>
              <span>20px</span>
            </div>
          </div>
        </div>
      </div>
    );

    const shapeProperties = (selectedElement.type === 'rectangle' || selectedElement.type === 'circle') && (
      <div className="space-y-2 mt-4">
        <h4 className="text-sm font-medium text-gray-700 dark:text-gray-300 flex items-center">
          <Square className="w-4 h-4 mr-2" />
          Shape
        </h4>

        <div>
          <label className="block text-xs text-gray-500 dark:text-gray-400 mb-1">Background</label>
          <div className="relative">
            <button
              type="button"
              onClick={() => setShowColorPicker(showColorPicker === 'fill' ? null : 'fill')}
              className="w-full flex items-center justify-between px-3 py-1.5 text-sm border border-gray-300 dark:border-gray-600 rounded bg-white dark:bg-gray-700 text-gray-900 dark:text-white"
            >
              <div className="flex items-center">
                <div
                  className="w-4 h-4 rounded-sm mr-2 border border-gray-300 dark:border-gray-500"
                  style={{ backgroundColor: selectedElement.fill || (theme === 'dark' ? '#4B5563' : '#E5E7EB') }}
                />
                <span>{selectedElement.fill || 'Default'}</span>
              </div>
              <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
              </svg>
            </button>
            {showColorPicker === 'fill' && (
              <div
                ref={colorPickerRef}
                className="absolute z-10 top-10 left-0 bg-white dark:bg-gray-800 p-2 rounded shadow-lg border border-gray-200 dark:border-gray-700"
              >
                <HexColorPicker
                  color={selectedElement.fill || (theme === 'dark' ? '#4B5563' : '#E5E7EB')}
                  onChange={(color) => handleColorChange(color, 'fill')}
                />
              </div>
            )}
          </div>
        </div>

        {selectedElement.type === 'rectangle' && (
          <div>
            <label className="block text-xs text-gray-500 dark:text-gray-400 mb-1">Border Radius</label>
            <select
              value={selectedElement.cornerRadius || 0}
              onChange={(e) => handleChange('cornerRadius', parseFloat(e.target.value))}
              className="w-full text-sm border border-gray-300 dark:border-gray-600 rounded px-2 py-1.5 bg-white dark:bg-gray-700 text-gray-900 dark:text-white"
            >
              {BORDER_RADIUS_OPTIONS.map(({ label, value }) => (
                <option key={value} value={value}>
                  {label}
                </option>
              ))}
            </select>
          </div>
        )}
      </div>
    );

    const imageProperties = selectedElement.type === 'image' && (
      <div className="space-y-2 mt-4">
        <h4 className="text-sm font-medium text-gray-700 dark:text-gray-300 flex items-center">
          <ImageIcon className="w-4 h-4 mr-2" />
          Image
        </h4>

        <div>
          <label className="block text-xs text-gray-500 dark:text-gray-400 mb-1">Replace Image</label>
          <input
            type="file"
            accept="image/*"
            onChange={(e) => {
              const file = e.target.files[0];
              if (file) {
                const reader = new FileReader();
                reader.onload = (event) => {
                  updateElement(selectedElement.id, { src: event.target.result });
                };
                reader.readAsDataURL(file);
              }
            }}
            className="w-full text-xs text-gray-500 dark:text-gray-400 file:mr-2 file:py-1 file:px-3 file:rounded file:border-0 file:text-xs file:font-medium file:bg-blue-50 file:text-blue-700 hover:file:bg-blue-100 dark:file:bg-blue-900 dark:file:text-blue-100 dark:hover:file:bg-blue-800"
          />
        </div>
      </div>
    );

    return (
      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center">
            {getElementIcon(selectedElement.type)}
            <h3 className="ml-2 font-medium text-gray-900 dark:text-white capitalize">
              {selectedElement.type || 'Element'}
            </h3>
          </div>
          <div className="flex items-center space-x-1">
            <button
              type="button"
              onClick={handleToggleVisibility}
              className="p-1 text-gray-500 hover:text-gray-700 dark:text-gray-400 dark:hover:text-gray-200"
              title={selectedElement.visible !== false ? 'Hide' : 'Show'}
            >
              {selectedElement.visible !== false ? (
                <Eye className="w-4 h-4" />
              ) : (
                <EyeOff className="w-4 h-4" />
              )}
            </button>
            <button
              type="button"
              onClick={handleToggleLock}
              className="p-1 text-gray-500 hover:text-gray-700 dark:text-gray-400 dark:hover:text-gray-200"
              title={selectedElement.locked ? 'Unlock' : 'Lock'}
            >
              {selectedElement.locked ? (
                <Lock className="w-4 h-4" />
              ) : (
                <Unlock className="w-4 h-4" />
              )}
            </button>
            <button
              type="button"
              onClick={handleDelete}
              className="p-1 text-red-500 hover:text-red-700 dark:text-red-400 dark:hover:text-red-300"
              title="Delete"
            >
              <Trash2 className="w-4 h-4" />
            </button>
          </div>
        </div>

        {commonProperties}

        {textProperties}
        {shapeProperties}
        {imageProperties}
      </div>
    );
  };

  return (
    <div className={`h-full bg-white dark:bg-gray-800 border-l border-gray-200 dark:border-gray-700 w-64 p-4 overflow-y-auto transition-all duration-300 ${isVisible ? 'translate-x-0' : 'translate-x-full'
      }`}>
      <div className="flex items-center justify-between mb-4">
        <h3 className="text-lg font-medium text-gray-900 dark:text-white">Properties</h3>
        <button
          onClick={onClose}
          className="text-gray-400 hover:text-gray-500 dark:hover:text-gray-300"
        >
          <X className="w-5 h-5" />
        </button>
      </div>

      {renderProperties()}
    </div>
  );
};

export default React.memo(PropertiesPanel);
