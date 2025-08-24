import React, { createContext, useContext, useReducer, useCallback, useRef, useMemo, useEffect } from 'react';
import { produce } from 'immer';

const initialState = {
  elements: [],
  selectedElementIds: [],
  history: {
    past: [],
    future: [],
  },
};

const actionTypes = {
  ADD_ELEMENT: 'ADD_ELEMENT',
  UPDATE_ELEMENT: 'UPDATE_ELEMENT',
  BATCH_UPDATE_ELEMENTS: 'BATCH_UPDATE_ELEMENTS',
  DELETE_ELEMENT: 'DELETE_ELEMENT',
  SELECT_ELEMENT: 'SELECT_ELEMENT',
  DESELECT_ELEMENT: 'DESELECT_ELEMENT',
  DESELECT_ALL: 'DESELECT_ALL',
  BRING_FORWARD: 'BRING_FORWARD',
  BRING_TO_FRONT: 'BRING_TO_FRONT',
  SEND_BACKWARD: 'SEND_BACKWARD',
  SEND_TO_BACK: 'SEND_TO_BACK',
  REORDER_LAYERS: 'REORDER_LAYERS',
  UNDO: 'UNDO',
  REDO: 'REDO',
  CLEAR_CANVAS: 'CLEAR_CANVAS',
};

const HISTORY_LIMIT = 20;
const BATCH_UPDATE_THRESHOLD = 50;

const CanvasContext = createContext();

const saveToHistory = (draft) => {
  const past = [...draft.history.past, {
    elements: [...draft.elements],
    selectedElementIds: [...draft.selectedElementIds]
  }];

  if (past.length > HISTORY_LIMIT) {
    past.shift();
  }

  draft.history = {
    past,
    future: []
  };
};

const canvasReducer = produce((draft, action) => {
  const { type, payload } = action;
  const now = performance.now();

  const shouldSaveToHistory = !action._isBatched ||
    !draft._lastHistorySave ||
    now - draft._lastHistorySave > BATCH_UPDATE_THRESHOLD;

  switch (type) {
    case actionTypes.ADD_ELEMENT: {
      const element = {
        ...payload,
        visible: payload.visible !== false,
        locked: payload.locked || false,
      };

      draft.elements.push(element);
      draft.selectedElementIds = [element.id];

      if (shouldSaveToHistory) {
        draft._lastHistorySave = now;
        saveToHistory(draft);
      }
      return;
    }

    case actionTypes.UPDATE_ELEMENT: {
      const { id, updates } = payload;
      const elementIndex = draft.elements.findIndex(el => el.id === id);

      if (elementIndex !== -1) {
        Object.assign(draft.elements[elementIndex], updates);
      }

      if (shouldSaveToHistory) {
        draft._lastHistorySave = now;
        saveToHistory(draft);
      }
      return;
    }

    case actionTypes.BATCH_UPDATE_ELEMENTS: {
      const { updates } = payload;
      const updatesById = new Map();

      updates.forEach(({ id, updates }) => {
        if (!updatesById.has(id)) {
          updatesById.set(id, {});
        }
        Object.assign(updatesById.get(id), updates);
      });

      updatesById.forEach((updates, id) => {
        const elementIndex = draft.elements.findIndex(el => el.id === id);
        if (elementIndex !== -1) {
          Object.assign(draft.elements[elementIndex], updates);
        }
      });

      if (shouldSaveToHistory) {
        draft._lastHistorySave = now;
        saveToHistory(draft);
      }
      return;
    }

    case actionTypes.DELETE_ELEMENT: {
      const { id } = payload;
      draft.elements = draft.elements.filter(el => el.id !== id);
      draft.selectedElementIds = draft.selectedElementIds.filter(selectedId => selectedId !== id);

      draft._lastHistorySave = now;
      saveToHistory(draft);
      return;
    }

    case actionTypes.SELECT_ELEMENT: {
      const { id, multiSelect } = payload;

      if (multiSelect) {
        if (draft.selectedElementIds.includes(id)) {
          draft.selectedElementIds = draft.selectedElementIds.filter(selectedId => selectedId !== id);
        } else {
          draft.selectedElementIds.push(id);
        }
      } else {
        draft.selectedElementIds = [id];
      }
      return;
    }

    case actionTypes.DESELECT_ELEMENT: {
      const { id } = payload;
      draft.selectedElementIds = draft.selectedElementIds.filter(selectedId => selectedId !== id);
      return;
    }

    case actionTypes.DESELECT_ALL: {
      draft.selectedElementIds = [];
      return;
    }

    case actionTypes.BRING_FORWARD: {
      const selectedElements = draft.elements.filter(el =>
        draft.selectedElementIds.includes(el.id)
      );
      const selectedIndices = selectedElements
        .map(el => draft.elements.indexOf(el))
        .sort((a, b) => b - a);

      for (const index of selectedIndices) {
        if (index < draft.elements.length - 1) {
          const [element] = draft.elements.splice(index, 1);
          draft.elements.splice(index + 1, 0, element);
        }
      }

      draft._lastHistorySave = now;
      saveToHistory(draft);
      return;
    }

    case actionTypes.BRING_TO_FRONT: {
      const selectedElements = draft.elements.filter(el =>
        draft.selectedElementIds.includes(el.id)
      );
      const remainingElements = draft.elements.filter(el =>
        !draft.selectedElementIds.includes(el.id)
      );

      draft.elements = [...remainingElements, ...selectedElements];

      draft._lastHistorySave = now;
      saveToHistory(draft);
      return;
    }

    case actionTypes.SEND_BACKWARD: {
      const selectedElements = draft.elements.filter(el =>
        draft.selectedElementIds.includes(el.id)
      );
      const selectedIndices = selectedElements
        .map(el => draft.elements.indexOf(el))
        .sort((a, b) => a - b);

      for (const index of selectedIndices) {
        if (index > 0) {
          const [element] = draft.elements.splice(index, 1);
          draft.elements.splice(index - 1, 0, element);
        }
      }

      draft._lastHistorySave = now;
      saveToHistory(draft);
      return;
    }

    case actionTypes.SEND_TO_BACK: {
      const selectedElements = draft.elements.filter(el =>
        draft.selectedElementIds.includes(el.id)
      );
      const remainingElements = draft.elements.filter(el =>
        !draft.selectedElementIds.includes(el.id)
      );

      draft.elements = [...selectedElements, ...remainingElements];

      draft._lastHistorySave = now;
      saveToHistory(draft);
      return;
    }

    case actionTypes.REORDER_LAYERS: {
      draft.elements = payload.elements;

      draft._lastHistorySave = now;
      saveToHistory(draft);
      return;
    }

    case actionTypes.UNDO: {
      const { past } = draft.history;

      if (past.length === 0) {
        return;
      }

      const previous = past[past.length - 1];
      const newPast = past.slice(0, -1);

      return {
        ...previous,
        history: {
          past: newPast,
          future: [draft, ...draft.history.future].slice(0, HISTORY_LIMIT),
        },
        _lastHistorySave: now,
      };
    }

    case actionTypes.REDO: {
      const { future } = draft.history;

      if (future.length === 0) {
        return;
      }

      const next = future[0];
      const newFuture = future.slice(1);

      return {
        ...next,
        history: {
          past: [...draft.history.past, draft].slice(-HISTORY_LIMIT),
          future: newFuture,
        },
        _lastHistorySave: now,
      };
    }

    case actionTypes.CLEAR_CANVAS: {
      draft.elements = [];
      draft.selectedElementIds = [];

      draft._lastHistorySave = now;
      saveToHistory(draft);
      return;
    }

    default:
      return;
  }
});

