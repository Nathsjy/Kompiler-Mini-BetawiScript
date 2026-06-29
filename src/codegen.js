// ============================================================
// CODE GENERATOR - BetawiScript (Bahasa Betawi)
// ============================================================
// Mengubah Optimized AST menjadi kode JavaScript yang valid
// dan bisa dieksekusi.
//
// Mapping utama:
//   bikin  → let          tetep  → const
//   kalo   → if           kaga   → else
//   selama → while        muter  → for
//   fungsi → function     balikin → return
//   bener  → true         salah  → false
//   kosong → null         berenti → break
//   lanjut → continue
//   dan    → &&           ato    → ||
//   bukan  → !
//
// Built-in functions:
//   omong()     → console.log()
//   tanya()     → prompt()
//   ppianjang() → .length
//   tipe()      → typeof
//   angkain()   → parseInt()
//   desimalin() → parseFloat()
// ============================================================

class CodeGenerator {
  constructor() {
    this.output = '';
    this.indentLevel = 0;
    this.indentStr = '  '; // 2 spasi per level
  }

  /**
   * Generate JavaScript dari AST
   * @param {object} ast - Optimized AST
   * @returns {{ code: string }}
   */
  generate(ast) {
    this.output = '';
    this.indentLevel = 0;

    this.generateNode(ast);

    return {
      code: this.output.trim()
    };
  }

  // ---- Utility Methods ----

  /** Tambah teks ke output */
  emit(text) {
    this.output += text;
  }

  /** Tambah baris baru dengan indentasi */
  emitLine(text) {
    this.output += this.getIndent() + text + '\n';
  }

  /** Tambah baris kosong */
  emitNewline() {
    this.output += '\n';
  }

  /** Dapatkan string indentasi saat ini */
  getIndent() {
    return this.indentStr.repeat(this.indentLevel);
  }

  /** Naikkan level indentasi */
  indent() {
    this.indentLevel++;
  }

  /** Turunkan level indentasi */
  dedent() {
    this.indentLevel--;
    if (this.indentLevel < 0) this.indentLevel = 0;
  }

  // ---- Node Generation ----

  generateNode(node) {
    if (!node) return;

    switch (node.type) {
      case 'Program':
        this.generateProgram(node);
        break;
      case 'VariableDeclaration':
        this.generateVarDecl(node);
        break;
      case 'AssignmentExpression':
        this.generateAssignment(node);
        break;
      case 'IfStatement':
        this.generateIfStatement(node);
        break;
      case 'WhileStatement':
        this.generateWhileStatement(node);
        break;
      case 'ForStatement':
        this.generateForStatement(node);
        break;
      case 'BlockStatement':
        this.generateBlock(node);
        break;
      case 'ReturnStatement':
        this.generateReturnStatement(node);
        break;
      case 'BreakStatement':
        this.emitLine('break;');
        break;
      case 'ContinueStatement':
        this.emitLine('continue;');
        break;
      case 'ExpressionStatement':
        this.generateExprStatement(node);
        break;
      case 'BinaryExpression':
        this.generateBinaryExpression(node);
        break;
      case 'UnaryExpression':
        this.generateUnaryExpression(node);
        break;
      case 'CallExpression':
        this.generateCallExpression(node);
        break;
      case 'FunctionExpression':
        this.generateFunctionExpression(node);
        break;
      case 'MemberExpression':
        this.generateMemberExpression(node);
        break;
      case 'ArrayExpression':
        this.generateArrayExpression(node);
        break;
      case 'Identifier':
        this.emit(node.name);
        break;
      case 'NumericLiteral':
        this.emit(String(node.value));
        break;
      case 'StringLiteral':
        this.emit(JSON.stringify(node.value));
        break;
      case 'BooleanLiteral':
        this.emit(node.value ? 'true' : 'false');
        break;
      case 'NullLiteral':
        this.emit('null');
        break;
      default:
        this.emit(`/* unknown: ${node.type} */`);
    }
  }

  /** Generate expression sebagai string (tanpa emit ke output) */
  generateExpr(node) {
    const savedOutput = this.output;
    this.output = '';
    this.generateNode(node);
    const result = this.output;
    this.output = savedOutput;
    return result;
  }

  // ---- Program ----

