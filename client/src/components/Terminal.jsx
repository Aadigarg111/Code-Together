import React, { useEffect, useRef } from 'react';
import { Terminal as XTerm } from 'xterm';
import { FitAddon } from 'xterm-addon-fit';
import { WebLinksAddon } from 'xterm-addon-web-links';

const Terminal = ({ projectId, socket }) => {
  const terminalRef = useRef(null);
  const xtermRef = useRef(null);
  const fitAddonRef = useRef(null);

  useEffect(() => {
    if (!terminalRef.current) return;

    // Create terminal instance
    const xterm = new XTerm({
      cursorBlink: true,
      fontSize: 14,
      fontFamily: 'Menlo, Monaco, "Courier New", monospace',
      theme: {
        background: '#1a1b26',
        foreground: '#a9b1d6',
        cursor: '#c0caf5',
        black: '#32344a',
        red: '#f7768e',
        green: '#9ece6a',
        yellow: '#e0af68',
        blue: '#7aa2f7',
        magenta: '#ad8ee6',
        cyan: '#449dab',
        white: '#787c99',
        brightBlack: '#444b6a',
        brightRed: '#ff7a93',
        brightGreen: '#b9f27c',
        brightYellow: '#ff9e64',
        brightBlue: '#7da6ff',
        brightMagenta: '#bb9af7',
        brightCyan: '#0db9d7',
        brightWhite: '#acb0d0',
      },
      convertEol: true,
      scrollback: 1000,
    });

    // Add addons
    const fitAddon = new FitAddon();
    const webLinksAddon = new WebLinksAddon();
    
    xterm.loadAddon(fitAddon);
    xterm.loadAddon(webLinksAddon);

    // Open terminal
    xterm.open(terminalRef.current);
    fitAddon.fit();

    xtermRef.current = xterm;
    fitAddonRef.current = fitAddon;

    // Welcome message
    xterm.writeln('\x1b[1;32m✓\x1b[0m Terminal connected');
    xterm.writeln('\x1b[90mType commands to execute in the project environment\x1b[0m');
    xterm.write('\r\n$ ');

    // Handle terminal input
    let currentLine = '';
    xterm.onData((data) => {
      const code = data.charCodeAt(0);

      // Handle Enter key
      if (code === 13) {
        xterm.write('\r\n');
        if (currentLine.trim() && socket) {
          socket.emit('terminal:input', {
            projectId,
            command: currentLine.trim(),
          });
        }
        currentLine = '';
        xterm.write('$ ');
      }
      // Handle Backspace
      else if (code === 127) {
        if (currentLine.length > 0) {
          currentLine = currentLine.slice(0, -1);
          xterm.write('\b \b');
        }
      }
      // Handle Ctrl+C
      else if (code === 3) {
        xterm.write('^C\r\n$ ');
        currentLine = '';
        if (socket) {
          socket.emit('terminal:input', {
            projectId,
            command: '\x03', // Send Ctrl+C signal
          });
        }
      }
      // Regular character
      else {
        currentLine += data;
        xterm.write(data);
      }
    });

    // Listen for terminal output from server
    if (socket) {
      socket.on('terminal:output', (data) => {
        if (data.output) {
          xterm.write(data.output);
        }
      });

      socket.on('terminal:error', (data) => {
        if (data.error) {
          xterm.write(`\x1b[1;31m${data.error}\x1b[0m\r\n`);
        }
      });
    }

    // Handle window resize
    const handleResize = () => {
      fitAddon.fit();
    };
    window.addEventListener('resize', handleResize);

    // Cleanup
    return () => {
      window.removeEventListener('resize', handleResize);
      if (socket) {
        socket.off('terminal:output');
        socket.off('terminal:error');
      }
      xterm.dispose();
    };
  }, [projectId, socket]);

  return (
    <div className="h-full bg-[#1a1b26] p-2">
      <div ref={terminalRef} className="h-full" />
    </div>
  );
};

export default Terminal;
