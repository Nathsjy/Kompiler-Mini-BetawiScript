// ============================================================
// CODE OPTIMIZER - BetawiScript (Bahasa Betawi)
// ============================================================
// Melakukan optimasi pada AST untuk menghasilkan kode yang
// lebih efisien. Teknik optimasi yang diimplementasikan:
//
//   1. Constant Folding   - Evaluasi ekspresi konstan pada compile time
//                           Contoh: 3 + 4 → 7
//   2. Constant Propagation - Substitusi variabel konstan
//                           Contoh: bikin x = 5; bikin y = x + 1; → y = 6
//   3. Dead Code Elimination - Hapus kode yang tidak terjangkau
//                           Contoh: kode setelah 'balikin'
//   4. Strength Reduction  - Ganti operasi mahal dengan yang murah
//                           Contoh: x * 2 → x + x, x * 1 → x
//
// Output: Optimized AST + log optimasi yang dilakukan
// ============================================================

class CodeOptimizer {
  constructor() {
    this.optimizations = [];  // Log optimasi yang dilakukan
    this.constants = new Map(); // Untuk constant propagation
  }

  /**
   * Optimasi AST
   * @param {object} ast - Abstract Syntax Tree
   * @returns {{ ast: object, optimizations: Array }}
   */
  optimize(ast) {
    this.optimizations = [];
    this.constants = new Map();

    const optimizedAST = this.optimizeNode(ast);

    return {
      ast: optimizedAST,
      optimizations: this.optimizations
    };
  }

  /**
   * Log optimasi
   */
  log(type, description, before, after) {
    this.optimizations.push({
      type,
      description,
      before: before || '',
      after: after || ''
    });
  }

  /**
   * Deep clone node AST
   */
  clone(node) {
    return JSON.parse(JSON.stringify(node));
  }

  /**
   * Cek apakah node adalah literal konstan
   */
  isLiteral(node) {
    return node && [
      'NumericLiteral', 'StringLiteral', 'BooleanLiteral', 'NullLiteral'
    ].includes(node.type);
  }

  /**
   * Dapatkan nilai dari literal node
   */
  getLiteralValue(node) {
    if (!node) return undefined;
    switch (node.type) {
      case 'NumericLiteral': return node.value;
      case 'StringLiteral':  return node.value;
      case 'BooleanLiteral': return node.value;
      case 'NullLiteral':    return null;
      default: return undefined;
    }
  }

  /**
   * Buat literal node dari nilai
   */
  makeLiteral(value) {
    if (typeof value === 'number') {
      return { type: 'NumericLiteral', value };
    }
    if (typeof value === 'string') {
      return { type: 'StringLiteral', value };
    }
    if (typeof value === 'boolean') {
      return { type: 'BooleanLiteral', value };
    }
    if (value === null) {
      return { type: 'NullLiteral', value: null };
    }
    return null;
  }

  /**
   * Format node ke string untuk logging
   */
  nodeToString(node) {
    if (!node) return 'null';
    switch (node.type) {
      case 'NumericLiteral': return String(node.value);
      case 'StringLiteral': return `"${node.value}"`;
      case 'BooleanLiteral': return node.value ? 'bener' : 'salah';
      case 'NullLiteral': return 'kosong';
      case 'Identifier': return node.name;
      case 'BinaryExpression':
        return `${this.nodeToString(node.left)} ${node.operator} ${this.nodeToString(node.right)}`;
      case 'UnaryExpression':
        return `${node.operator}${this.nodeToString(node.operand)}`;
      default: return `[${node.type}]`;
    }
  }

  // ---- Optimization Methods ----

