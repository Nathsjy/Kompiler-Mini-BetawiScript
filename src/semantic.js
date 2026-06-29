// ============================================================
// SEMANTIC ANALYZER - BetawiScript (Bahasa Betawi)
// ============================================================
// Melakukan analisis semantik pada AST:
//   1. Symbol Table  - Track deklarasi variabel & fungsi
//   2. Scope Analysis - Nested scope (global, fungsi, block)
//   3. Type Checking  - Validasi operasi antar tipe
//   4. Error Detection:
//      - Variabel belum dideklarasikan
//      - Variabel dideklarasikan ulang dalam scope sama
//      - 'balikin' di luar fungsi
//      - 'berenti'/'lanjut' di luar loop
//      - Jumlah argumen fungsi salah
//      - Modifikasi konstanta
//
// Output: Annotated AST + daftar error & warning
// ============================================================

class SymbolTable {
  /**
   * @param {SymbolTable|null} parent - Parent scope
   * @param {string} scopeType - Tipe scope: 'global', 'function', 'block'
   */
  constructor(parent = null, scopeType = 'global') {
    this.parent = parent;
    this.scopeType = scopeType;
    this.symbols = new Map();
  }

  /**
   * Deklarasikan simbol di scope ini
   */
  declare(name, info) {
    if (this.symbols.has(name)) {
      return { success: false, reason: `Variabel '${name}' sudah dideklarasikan di scope ini` };
    }
    this.symbols.set(name, {
      name,
      type: info.type || 'unknown',
      isConst: info.isConst || false,
      isFunction: info.isFunction || false,
      paramCount: info.paramCount || 0,
      declaredAt: info.declaredAt || null,
      used: false
    });
    return { success: true };
  }

  /**
   * Cari simbol di scope ini atau parent scope
   */
  lookup(name) {
    if (this.symbols.has(name)) {
      return this.symbols.get(name);
    }
    if (this.parent) {
      return this.parent.lookup(name);
    }
    return null;
  }

  /**
   * Cari simbol HANYA di scope ini (tidak ke parent)
   */
  lookupLocal(name) {
    return this.symbols.get(name) || null;
  }

  /**
   * Tandai simbol sebagai 'used'
   */
  markUsed(name) {
    const symbol = this.lookup(name);
    if (symbol) {
      symbol.used = true;
    }
  }

  /**
   * Cek apakah di dalam scope fungsi
   */
  isInsideFunction() {
    if (this.scopeType === 'function') return true;
    if (this.parent) return this.parent.isInsideFunction();
    return false;
  }

  /**
   * Cek apakah di dalam loop
   */
  isInsideLoop() {
    if (this.scopeType === 'loop') return true;
    if (this.parent) return this.parent.isInsideLoop();
    return false;
  }

  /**
   * Dapatkan semua simbol yang tidak digunakan
   */
  getUnusedSymbols() {
    const unused = [];
    for (const [name, info] of this.symbols) {
      if (!info.used && !info.isFunction) {
        unused.push(name);
      }
    }
    return unused;
  }

  /**
   * Export symbol table untuk visualisasi
   */
  toJSON() {
    const entries = [];
    for (const [name, info] of this.symbols) {
      entries.push({
        name,
        type: info.type,
        isConst: info.isConst,
        isFunction: info.isFunction,
        paramCount: info.paramCount,
        used: info.used
      });
    }
    return {
      scopeType: this.scopeType,
      symbols: entries,
      parent: this.parent ? this.parent.toJSON() : null
    };
  }
}

// ---- Built-in Functions ----
const BUILTIN_FUNCTIONS = {
  'omong':      { paramCount: -1, description: 'Output ke console (print)' },      // variadic
  'tanya':      { paramCount: 1,  description: 'Input dari user (prompt)' },
  'ppianjang':  { paramCount: 1,  description: 'Panjang string/array (length)' },
  'tipe':       { paramCount: 1,  description: 'Cek tipe data (typeof)' },
  'angkain':    { paramCount: 1,  description: 'Konversi ke integer (parseInt)' },
  'desimalin':  { paramCount: 1,  description: 'Konversi ke float (parseFloat)' },
};

class SemanticAnalyzer {
  constructor() {
    this.errors = [];
    this.warnings = [];
    this.currentScope = null;
    this.scopeSnapshots = [];  // Untuk visualisasi
  }

