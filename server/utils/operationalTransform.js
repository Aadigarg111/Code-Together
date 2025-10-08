// Operational Transformation for real-time collaborative editing
// Based on the OT algorithm for conflict-free collaborative editing

class Operation {
  constructor(type, position, content = '') {
    this.type = type; // 'insert' or 'delete'
    this.position = position;
    this.content = content;
  }
}

/**
 * Transform operation against another operation
 * This is the core OT function that resolves conflicts
 */
function transformOperation(op1, op2) {
  // Insert vs Insert
  if (op1.type === 'insert' && op2.type === 'insert') {
    if (op1.position < op2.position) {
      return op1;
    } else if (op1.position > op2.position) {
      return new Operation('insert', op1.position + op2.content.length, op1.content);
    } else {
      // Same position - use tie-breaking (could be client ID based)
      return new Operation('insert', op1.position + op2.content.length, op1.content);
    }
  }

  // Insert vs Delete
  if (op1.type === 'insert' && op2.type === 'delete') {
    if (op1.position <= op2.position) {
      return op1;
    } else if (op1.position > op2.position + op2.content.length) {
      return new Operation('insert', op1.position - op2.content.length, op1.content);
    } else {
      return new Operation('insert', op2.position, op1.content);
    }
  }

  // Delete vs Insert
  if (op1.type === 'delete' && op2.type === 'insert') {
    if (op1.position < op2.position) {
      return op1;
    } else if (op1.position >= op2.position) {
      return new Operation('delete', op1.position + op2.content.length, op1.content);
    }
  }

  // Delete vs Delete
  if (op1.type === 'delete' && op2.type === 'delete') {
    if (op1.position < op2.position) {
      return op1;
    } else if (op1.position >= op2.position + op2.content.length) {
      return new Operation('delete', op1.position - op2.content.length, op1.content);
    } else {
      // Overlapping deletes
      const offset = op2.position - op1.position;
      if (offset >= 0) {
        const newLength = Math.max(0, op1.content.length - offset - op2.content.length);
        if (newLength === 0) return null;
        return new Operation('delete', op2.position, op1.content.substring(0, newLength));
      } else {
        const newLength = Math.max(0, op1.content.length + offset);
        if (newLength === 0) return null;
        return new Operation('delete', op1.position, op1.content.substring(-offset));
      }
    }
  }

  return op1;
}

/**
 * Apply an operation to a document
 */
function applyOperation(document, operation) {
  if (!operation) return document;

  switch (operation.type) {
    case 'insert':
      return (
        document.substring(0, operation.position) +
        operation.content +
        document.substring(operation.position)
      );

    case 'delete':
      return (
        document.substring(0, operation.position) +
        document.substring(operation.position + operation.content.length)
      );

    default:
      return document;
  }
}

/**
 * Compose two operations into one
 */
function composeOperations(op1, op2) {
  if (op1.type === 'insert' && op2.type === 'insert') {
    if (op1.position + op1.content.length === op2.position) {
      return new Operation('insert', op1.position, op1.content + op2.content);
    }
  }

  if (op1.type === 'delete' && op2.type === 'delete') {
    if (op1.position === op2.position) {
      return new Operation('delete', op1.position, op1.content + op2.content);
    }
  }

  return null;
}

/**
 * Invert an operation
 */
function invertOperation(operation) {
  switch (operation.type) {
    case 'insert':
      return new Operation('delete', operation.position, operation.content);
    case 'delete':
      return new Operation('insert', operation.position, operation.content);
    default:
      return null;
  }
}

/**
 * Convert editor changes to operations
 */
function editorChangeToOperation(change) {
  const { from, to, text } = change;
  
  // Calculate position (assuming line-column to offset conversion)
  const position = from.line * 1000 + from.ch; // Simple approximation
  
  if (text.length === 0) {
    // Deletion
    const deletedLength = (to.line - from.line) * 1000 + (to.ch - from.ch);
    return new Operation('delete', position, ''.padEnd(deletedLength, ' '));
  } else {
    // Insertion
    return new Operation('insert', position, text.join('\n'));
  }
}

/**
 * Transform a client operation against server operations
 */
function transformAgainstServerOps(clientOp, serverOps) {
  let transformed = clientOp;
  
  for (const serverOp of serverOps) {
    transformed = transformOperation(transformed, serverOp);
    if (!transformed) break;
  }
  
  return transformed;
}

/**
 * Selection transformation
 */
function transformSelection(selection, operation) {
  const { start, end } = selection;
  
  const transformPosition = (pos) => {
    if (operation.type === 'insert') {
      if (pos >= operation.position) {
        return pos + operation.content.length;
      }
    } else if (operation.type === 'delete') {
      if (pos > operation.position + operation.content.length) {
        return pos - operation.content.length;
      } else if (pos > operation.position) {
        return operation.position;
      }
    }
    return pos;
  };

  return {
    start: transformPosition(start),
    end: transformPosition(end)
  };
}

module.exports = {
  Operation,
  transformOperation,
  applyOperation,
  composeOperations,
  invertOperation,
  editorChangeToOperation,
  transformAgainstServerOps,
  transformSelection
};