  optimizeNode(node) {
    if (!node) return node;

    switch (node.type) {
      case 'Program':
        return this.optimizeProgram(node);
      case 'VariableDeclaration':
        return this.optimizeVarDecl(node);
      case 'AssignmentExpression':
        return this.optimizeAssignment(node);
      case 'IfStatement':
        return this.optimizeIfStatement(node);
      case 'WhileStatement':
        return this.optimizeWhileStatement(node);
      case 'ForStatement':
        return this.optimizeForStatement(node);
      case 'BlockStatement':
        return this.optimizeBlock(node);
      case 'ReturnStatement':
        return this.optimizeReturnStatement(node);
      case 'ExpressionStatement':
        return {
          ...node,
          expression: this.optimizeNode(node.expression)
        };
      case 'BinaryExpression':
        return this.optimizeBinaryExpression(node);
      case 'UnaryExpression':
        return this.optimizeUnaryExpression(node);
      case 'CallExpression':
        return this.optimizeCallExpression(node);
      case 'FunctionExpression':
        return this.optimizeFunctionExpression(node);
      case 'MemberExpression':
        return {
          ...node,
          object: this.optimizeNode(node.object),
          index: this.optimizeNode(node.index)
        };
      case 'ArrayExpression':
        return {
          ...node,
          elements: node.elements.map(e => this.optimizeNode(e))
        };
      case 'Identifier':
        return this.optimizeIdentifier(node);
      default:
        return node;
    }
  }

  // ---- Program & Block ----

  optimizeProgram(node) {
    return {
      ...node,
      body: this.optimizeStatements(node.body)
    };
  }

  optimizeBlock(node) {
    return {
      ...node,
      body: this.optimizeStatements(node.body)
    };
  }

  /**
   * Optimasi daftar statement:
   * - Dead Code Elimination: hapus statement setelah return/break/continue
   */
  optimizeStatements(statements) {
    const optimized = [];
    let foundTerminator = false;

    for (const stmt of statements) {
      if (foundTerminator) {
        // Dead code: statement setelah return/break/continue
        this.log(
          'Dead Code Elimination',
          `Menghapus kode yang tidak terjangkau setelah 'balikin'/'berenti'/'lanjut'`,
          this.statementToString(stmt),
          '(dihapus)'
        );
        continue;
      }

      const optimizedStmt = this.optimizeNode(stmt);
      if (optimizedStmt) {
        optimized.push(optimizedStmt);
      }

      // Cek apakah statement ini terminator
      if (stmt.type === 'ReturnStatement' ||
          stmt.type === 'BreakStatement' ||
          stmt.type === 'ContinueStatement') {
        foundTerminator = true;
      }
    }

    return optimized;
  }

  statementToString(stmt) {
    if (!stmt) return '';
    switch (stmt.type) {
      case 'VariableDeclaration':
        return `bikin ${stmt.name} = ...`;
      case 'ExpressionStatement':
        return this.nodeToString(stmt.expression);
      case 'ReturnStatement':
        return `balikin ${stmt.argument ? this.nodeToString(stmt.argument) : ''}`;
      default:
        return `[${stmt.type}]`;
    }
  }

  // ---- Variable Declaration: Constant Propagation ----

  optimizeVarDecl(node) {
    const optimizedValue = this.optimizeNode(node.value);

    // Constant Propagation: simpan nilai konstan
    if (node.isConst && this.isLiteral(optimizedValue)) {
      this.constants.set(node.name, this.getLiteralValue(optimizedValue));
      this.log(
        'Constant Propagation',
        `Menyimpan nilai konstan '${node.name}' = ${this.nodeToString(optimizedValue)} untuk propagasi`,
        `tetep ${node.name} = ${this.nodeToString(optimizedValue)}`,
        `(nilai disimpan untuk substitusi)`
      );
    }

    return {
      ...node,
      value: optimizedValue
    };
  }

  optimizeAssignment(node) {
    // Jika variabel di-assign ulang, hapus dari constants
    if (node.left.type === 'Identifier') {
      this.constants.delete(node.left.name);
    }

    return {
      ...node,
      left: this.optimizeNode(node.left),
      right: this.optimizeNode(node.right)
    };
  }

  // ---- Identifier: Constant Propagation ----

  optimizeIdentifier(node) {
    // Constant Propagation: ganti identifier dengan nilai konstan
    if (this.constants.has(node.name)) {
      const value = this.constants.get(node.name);
      const literal = this.makeLiteral(value);
      if (literal) {
        this.log(
          'Constant Propagation',
          `Mengganti variabel '${node.name}' dengan nilai konstannya`,
          node.name,
          this.nodeToString(literal)
        );
        return literal;
      }
    }
    return node;
  }

  // ---- Binary Expression: Constant Folding & Strength Reduction ----

