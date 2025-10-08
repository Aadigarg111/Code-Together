import React, { useState } from 'react';
import { ChevronRight, ChevronDown, File, Folder, FolderOpen, Plus, Trash2 } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';

const FileTreeItem = ({ item, onSelect, selectedFile, onDelete, onAdd, level = 0 }) => {
  const [isOpen, setIsOpen] = useState(true);
  const isFolder = item.type === 'folder';
  const isSelected = selectedFile === item.path;

  const handleClick = () => {
    if (isFolder) {
      setIsOpen(!isOpen);
    } else {
      onSelect(item);
    }
  };

  return (
    <div>
      <div
        className={`flex items-center gap-2 px-2 py-1.5 cursor-pointer hover:bg-dark-700 transition-colors ${
          isSelected ? 'bg-dark-700' : ''
        }`}
        style={{ paddingLeft: `${level * 16 + 8}px` }}
        onClick={handleClick}
      >
        {isFolder ? (
          <>
            {isOpen ? (
              <ChevronDown className="w-4 h-4 text-gray-400" />
            ) : (
              <ChevronRight className="w-4 h-4 text-gray-400" />
            )}
            {isOpen ? (
              <FolderOpen className="w-4 h-4 text-blue-400" />
            ) : (
              <Folder className="w-4 h-4 text-blue-400" />
            )}
          </>
        ) : (
          <>
            <span className="w-4" />
            <File className="w-4 h-4 text-gray-400" />
          </>
        )}
        <span className="text-sm text-gray-300 flex-1 truncate">{item.name}</span>
        
        {isFolder && (
          <div className="flex gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
            <button
              onClick={(e) => {
                e.stopPropagation();
                onAdd(item.path);
              }}
              className="p-1 hover:bg-dark-600 rounded"
            >
              <Plus className="w-3 h-3" />
            </button>
          </div>
        )}
      </div>

      <AnimatePresence>
        {isFolder && isOpen && item.children && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.2 }}
          >
            {item.children.map((child) => (
              <FileTreeItem
                key={child.path}
                item={child}
                onSelect={onSelect}
                selectedFile={selectedFile}
                onDelete={onDelete}
                onAdd={onAdd}
                level={level + 1}
              />
            ))}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};

const FileTree = ({ files, onFileSelect, selectedFile, onFileCreate, onFileDelete }) => {
  return (
    <div className="h-full bg-dark-800 border-r border-dark-700 overflow-y-auto">
      <div className="px-3 py-2 border-b border-dark-700 flex items-center justify-between">
        <h3 className="text-sm font-semibold text-gray-300">Files</h3>
        <button
          onClick={() => onFileCreate('/')}
          className="p-1 hover:bg-dark-700 rounded transition-colors"
        >
          <Plus className="w-4 h-4 text-gray-400" />
        </button>
      </div>
      <div className="py-1">
        {files.map((item) => (
          <FileTreeItem
            key={item.path}
            item={item}
            onSelect={onFileSelect}
            selectedFile={selectedFile}
            onDelete={onFileDelete}
            onAdd={onFileCreate}
          />
        ))}
      </div>
    </div>
  );
};

export default FileTree;
