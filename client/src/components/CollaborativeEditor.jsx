import React, { useRef, useEffect, useState, useCallback } from 'react';
import Editor from '@monaco-editor/react';
import { useSocket } from '../contexts/SocketContext';
import { debounce } from '../utils/helpers';

const CollaborativeEditor = ({ 
  projectId, 
  file, 
  language = 'javascript',
  value,
  onChange,
  theme = 'vs-dark'
}) => {
  const editorRef = useRef(null);
  const monacoRef = useRef(null);
  const [decorations, setDecorations] = useState([]);
  const [cursors, setCursors] = useState(new Map());
  const { socket, sendCodeChange, sendCursorMove, sendSelection, activeUsers } = useSocket();

  const handleEditorDidMount = (editor, monaco) => {
    editorRef.current = editor;
    monacoRef.current = monaco;

    // Enable advanced features
    editor.updateOptions({
      fontSize: 14,
      fontFamily: 'Fira Code, Consolas, Monaco, monospace',
      fontLigatures: true,
      minimap: { enabled: true },
      scrollBeyondLastLine: false,
      wordWrap: 'on',
      automaticLayout: true,
      suggestOnTriggerCharacters: true,
      quickSuggestions: true,
      formatOnPaste: true,
      formatOnType: true,
      tabSize: 2,
      insertSpaces: true,
      renderWhitespace: 'boundary',
      lineNumbers: 'on',
      folding: true,
      bracketPairColorization: { enabled: true },
      guides: {
        bracketPairs: true,
        indentation: true,
      },
    });

    // Cursor position change
    editor.onDidChangeCursorPosition((e) => {
      debouncedCursorMove(e.position);
    });

    // Selection change
    editor.onDidChangeCursorSelection((e) => {
      if (!e.selection.isEmpty()) {
        debouncedSelectionChange(e.selection);
      }
    });

    // Content change
    editor.onDidChangeModelContent((e) => {
      const newValue = editor.getValue();
      onChange(newValue);

      // Send operations to server
      e.changes.forEach((change) => {
        const operation = {
          type: change.text ? 'insert' : 'delete',
          position: change.rangeOffset,
          content: change.text || change.text,
          range: change.range,
        };

        sendCodeChange(projectId, operation, file, 0);
      });
    });
  };

  const debouncedCursorMove = useCallback(
    debounce((position) => {
      sendCursorMove(projectId, {
        line: position.lineNumber,
        column: position.column,
      }, file);
    }, 100),
    [projectId, file]
  );

  const debouncedSelectionChange = useCallback(
    debounce((selection) => {
      sendSelection(projectId, {
        start: {
          line: selection.startLineNumber,
          column: selection.startColumn,
        },
        end: {
          line: selection.endLineNumber,
          column: selection.endColumn,
        },
      }, file);
    }, 100),
    [projectId, file]
  );

  // Listen for remote updates
  useEffect(() => {
    if (!socket) return;

    socket.on('code-update', (data) => {
      if (data.file === file && editorRef.current) {
        const editor = editorRef.current;
        const monaco = monacoRef.current;

        // Apply remote operation
        const { operation } = data;
        if (operation.type === 'insert') {
          const position = editor.getModel().getPositionAt(operation.position);
          editor.executeEdits('remote', [{
            range: new monaco.Range(
              position.lineNumber,
              position.column,
              position.lineNumber,
              position.column
            ),
            text: operation.content,
          }]);
        } else if (operation.type === 'delete') {
          const startPos = editor.getModel().getPositionAt(operation.position);
          const endPos = editor.getModel().getPositionAt(
            operation.position + operation.content.length
          );
          editor.executeEdits('remote', [{
            range: new monaco.Range(
              startPos.lineNumber,
              startPos.column,
              endPos.lineNumber,
              endPos.column
            ),
            text: '',
          }]);
        }
      }
    });

    socket.on('cursor-update', (data) => {
      if (data.cursor.file === file) {
        setCursors((prev) => {
          const newCursors = new Map(prev);
          newCursors.set(data.socketId, {
            position: data.cursor,
            user: data.user,
          });
          return newCursors;
        });
      }
    });

    socket.on('selection-update', (data) => {
      if (data.selection?.file === file) {
        setCursors((prev) => {
          const newCursors = new Map(prev);
          const existing = newCursors.get(data.socketId) || {};
          newCursors.set(data.socketId, {
            ...existing,
            selection: data.selection,
            user: data.user,
          });
          return newCursors;
        });
      }
    });

    return () => {
      socket.off('code-update');
      socket.off('cursor-update');
      socket.off('selection-update');
    };
  }, [socket, file, projectId]);

  // Render remote cursors and selections
  useEffect(() => {
    if (!editorRef.current || !monacoRef.current) return;

    const editor = editorRef.current;
    const monaco = monacoRef.current;
    const newDecorations = [];

    cursors.forEach((cursorData, socketId) => {
      const { position, selection, user } = cursorData;

      // Render cursor
      if (position) {
        newDecorations.push({
          range: new monaco.Range(
            position.line,
            position.column,
            position.line,
            position.column
          ),
          options: {
            className: 'remote-cursor',
            stickiness: monaco.editor.TrackedRangeStickiness.NeverGrowsWhenTypingAtEdges,
            beforeContentClassName: 'remote-cursor-marker',
            glyphMarginClassName: 'remote-cursor-glyph',
            hoverMessage: { value: `**${user.username}**` },
          },
        });
      }

      // Render selection
      if (selection) {
        newDecorations.push({
          range: new monaco.Range(
            selection.start.line,
            selection.start.column,
            selection.end.line,
            selection.end.column
          ),
          options: {
            className: 'remote-selection',
            stickiness: monaco.editor.TrackedRangeStickiness.NeverGrowsWhenTypingAtEdges,
            inlineClassName: `remote-selection-inline`,
            style: `background-color: ${user.color}40;`,
          },
        });
      }
    });

    const decorationIds = editor.deltaDecorations(
      decorations,
      newDecorations
    );
    setDecorations(decorationIds);
  }, [cursors]);

  return (
    <div className="relative w-full h-full">
      <Editor
        height="100%"
        language={language}
        value={value}
        theme={theme}
        onMount={handleEditorDidMount}
        options={{
          readOnly: false,
        }}
      />
      {/* Active users indicator */}
      <div className="absolute top-2 right-2 flex gap-2 z-10">
        {activeUsers.map((user, index) => (
          <div
            key={user.userId}
            className="w-8 h-8 rounded-full border-2 border-white shadow-lg"
            style={{ backgroundColor: user.color }}
            title={user.username}
          >
            {user.avatar ? (
              <img
                src={user.avatar}
                alt={user.username}
                className="w-full h-full rounded-full"
              />
            ) : (
              <div className="w-full h-full flex items-center justify-center text-white text-xs font-bold">
                {user.username.charAt(0).toUpperCase()}
              </div>
            )}
          </div>
        ))}
      </div>
    </div>
  );
};

export default CollaborativeEditor;