  optimizeBinaryExpression(node) {
    const left = this.optimizeNode(node.left);
    const right = this.optimizeNode(node.right);
    const op = node.operator;

    // --- Constant Folding ---
    if (this.isLiteral(left) && this.isLiteral(right)) {
      const leftVal = this.getLiteralValue(left);
      const rightVal = this.getLiteralValue(right);
      let result;

      try {
        switch (op) {
          case '+': result = leftVal + rightVal; break;
          case '-': result = leftVal - rightVal; break;
          case '*': result = leftVal * rightVal; break;
          case '/':
            if (rightVal === 0) break; // Jangan fold division by zero
            result = leftVal / rightVal;
            break;
          case '%':
            if (rightVal === 0) break;
            result = leftVal % rightVal;
            break;
          case '==': result = leftVal === rightVal; break;
          case '!=': result = leftVal !== rightVal; break;
          case '<':  result = leftVal < rightVal; break;
          case '>':  result = leftVal > rightVal; break;
          case '<=': result = leftVal <= rightVal; break;
          case '>=': result = leftVal >= rightVal; break;
          case 'dan': result = leftVal && rightVal; break;
          case 'ato': result = leftVal || rightVal; break;
        }
      } catch (e) {
        // Skip folding jika error
      }

      if (result !== undefined) {
        const literal = this.makeLiteral(result);
        if (literal) {
          const beforeStr = `${this.nodeToString(left)} ${op} ${this.nodeToString(right)}`;
          this.log(
            'Constant Folding',
            `Mengevaluasi ekspresi konstan pada compile time`,
            beforeStr,
            this.nodeToString(literal)
          );
          return literal;
        }
      }
    }

    // --- Strength Reduction ---

    // x * 0 → 0
    if (op === '*' && this.isLiteral(right) && this.getLiteralValue(right) === 0) {
      this.log('Strength Reduction', 'x * 0 → 0',
        `${this.nodeToString(left)} * 0`, '0');
      return this.makeLiteral(0);
    }
    if (op === '*' && this.isLiteral(left) && this.getLiteralValue(left) === 0) {
      this.log('Strength Reduction', '0 * x → 0',
        `0 * ${this.nodeToString(right)}`, '0');
      return this.makeLiteral(0);
    }

    // x * 1 → x
    if (op === '*' && this.isLiteral(right) && this.getLiteralValue(right) === 1) {
      this.log('Strength Reduction', 'x * 1 → x',
        `${this.nodeToString(left)} * 1`, this.nodeToString(left));
      return left;
    }
    if (op === '*' && this.isLiteral(left) && this.getLiteralValue(left) === 1) {
      this.log('Strength Reduction', '1 * x → x',
        `1 * ${this.nodeToString(right)}`, this.nodeToString(right));
      return right;
    }

    // x * 2 → x + x
    if (op === '*' && this.isLiteral(right) && this.getLiteralValue(right) === 2) {
      this.log('Strength Reduction', 'x * 2 → x + x',
        `${this.nodeToString(left)} * 2`, `${this.nodeToString(left)} + ${this.nodeToString(left)}`);
      return {
        type: 'BinaryExpression',
        operator: '+',
        left: this.clone(left),
        right: this.clone(left)
      };
    }

    // x + 0 → x
    if (op === '+' && this.isLiteral(right) && this.getLiteralValue(right) === 0) {
      this.log('Strength Reduction', 'x + 0 → x',
        `${this.nodeToString(left)} + 0`, this.nodeToString(left));
      return left;
    }
    if (op === '+' && this.isLiteral(left) && this.getLiteralValue(left) === 0) {
      this.log('Strength Reduction', '0 + x → x',
        `0 + ${this.nodeToString(right)}`, this.nodeToString(right));
      return right;
    }

    // x - 0 → x
    if (op === '-' && this.isLiteral(right) && this.getLiteralValue(right) === 0) {
      this.log('Strength Reduction', 'x - 0 → x',
        `${this.nodeToString(left)} - 0`, this.nodeToString(left));
      return left;
    }

    // x / 1 → x
    if (op === '/' && this.isLiteral(right) && this.getLiteralValue(right) === 1) {
      this.log('Strength Reduction', 'x / 1 → x',
        `${this.nodeToString(left)} / 1`, this.nodeToString(left));
      return left;
    }

    return { ...node, left, right };
  }

