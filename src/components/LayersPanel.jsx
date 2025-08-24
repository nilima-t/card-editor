import React, { useCallback, useState } from 'react';
import { useCanvas } from '../context/CanvasContext';
import { Eye, EyeOff, Lock, Unlock, GripVertical, Trash2, Copy, Layers } from 'lucide-react';

const LayersPanel = () => {
  const { state, selectElement, updateElement, deleteElement, addElement, reorderLayers } = useCanvas();
  const { elements, selectedElementIds } = state;
  const [draggedId, setDraggedId] = useState(null);

  const handleSelect = useCallback((e, id) => {
    e.stopPropagation();
    selectElement(id, e.ctrlKey || e.metaKey);
  }, [selectElement]);

  const toggleVisibility = useCallback((e, id) => {
    e.stopPropagation();
    const element = elements.find(el => el.id === id);
    if (element) {
      updateElement(id, { visible: element.visible === false ? true : false });
    }
  }, [elements, updateElement]);

  const toggleLock = useCallback((e, id) => {
    e.stopPropagation();
    const element = elements.find(el => el.id === id);
    if (element) {
      updateElement(id, { locked: !element.locked });
    }
  }, [elements, updateElement]);

  const deleteLayer = useCallback((e, id) => {
    e.stopPropagation();
    if (window.confirm('Are you sure you want to delete this layer?')) {
      deleteElement(id);
    }
  }, [deleteElement]);

  const duplicateLayer = useCallback((e, id) => {
    e.stopPropagation();
    const element = elements.find(el => el.id === id);
    if (element) {
      const newElement = {
        ...element,
        id: `element-${Date.now()}`,
        x: (element.x || 0) + 20,
        y: (element.y || 0) + 20,
      };
      delete newElement.isSelected;

      addElement(newElement);
    }
  }, [elements, addElement]);

  const handleDragStart = (e, id) => {
    e.stopPropagation();
    e.dataTransfer.effectAllowed = 'move';
    e.dataTransfer.setData('text/plain', id);
    setDraggedId(id);
    e.currentTarget.classList.add('opacity-50');
  };


  const handleDragOver = (e, id) => {
    e.preventDefault();
    e.stopPropagation();
    e.dataTransfer.dropEffect = 'move';

    if (id !== draggedId) {
      e.currentTarget.classList.add('border-t-2', 'border-blue-500');
    }
  };

  const handleDragLeave = (e) => {
    e.stopPropagation();
    e.currentTarget.classList.remove('border-t-2', 'border-blue-500');
  };

  const handleDragEnd = (e) => {
    e.stopPropagation();
    e.currentTarget.classList.remove('opacity-50');
    setDraggedId(null);
  };

  const handleDrop = (e, targetId) => {
    e.preventDefault();
    e.stopPropagation();
    e.currentTarget.classList.remove('border-t-2', 'border-blue-500');

    const sourceId = e.dataTransfer.getData('text/plain');
    if (!sourceId || sourceId === targetId) return;

    const newElements = [...elements];
    const sourceIndex = newElements.findIndex(el => el.id === sourceId);
    const targetIndex = newElements.findIndex(el => el.id === targetId);

    if (sourceIndex === -1 || targetIndex === -1) return;

    const [movedElement] = newElements.splice(sourceIndex, 1);
    newElements.splice(targetIndex, 0, movedElement);

    reorderLayers(newElements);
  };

  return (
    <div className="w-64 h-full bg-white dark:bg-gray-800 border-l border-gray-200 dark:border-gray-700 flex flex-col">
      <div className="p-3 border-b border-gray-200 dark:border-gray-700 flex items-center justify-between">
        <h3 className="font-medium text-gray-900 dark:text-white">Layers</h3>
        <Layers className="w-5 h-5 text-gray-500" />
      </div>
      <div className="flex-1 overflow-y-auto">
        {elements.length === 0 ? (
          <div className="p-4 text-center text-gray-500 text-sm">
            No layers yet. Add elements to see them here.
          </div>
        ) : (
          <ul className="divide-y divide-gray-200 dark:divide-gray-700">
            {elements.map((element, index) => (
              <li
                key={element.id}
                className={`p-2 hover:bg-gray-100 dark:hover:bg-gray-700 cursor-pointer flex items-center space-x-2
               ${selectedElementIds.includes(element.id) ? 'bg-blue-50 dark:bg-blue-900/30' : ''}
               ${draggedId === element.id ? 'opacity-50' : ''}`}
                onClick={(e) => handleSelect(e, element.id)}
                draggable={!element.locked}
                onDragStart={(e) => !element.locked && handleDragStart(e, element.id)}
                onDragOver={(e) => handleDragOver(e, element.id)}
                onDragLeave={handleDragLeave}
                onDragEnd={handleDragEnd}
                onDrop={(e) => handleDrop(e, element.id)}
                onDragOverCapture={(e) => e.stopPropagation()}
              >
                <GripVertical
                  className={`w-4 h-4 text-gray-400 cursor-move ${element.locked ? 'opacity-30' : ''}`}
                  draggable={false}
                />
                <span className={`flex-1 truncate text-sm ${element.visible === false ? 'opacity-50' : ''}`}>
                  {element.type.charAt(0).toUpperCase() + element.type.slice(1)} {index + 1}
                </span>
                <div className="flex items-center space-x-1">
                  <button
                    onClick={(e) => toggleVisibility(e, element.id)}
                    className="p-1 rounded hover:bg-gray-200 dark:hover:bg-gray-600"
                    title={element.visible !== false ? 'Hide' : 'Show'}
                  >
                    {element.visible !== false ? (
                      <Eye className="w-4 h-4" />
                    ) : (
                      <EyeOff className="w-4 h-4" />
                    )}
                  </button>
                  <button
                    onClick={(e) => toggleLock(e, element.id)}
                    className="p-1 rounded hover:bg-gray-200 dark:hover:bg-gray-600"
                    title={element.locked ? 'Unlock' : 'Lock'}
                  >
                    {element.locked ? (
                      <Lock className="w-4 h-4" />
                    ) : (
                      <Unlock className="w-4 h-4" />
                    )}
                  </button>
                  <button
                    onClick={(e) => duplicateLayer(e, element.id)}
                    className="p-1 rounded hover:bg-gray-200 dark:hover:bg-gray-600"
                    title="Duplicate"
                  >
                    <Copy className="w-4 h-4" />
                  </button>
                  <button
                    onClick={(e) => deleteLayer(e, element.id)}
                    className="p-1 rounded hover:bg-red-100 dark:hover:bg-red-900/50 text-red-500"
                    title="Delete"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
};

export default React.memo(LayersPanel);