  /**
   * Analisis semantik pada AST
   * @param {object} ast - Abstract Syntax Tree
   * @returns {{ ast, errors, warnings, symbolTable, scopeSnapshots }}
   */
  analyze(ast) {
    this.errors = [];
    this.warnings = [];

    // Buat global scope
    this.currentScope = new SymbolTable(null, 'global');

    // Register built-in functions
    for (const [name, info] of Object.entries(BUILTIN_FUNCTIONS)) {
      this.currentScope.declare(name, {
        type: 'function',
        isFunction: true,
        paramCount: info.paramCount,
        isConst: true
      });
    }

    // Analisis AST
    this.analyzeNode(ast);

    // Check unused variables (warning)
    const unused = this.currentScope.getUnusedSymbols();
    for (const name of unused) {
      this.warnings.push({
        message: `Variabel '${name}' dideklarasikan tapi tidak pernah dipakai`,
        type: 'unused-variable'
      });
    }

    // Snapshot final scope
    this.scopeSnapshots.push({
      label: 'Global Scope (Final)',
      scope: this.currentScope.toJSON()
    });

    return {
      ast: ast, // annotated AST
      errors: this.errors,
      warnings: this.warnings,
      symbolTable: this.currentScope.toJSON(),
      scopeSnapshots: this.scopeSnapshots
    };
  }

  addError(message) {
    this.errors.push({ message, type: 'error' });
  }

  addWarning(message) {
    this.warnings.push({ message, type: 'warning' });
  }

  enterScope(scopeType) {
    this.currentScope = new SymbolTable(this.currentScope, scopeType);
  }

  exitScope() {
    // Check unused variables sebelum keluar scope
    const unused = this.currentScope.getUnusedSymbols();
    for (const name of unused) {
      this.warnings.push({
        message: `Variabel '${name}' dideklarasikan tapi tidak pernah dipakai`,
        type: 'unused-variable'
      });
    }

    // Snapshot scope sebelum exit
    this.scopeSnapshots.push({
      label: `${this.currentScope.scopeType} scope`,
      scope: this.currentScope.toJSON()
    });

    this.currentScope = this.currentScope.parent;
  }

  // ---- Node Analysis ----

  analyzeNode(node) {
    if (!node) return 'unknown';

    switch (node.type) {
      case 'Program':
        return this.analyzeProgram(node);
      case 'VariableDeclaration':
        return this.analyzeVarDecl(node);
      case 'AssignmentExpression':
        return this.analyzeAssignment(node);
      case 'IfStatement':
        return this.analyzeIfStatement(node);
      case 'WhileStatement':
        return this.analyzeWhileStatement(node);
      case 'ForStatement':
        return this.analyzeForStatement(node);
      case 'BlockStatement':
        return this.analyzeBlock(node);
      case 'ReturnStatement':
        return this.analyzeReturnStatement(node);
      case 'BreakStatement':
        return this.analyzeBreakStatement(node);
      case 'ContinueStatement':
        return this.analyzeContinueStatement(node);
      case 'ExpressionStatement':
        return this.analyzeNode(node.expression);
      case 'BinaryExpression':
        return this.analyzeBinaryExpression(node);
      case 'UnaryExpression':
        return this.analyzeUnaryExpression(node);
      case 'CallExpression':
        return this.analyzeCallExpression(node);
      case 'FunctionExpression':
        return this.analyzeFunctionExpression(node);
      case 'MemberExpression':
        return this.analyzeMemberExpression(node);
      case 'ArrayExpression':
        return this.analyzeArrayExpression(node);
      case 'Identifier':
        return this.analyzeIdentifier(node);
      case 'NumericLiteral':
        node.inferredType = 'number';
        return 'number';
      case 'StringLiteral':
        node.inferredType = 'string';
        return 'string';
      case 'BooleanLiteral':
        node.inferredType = 'boolean';
        return 'boolean';
      case 'NullLiteral':
        node.inferredType = 'null';
        return 'null';
      default:
        return 'unknown';
    }
  }

  analyzeProgram(node) {
    for (const stmt of node.body) {
      this.analyzeNode(stmt);
    }
    return 'void';
  }