export const CanvasProvider = ({ children }) => {
  const [state, dispatch] = useReducer(canvasReducer, initialState);
  const batchUpdatesRef = useRef([]);
  const batchTimeoutRef = useRef();

  const actions = useMemo(() => ({
    addElement: (element) => dispatch({
      type: actionTypes.ADD_ELEMENT,
      payload: element
    }),

    updateElement: (id, updates) => {
      dispatch({
        type: actionTypes.UPDATE_ELEMENT,
        payload: { id, updates }
      });
    },

    batchUpdateElements: (updates) => {
      if (updates.length === 0) return;

      if (updates.length === 1) {
        const { id, ...updates } = updates[0];
        dispatch({
          type: actionTypes.UPDATE_ELEMENT,
          payload: { id, updates },
          _isBatched: true
        });
        return;
      }

      batchUpdatesRef.current.push(...updates);

      if (batchTimeoutRef.current) {
        clearTimeout(batchTimeoutRef.current);
      }

      batchTimeoutRef.current = setTimeout(() => {
        if (batchUpdatesRef.current.length > 0) {
          dispatch({
            type: actionTypes.BATCH_UPDATE_ELEMENTS,
            payload: { updates: [...batchUpdatesRef.current] },
            _isBatched: true
          });
          batchUpdatesRef.current = [];
        }
      }, 50);
    },

    deleteElement: (id) => dispatch({
      type: actionTypes.DELETE_ELEMENT,
      payload: { id }
    }),

    selectElement: (id, multiSelect = false) => dispatch({
      type: actionTypes.SELECT_ELEMENT,
      payload: { id, multiSelect }
    }),

    deselectElement: (id) => dispatch({
      type: actionTypes.DESELECT_ELEMENT,
      payload: { id }
    }),

    deselectAll: () => ({
      type: actionTypes.DESELECT_ALL
    }),

    bringForward: () => dispatch({
      type: actionTypes.BRING_FORWARD
    }),

    bringToFront: () => dispatch({
      type: actionTypes.BRING_TO_FRONT
    }),

    sendBackward: () => dispatch({
      type: actionTypes.SEND_BACKWARD
    }),

    sendToBack: () => dispatch({
      type: actionTypes.SEND_TO_BACK
    }),

    reorderLayers: (elements) => dispatch({
      type: actionTypes.REORDER_LAYERS,
      payload: { elements }
    }),

    undo: () => dispatch({
      type: actionTypes.UNDO
    }),

    redo: () => dispatch({
      type: actionTypes.REDO
    }),

    clearCanvas: () => dispatch({
      type: actionTypes.CLEAR_CANVAS
    }),
  }), []);

  useEffect(() => {
    return () => {
      if (batchTimeoutRef.current) {
        clearTimeout(batchTimeoutRef.current);
      }
    };
  }, []);

  const value = useMemo(() => ({
    state,
    ...actions
  }), [state, actions]);

  return (
    <CanvasContext.Provider value={value}>
      {children}
    </CanvasContext.Provider>
  );
};

export const useCanvas = () => {
  const context = useContext(CanvasContext);
  if (!context) {
    throw new Error('useCanvas must be used within a CanvasProvider');
  }
  return context;
};

export default CanvasContext;