  generateProgram(node) {
    // Header comment
    this.emitLine('// === Generated JavaScript dari BetawiScript ===');
    this.emitLine('// === Dihasilkan oleh Kompiler BetawiScript ===');
    this.emitNewline();

    for (const stmt of node.body) {
      this.generateNode(stmt);
    }
  }

  // ---- Variable Declaration ----
  // bikin x = 5;  → let x = 5;
  // tetep PI = 3.14; → const PI = 3.14;

  generateVarDecl(node) {
    const keyword = node.isConst ? 'const' : 'let';
    const valueStr = this.generateExpr(node.value);
    this.emitLine(`${keyword} ${node.name} = ${valueStr};`);
  }

  // ---- Assignment ----

  generateAssignment(node) {
    const leftStr = this.generateExpr(node.left);
    const rightStr = this.generateExpr(node.right);
    const jsOp = node.operator; // =, +=, -=, *=, /= sama di JS
    this.emit(`${leftStr} ${jsOp} ${rightStr}`);
  }

  // ---- If Statement ----
  // kalo (x > 0) { ... } kaga { ... }
  // → if (x > 0) { ... } else { ... }

  generateIfStatement(node) {
    const condStr = this.generateExpr(node.condition);
    this.emit(this.getIndent() + `if (${condStr}) `);

    // Consequent block
    this.generateInlineBlock(node.consequent);

    // Alternate (else)
    if (node.alternate) {
      if (node.alternate.type === 'IfStatement') {
        // else if
        this.emit(' else ');
        // Don't add indent for else if
        const savedOutput = this.output;
        this.output = '';
        this.generateIfStatementInline(node.alternate);
        const ifStr = this.output;
        this.output = savedOutput;
        this.emit(ifStr);
      } else {
        this.emit(' else ');
        this.generateInlineBlock(node.alternate);
        this.emitNewline();
      }
    } else {
      this.emitNewline();
    }
  }

  /** Generate if statement tanpa leading indent (untuk else if) */
  generateIfStatementInline(node) {
    const condStr = this.generateExpr(node.condition);
    this.emit(`if (${condStr}) `);

    this.generateInlineBlock(node.consequent);

    if (node.alternate) {
      if (node.alternate.type === 'IfStatement') {
        this.emit(' else ');
        this.generateIfStatementInline(node.alternate);
      } else {
        this.emit(' else ');
        this.generateInlineBlock(node.alternate);
        this.emitNewline();
      }
    } else {
      this.emitNewline();
    }
  }

  // ---- While Statement ----
  // selama (x > 0) { ... }
  // → while (x > 0) { ... }

  generateWhileStatement(node) {
    const condStr = this.generateExpr(node.condition);
    this.emit(this.getIndent() + `while (${condStr}) `);
    this.generateInlineBlock(node.body);
    this.emitNewline();
  }

  // ---- For Statement ----
  // muter (bikin i = 0; i < 10; i += 1) { ... }
  // → for (let i = 0; i < 10; i += 1) { ... }

  generateForStatement(node) {
    // Init (VarDecl tanpa semicolon dan newline)
    const initKeyword = node.init.isConst ? 'const' : 'let';
    const initValue = this.generateExpr(node.init.value);
    const initStr = `${initKeyword} ${node.init.name} = ${initValue}`;

    // Condition
    const condStr = this.generateExpr(node.condition);

    // Update
    const updateStr = this.generateExpr(node.update);

    this.emit(this.getIndent() + `for (${initStr}; ${condStr}; ${updateStr}) `);
    this.generateInlineBlock(node.body);
    this.emitNewline();
  }

  // ---- Block ----

  generateBlock(node) {
    this.emitLine('{');
    this.indent();
    for (const stmt of node.body) {
      this.generateNode(stmt);
    }
    this.dedent();
    this.emitLine('}');
  }

  /** Generate block inline (tanpa newline sebelum {) */
  generateInlineBlock(node) {
    if (!node) return;

    if (node.type === 'BlockStatement') {
      this.emit('{\n');
      this.indent();
      for (const stmt of node.body) {
        this.generateNode(stmt);
      }
      this.dedent();
      this.emit(this.getIndent() + '}');
    } else {
      // Single statement (dari optimized if)
      this.emit('{\n');
      this.indent();
      this.generateNode(node);
      this.dedent();
      this.emit(this.getIndent() + '}');
    }
  }