  // ---- Unary Expression: Constant Folding ----

  optimizeUnaryExpression(node) {
    const operand = this.optimizeNode(node.operand);

    // Constant Folding untuk unary
    if (this.isLiteral(operand)) {
      const val = this.getLiteralValue(operand);
      let result;

      if (node.operator === '-' && typeof val === 'number') {
        result = -val;
      }
      if (node.operator === 'bukan') {
        result = !val;
      }

      if (result !== undefined) {
        const literal = this.makeLiteral(result);
        if (literal) {
          this.log(
            'Constant Folding',
            `Mengevaluasi operasi unary pada compile time`,
            `${node.operator}${this.nodeToString(operand)}`,
            this.nodeToString(literal)
          );
          return literal;
        }
      }
    }

    // Double negation: bukan bukan x → x
    if (node.operator === 'bukan' && operand.type === 'UnaryExpression' && operand.operator === 'bukan') {
      this.log('Strength Reduction', 'bukan bukan x → x (double negation elimination)',
        `bukan bukan ${this.nodeToString(operand.operand)}`,
        this.nodeToString(operand.operand));
      return operand.operand;
    }

    return { ...node, operand };
  }

  // ---- If Statement: Dead branch elimination ----

  optimizeIfStatement(node) {
    const condition = this.optimizeNode(node.condition);
    const consequent = this.optimizeNode(node.consequent);
    const alternate = node.alternate ? this.optimizeNode(node.alternate) : null;

    // Jika kondisi konstan, eliminasi branch yang mati
    if (this.isLiteral(condition)) {
      const condVal = this.getLiteralValue(condition);
      if (condVal) {
        this.log('Dead Code Elimination',
          `Kondisi 'kalo' selalu bener, menghapus branch 'kaga'`,
          `kalo (${this.nodeToString(condition)}) { ... } kaga { ... }`,
          `{ ... } (branch bener saja)`
        );
        return consequent;
      } else {
        if (alternate) {
          this.log('Dead Code Elimination',
            `Kondisi 'kalo' selalu salah, menghapus branch 'kalo'`,
            `kalo (${this.nodeToString(condition)}) { ... } kaga { ... }`,
            `{ ... } (branch kaga saja)`
          );
          return alternate;
        } else {
          this.log('Dead Code Elimination',
            `Kondisi 'kalo' selalu salah dan tidak ada 'kaga', menghapus seluruh statement`,
            `kalo (${this.nodeToString(condition)}) { ... }`,
            `(dihapus)`
          );
          return null; // hapus seluruh if statement
        }
      }
    }

    return { ...node, condition, consequent, alternate };
  }

  // ---- While Statement ----

  optimizeWhileStatement(node) {
    const condition = this.optimizeNode(node.condition);

    // selama(salah) → dead code
    if (this.isLiteral(condition) && !this.getLiteralValue(condition)) {
      this.log('Dead Code Elimination',
        `Loop 'selama' dengan kondisi selalu salah, menghapus loop`,
        `selama (${this.nodeToString(condition)}) { ... }`,
        `(dihapus)`
      );
      return null;
    }

    const body = this.optimizeNode(node.body);
    return { ...node, condition, body };
  }

  // ---- For Statement ----

  optimizeForStatement(node) {
    return {
      ...node,
      init: this.optimizeNode(node.init),
      condition: this.optimizeNode(node.condition),
      update: this.optimizeNode(node.update),
      body: this.optimizeNode(node.body)
    };
  }

  // ---- Return Statement ----

  optimizeReturnStatement(node) {
    return {
      ...node,
      argument: node.argument ? this.optimizeNode(node.argument) : null
    };
  }

  // ---- Call Expression ----

  optimizeCallExpression(node) {
    return {
      ...node,
      callee: this.optimizeNode(node.callee),
      arguments: node.arguments.map(a => this.optimizeNode(a))
    };
  }

  // ---- Function Expression ----

  optimizeFunctionExpression(node) {
    // Save and restore constants (function has its own scope)
    const savedConstants = new Map(this.constants);

    const body = this.optimizeNode(node.body);

    this.constants = savedConstants;

    return { ...node, body };
  }
}

// ---- Export ----
if (typeof module !== 'undefined' && module.exports) {
  module.exports = { CodeOptimizer };
}
