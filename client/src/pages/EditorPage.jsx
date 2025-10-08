import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import Split from 'react-split';
import CollaborativeEditor from '../components/CollaborativeEditor';
import FileTree from '../components/FileTree';
import Terminal from '../components/Terminal';
import { useSocket } from '../contexts/SocketContext';
import { 
  Play, 
  Save, 
  Users, 
  MessageSquare, 
  Video, 
  Settings, 
  X, 
  ArrowLeft,
  Share2,
  Download,
  Upload,
  RefreshCw
} from 'lucide-react';
import { toast } from 'react-toastify';
import axios from 'axios';

const EditorPage = () => {
  const { projectId } = useParams();
  const navigate = useNavigate();
  const { socket, joinRoom, leaveRoom, executeCode, activeUsers } = useSocket();
  
  // State
  const [project, setProject] = useState(null);
  const [files, setFiles] = useState([]);
  const [currentFile, setCurrentFile] = useState(null);
  const [code, setCode] = useState('// Start coding here\nconsole.log("Hello, World!");');
  const [output, setOutput] = useState('');
  const [isExecuting, setIsExecuting] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [activeTab, setActiveTab] = useState('console'); // console | terminal
  const [openFiles, setOpenFiles] = useState([]);

  // Load project data
  useEffect(() => {
    const loadProject = async () => {
      try {
        const response = await axios.get(`/api/projects/${projectId}`);
        setProject(response.data.project);
        
        // Initialize file tree
        const initialFiles = response.data.project.files || [
          {
            name: 'src',
            path: '/src',
            type: 'folder',
            children: [
              {
                name: 'index.js',
                path: '/src/index.js',
                type: 'file',
                content: '// Start coding here\nconsole.log("Hello, World!");'
              }
            ]
          },
          {
            name: 'README.md',
            path: '/README.md',
            type: 'file',
            content: '# ' + response.data.project.name + '\n\nStart building your project!'
          }
        ];
        setFiles(initialFiles);
        
        // Open first file
        if (initialFiles[0]?.children?.[0]) {
          handleFileSelect(initialFiles[0].children[0]);
        }
      } catch (error) {
        console.error('Failed to load project:', error);
        toast.error('Failed to load project');
        navigate('/');
      }
    };

    loadProject();
  }, [projectId, navigate]);

  // Join room
  useEffect(() => {
    if (projectId) {
      joinRoom(projectId);
    }

    return () => {
      if (projectId) {
        leaveRoom(projectId);
      }
    };
  }, [projectId, joinRoom, leaveRoom]);

  // File operations
  const handleFileSelect = (file) => {
    if (file.type === 'file') {
      setCurrentFile(file);
      setCode(file.content || '');
      
      // Add to open files if not already there
      if (!openFiles.find(f => f.path === file.path)) {
        setOpenFiles([...openFiles, file]);
      }
    }
  };

  const handleFileClose = (filePath) => {
    const newOpenFiles = openFiles.filter(f => f.path !== filePath);
    setOpenFiles(newOpenFiles);
    
    if (currentFile?.path === filePath && newOpenFiles.length > 0) {
      handleFileSelect(newOpenFiles[newOpenFiles.length - 1]);
    } else if (newOpenFiles.length === 0) {
      setCurrentFile(null);
      setCode('');
    }
  };

  const handleFileCreate = async (parentPath) => {
    const fileName = prompt('Enter file name:');
    if (!fileName) return;

    const newFile = {
      name: fileName,
      path: `${parentPath}/${fileName}`,
      type: fileName.includes('.') ? 'file' : 'folder',
      content: '',
      children: fileName.includes('.') ? undefined : []
    };

    // Update file tree (simplified - in real app would sync with backend)
    toast.success(`Created ${fileName}`);
  };

  const handleFileDelete = async (filePath) => {
    if (confirm('Are you sure you want to delete this file?')) {
      toast.success('File deleted');
    }
  };

  // Code execution
  const handleRunCode = async () => {
    setIsExecuting(true);
    setActiveTab('console');
    setOutput('Running...\n');
    
    try {
      const language = currentFile?.name.endsWith('.py') ? 'python' : 
                      currentFile?.name.endsWith('.js') ? 'javascript' :
                      currentFile?.name.endsWith('.java') ? 'java' : 'javascript';
      
      const result = await executeCode(code, language, '');
      setOutput(result.output || result.error || 'No output');
    } catch (error) {
      setOutput('Execution error: ' + error.message);
    } finally {
      setIsExecuting(false);
    }
  };

  // Save project
  const handleSave = async () => {
    setIsSaving(true);
    try {
      // Update current file content
      if (currentFile) {
        const updateFileContent = (fileList) => {
          return fileList.map(file => {
            if (file.path === currentFile.path) {
              return { ...file, content: code };
            }
            if (file.children) {
              return { ...file, children: updateFileContent(file.children) };
            }
            return file;
          });
        };
        
        const updatedFiles = updateFileContent(files);
        setFiles(updatedFiles);

        // Save to backend
        await axios.put(`/api/projects/${projectId}`, {
          files: updatedFiles
        });
        
        toast.success('Saved successfully');
      }
    } catch (error) {
      console.error('Save error:', error);
      toast.error('Failed to save');
    } finally {
      setIsSaving(false);
    }
  };

  const getLanguageFromFile = (fileName) => {
    if (!fileName) return 'javascript';
    if (fileName.endsWith('.js') || fileName.endsWith('.jsx')) return 'javascript';
    if (fileName.endsWith('.ts') || fileName.endsWith('.tsx')) return 'typescript';
    if (fileName.endsWith('.py')) return 'python';
    if (fileName.endsWith('.java')) return 'java';
    if (fileName.endsWith('.html')) return 'html';
    if (fileName.endsWith('.css')) return 'css';
    if (fileName.endsWith('.json')) return 'json';
    if (fileName.endsWith('.md')) return 'markdown';
    return 'javascript';
  };

  return (
    <div className="h-screen flex flex-col bg-dark-900">
      {/* Top Toolbar */}
      <div className="glass border-b border-dark-700 px-4 py-2 flex items-center justify-between">
        <div className="flex items-center gap-4">
          <button
            onClick={() => navigate('/')}
            className="p-1 hover:bg-dark-700 rounded transition-colors"
          >
            <ArrowLeft className="w-5 h-5 text-gray-400" />
          </button>
          <h2 className="text-lg font-semibold text-white">{project?.name || 'Loading...'}</h2>
          
          <div className="flex items-center gap-2">
            <button
              onClick={handleSave}
              disabled={isSaving}
              className="px-3 py-1.5 bg-green-600 hover:bg-green-700 rounded flex items-center gap-2 text-sm transition-colors disabled:opacity-50"
            >
              <Save className="w-4 h-4" />
              {isSaving ? 'Saving...' : 'Save'}
            </button>
            <button
              onClick={handleRunCode}
              disabled={isExecuting}
              className="px-3 py-1.5 bg-primary-600 hover:bg-primary-700 rounded flex items-center gap-2 text-sm transition-colors disabled:opacity-50"
            >
              <Play className="w-4 h-4" />
              {isExecuting ? 'Running...' : 'Run'}
            </button>
          </div>
        </div>

        <div className="flex items-center gap-3">
          <div className="flex items-center gap-2 px-3 py-1 bg-dark-700 rounded">
            <Users className="w-4 h-4 text-green-400" />
            <span className="text-sm text-gray-300">{activeUsers.length}</span>
          </div>
          <button className="p-2 hover:bg-dark-700 rounded transition-colors">
            <Share2 className="w-5 h-5 text-gray-400" />
          </button>
          <button className="p-2 hover:bg-dark-700 rounded transition-colors">
            <MessageSquare className="w-5 h-5 text-gray-400" />
          </button>
          <button className="p-2 hover:bg-dark-700 rounded transition-colors">
            <Video className="w-5 h-5 text-gray-400" />
          </button>
          <button className="p-2 hover:bg-dark-700 rounded transition-colors">
            <Settings className="w-5 h-5 text-gray-400" />
          </button>
        </div>
      </div>

      {/* Main Content Area */}
      <div className="flex-1 overflow-hidden flex">
        {/* File Tree Sidebar */}
        <div className="w-64 border-r border-dark-700 flex-shrink-0">
          <FileTree
            files={files}
            onFileSelect={handleFileSelect}
            selectedFile={currentFile?.path}
            onFileCreate={handleFileCreate}
            onFileDelete={handleFileDelete}
          />
        </div>

        {/* Editor and Output Panel */}
        <div className="flex-1 flex flex-col overflow-hidden">
          {/* Open Files Tabs */}
          {openFiles.length > 0 && (
            <div className="flex items-center gap-1 px-2 py-1 bg-dark-800 border-b border-dark-700 overflow-x-auto">
              {openFiles.map((file) => (
                <div
                  key={file.path}
                  className={`flex items-center gap-2 px-3 py-1.5 rounded cursor-pointer transition-colors ${
                    currentFile?.path === file.path
                      ? 'bg-dark-900 text-white'
                      : 'bg-dark-700 text-gray-400 hover:bg-dark-600'
                  }`}
                  onClick={() => handleFileSelect(file)}
                >
                  <span className="text-sm">{file.name}</span>
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      handleFileClose(file.path);
                    }}
                    className="hover:text-white"
                  >
                    <X className="w-3 h-3" />
                  </button>
                </div>
              ))}
            </div>
          )}

          {/* Split Pane: Editor / Output */}
          <Split
            sizes={[60, 40]}
            minSize={200}
            expandToMin={false}
            gutterSize={4}
            gutterAlign="center"
            snapOffset={30}
            dragInterval={1}
            direction="vertical"
            className="flex flex-col flex-1"
          >
            {/* Editor */}
            <div className="h-full overflow-hidden">
              {currentFile ? (
                <CollaborativeEditor
                  projectId={projectId}
                  file={currentFile.path}
                  language={getLanguageFromFile(currentFile.name)}
                  value={code}
                  onChange={setCode}
                  theme="vs-dark"
                />
              ) : (
                <div className="h-full flex items-center justify-center bg-dark-900 text-gray-400">
                  <div className="text-center">
                    <p className="text-lg mb-2">No file selected</p>
                    <p className="text-sm">Select a file from the file tree to start editing</p>
                  </div>
                </div>
              )}
            </div>

            {/* Output Panel */}
            <div className="h-full bg-dark-800 border-t border-dark-700 flex flex-col">
              {/* Tabs */}
              <div className="flex items-center gap-1 px-2 border-b border-dark-700">
                <button
                  onClick={() => setActiveTab('console')}
                  className={`px-4 py-2 text-sm transition-colors ${
                    activeTab === 'console'
                      ? 'text-white border-b-2 border-primary-500'
                      : 'text-gray-400 hover:text-gray-300'
                  }`}
                >
                  Console
                </button>
                <button
                  onClick={() => setActiveTab('terminal')}
                  className={`px-4 py-2 text-sm transition-colors ${
                    activeTab === 'terminal'
                      ? 'text-white border-b-2 border-primary-500'
                      : 'text-gray-400 hover:text-gray-300'
                  }`}
                >
                  Terminal
                </button>
              </div>

              {/* Tab Content */}
              <div className="flex-1 overflow-hidden">
                {activeTab === 'console' ? (
                  <pre className="p-4 text-sm text-gray-300 font-mono overflow-auto h-full">
                    {output || 'Click "Run" to execute your code...'}
                  </pre>
                ) : (
                  <Terminal projectId={projectId} socket={socket} />
                )}
              </div>
            </div>
          </Split>
        </div>
      </div>
    </div>
  );
};

export default EditorPage;