  // ---- Return Statement ----

  generateReturnStatement(node) {
    if (node.argument) {
      const argStr = this.generateExpr(node.argument);
      this.emitLine(`return ${argStr};`);
    } else {
      this.emitLine('return;');
    }
  }

  // ---- Expression Statement ----

  generateExprStatement(node) {
    const exprStr = this.generateExpr(node.expression);
    this.emitLine(`${exprStr};`);
  }

  // ---- Binary Expression ----
  // Mapping operator: dan → &&, ato → ||

  generateBinaryExpression(node) {
    const leftStr = this.generateExpr(node.left);
    const rightStr = this.generateExpr(node.right);

    // Map operator Betawi → JavaScript
    let jsOp;
    switch (node.operator) {
      case 'dan': jsOp = '&&'; break;
      case 'ato': jsOp = '||'; break;
      default:    jsOp = node.operator;
    }

    // Tambah parentheses untuk kejelasan
    const needsParens = this.needsParentheses(node);
    if (needsParens) {
      this.emit(`(${leftStr} ${jsOp} ${rightStr})`);
    } else {
      this.emit(`${leftStr} ${jsOp} ${rightStr}`);
    }
  }

  /** Cek apakah ekspresi perlu dikurung */
  needsParentheses(node) {
    // Untuk binary expression di dalam binary expression lain
    // Kita tambah parens untuk operator logika
    if (node.operator === 'dan' || node.operator === 'ato') {
      return true;
    }
    return false;
  }

  // ---- Unary Expression ----
  // bukan x → !x

  generateUnaryExpression(node) {
    const operandStr = this.generateExpr(node.operand);

    let jsOp;
    switch (node.operator) {
      case 'bukan': jsOp = '!'; break;
      case '-':     jsOp = '-'; break;
      default:      jsOp = node.operator;
    }

    this.emit(`${jsOp}${operandStr}`);
  }

  // ---- Call Expression ----
  // omong("Halo") → console.log("Halo")
  // tanya("Nama?") → prompt("Nama?")

  generateCallExpression(node) {
    const callee = node.callee;
    const args = node.arguments.map(a => this.generateExpr(a));
    const argsStr = args.join(', ');

    // Map built-in functions
    if (callee.type === 'Identifier') {
      switch (callee.name) {
        case 'omong':
          this.emit(`console.log(${argsStr})`);
          return;
        case 'tanya':
          this.emit(`prompt(${argsStr})`);
          return;
        case 'ppianjang':
          if (args.length > 0) {
            this.emit(`${args[0]}.length`);
          } else {
            this.emit(`undefined`);
          }
          return;
        case 'tipe':
          if (args.length > 0) {
            this.emit(`typeof ${args[0]}`);
          } else {
            this.emit(`undefined`);
          }
          return;
        case 'angkain':
          this.emit(`parseInt(${argsStr})`);
          return;
        case 'desimalin':
          this.emit(`parseFloat(${argsStr})`);
          return;
        default:
          // User-defined function
          this.emit(`${callee.name}(${argsStr})`);
          return;
      }
    }

    // Callee is an expression
    const calleeStr = this.generateExpr(callee);
    this.emit(`${calleeStr}(${argsStr})`);
  }

  // ---- Function Expression ----
  // fungsi(x, y) { ... } → function(x, y) { ... }

  generateFunctionExpression(node) {
    const params = node.params.join(', ');
    this.emit(`function(${params}) `);
    this.generateInlineBlock(node.body);
  }

  // ---- Member Expression ----
  // arr[0] → arr[0]

  generateMemberExpression(node) {
    const objStr = this.generateExpr(node.object);
    const idxStr = this.generateExpr(node.index);
    this.emit(`${objStr}[${idxStr}]`);
  }

  // ---- Array Expression ----
  // [1, 2, 3] → [1, 2, 3]

  generateArrayExpression(node) {
    const elements = node.elements.map(e => this.generateExpr(e));
    this.emit(`[${elements.join(', ')}]`);
  }
}

// ---- Export ----
if (typeof module !== 'undefined' && module.exports) {
  module.exports = { CodeGenerator };
}