  analyzeVarDecl(node) {
    // Cek apakah value adalah fungsi
    const isFunction = node.value && node.value.type === 'FunctionExpression';
    const paramCount = isFunction ? node.value.params.length : 0;

    if (isFunction) {
      // Deklarasikan fungsi terlebih dahulu agar rekursi bisa mendeteksi namanya di scope ini
      const result = this.currentScope.declare(node.name, {
        type: 'function',
        isConst: node.isConst,
        isFunction: true,
        paramCount: paramCount
      });

      if (!result.success) {
        this.addError(result.reason);
      }

      // Analisis isi fungsi setelah fungsinya dideklarasikan
      const valueType = this.analyzeNode(node.value);
      node.inferredType = valueType;
      return valueType;
    } else {
      // Untuk variabel biasa, analisis nilainya dulu sebelum dideklarasikan
      const valueType = this.analyzeNode(node.value);

      const result = this.currentScope.declare(node.name, {
        type: valueType,
        isConst: node.isConst,
        isFunction: false,
        paramCount: 0
      });

      if (!result.success) {
        this.addError(result.reason);
      }

      node.inferredType = valueType;
      return valueType;
    }
  }

  analyzeAssignment(node) {
    // Cek target assignment
    if (node.left.type === 'Identifier') {
      const symbol = this.currentScope.lookup(node.left.name);
      if (!symbol) {
        this.addError(`Variabel '${node.left.name}' belum dideklarasikan. Pakai 'bikin' untuk membuat variabel baru`);
      } else if (symbol.isConst) {
        this.addError(`Kagak bisa mengubah konstanta '${node.left.name}' (dideklarasikan dengan 'tetep')`);
      } else {
        this.currentScope.markUsed(node.left.name);
      }
    }

    const rightType = this.analyzeNode(node.right);
    this.analyzeNode(node.left);

    node.inferredType = rightType;
    return rightType;
  }

  analyzeIfStatement(node) {
    const condType = this.analyzeNode(node.condition);

    // Warning jika kondisi bukan boolean
    if (condType !== 'boolean' && condType !== 'unknown') {
      this.addWarning(`Kondisi 'kalo' sebaiknya bertipe boolean, tapi ditemukan tipe '${condType}'`);
    }

    this.enterScope('block');
    this.analyzeNode(node.consequent);
    this.exitScope();

    if (node.alternate) {
      this.enterScope('block');
      this.analyzeNode(node.alternate);
      this.exitScope();
    }

    return 'void';
  }

  analyzeWhileStatement(node) {
    const condType = this.analyzeNode(node.condition);

    if (condType !== 'boolean' && condType !== 'unknown') {
      this.addWarning(`Kondisi 'selama' sebaiknya bertipe boolean, tapi ditemukan tipe '${condType}'`);
    }

    this.enterScope('loop');
    this.analyzeNode(node.body);
    this.exitScope();

    return 'void';
  }

  analyzeForStatement(node) {
    this.enterScope('loop');

    this.analyzeNode(node.init);
    this.analyzeNode(node.condition);
    this.analyzeNode(node.update);
    this.analyzeNode(node.body);

    this.exitScope();
    return 'void';
  }

  analyzeBlock(node) {
    for (const stmt of node.body) {
      this.analyzeNode(stmt);
    }
    return 'void';
  }

  analyzeReturnStatement(node) {
    if (!this.currentScope.isInsideFunction()) {
      this.addError("'balikin' (return) cuma boleh dipakai di dalam fungsi");
    }

    if (node.argument) {
      return this.analyzeNode(node.argument);
    }
    return 'void';
  }

  analyzeBreakStatement(_node) {
    if (!this.currentScope.isInsideLoop()) {
      this.addError("'berenti' (break) cuma boleh dipakai di dalam loop (selama/muter)");
    }
    return 'void';
  }

  analyzeContinueStatement(_node) {
    if (!this.currentScope.isInsideLoop()) {
      this.addError("'lanjut' (continue) cuma boleh dipakai di dalam loop (selama/muter)");
    }
    return 'void';
  }

  analyzeBinaryExpression(node) {
    const leftType = this.analyzeNode(node.left);
    const rightType = this.analyzeNode(node.right);

    const op = node.operator;

    // Type checking untuk operator aritmatika
    if (['+', '-', '*', '/', '%'].includes(op)) {
      if (op === '+') {
        // + bisa untuk string concatenation
        if (leftType === 'string' || rightType === 'string') {
          node.inferredType = 'string';
          return 'string';
        }
      }
      if (leftType !== 'unknown' && rightType !== 'unknown') {
        if (leftType !== 'number' && rightType !== 'number' && op !== '+') {
          this.addError(`Operator '${op}' cuma bisa dipakai untuk angka, tapi ditemukan '${leftType}' dan '${rightType}'`);
        }
      }
      node.inferredType = 'number';
      return 'number';
    }

    // Operator perbandingan
    if (['==', '!=', '<', '>', '<=', '>='].includes(op)) {
      node.inferredType = 'boolean';
      return 'boolean';
    }

    // Operator logika
    if (op === 'dan' || op === 'ato') {
      node.inferredType = 'boolean';
      return 'boolean';
    }

    node.inferredType = 'unknown';
    return 'unknown';
  }

  analyzeUnaryExpression(node) {
    const operandType = this.analyzeNode(node.operand);

    if (node.operator === '-') {
      if (operandType !== 'number' && operandType !== 'unknown') {
        this.addError(`Operator '-' (negasi) cuma bisa dipakai untuk angka, tapi ditemukan '${operandType}'`);
      }
      node.inferredType = 'number';
      return 'number';
    }

    if (node.operator === 'bukan') {
      node.inferredType = 'boolean';
      return 'boolean';
    }

    node.inferredType = 'unknown';
    return 'unknown';
  }

  analyzeCallExpression(node) {
    if (node.callee.type === 'Identifier') {
      const funcName = node.callee.name;
      const symbol = this.currentScope.lookup(funcName);

      if (!symbol) {
        this.addError(`Fungsi '${funcName}' belum dideklarasikan`);
      } else {
        this.currentScope.markUsed(funcName);

        if (!symbol.isFunction && symbol.type !== 'function' && symbol.type !== 'unknown') {
          this.addError(`'${funcName}' bukan fungsi, kagak bisa dipanggil`);
        }

        // Cek jumlah argumen (skip untuk variadic functions: paramCount = -1)
        if (symbol.paramCount >= 0 && node.arguments.length !== symbol.paramCount) {
          this.addWarning(
            `Fungsi '${funcName}' butuh ${symbol.paramCount} argumen, tapi dikasih ${node.arguments.length}`
          );
        }
      }
    } else {
      // Callee adalah expression (misalnya fungsi anonim langsung dipanggil)
      this.analyzeNode(node.callee);
    }

    // Analisis semua argumen
    for (const arg of node.arguments) {
      this.analyzeNode(arg);
    }

    node.inferredType = 'unknown';
    return 'unknown';
  }

  analyzeFunctionExpression(node) {
    this.enterScope('function');

    // Deklarasikan parameter sebagai variabel lokal
    for (const param of node.params) {
      this.currentScope.declare(param, {
        type: 'unknown',
        isConst: false
      });
      // Mark params as used by default
      this.currentScope.markUsed(param);
    }

    // Analisis body
    this.analyzeNode(node.body);

    this.exitScope();

    node.inferredType = 'function';
    return 'function';
  }

  analyzeMemberExpression(node) {
    this.analyzeNode(node.object);
    this.analyzeNode(node.index);
    node.inferredType = 'unknown';
    return 'unknown';
  }

  analyzeArrayExpression(node) {
    for (const elem of node.elements) {
      this.analyzeNode(elem);
    }
    node.inferredType = 'array';
    return 'array';
  }

  analyzeIdentifier(node) {
    const symbol = this.currentScope.lookup(node.name);
    if (!symbol) {
      this.addError(`Variabel '${node.name}' belum dideklarasikan. Pakai 'bikin' untuk membuat variabel baru`);
      node.inferredType = 'unknown';
      return 'unknown';
    }

    this.currentScope.markUsed(node.name);
    node.inferredType = symbol.type;
    return symbol.type;
  }
}

// ---- Export ----
if (typeof module !== 'undefined' && module.exports) {
  module.exports = { SemanticAnalyzer, SymbolTable, BUILTIN_FUNCTIONS };
}
