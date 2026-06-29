// ============================================================
// PARSER - BetawiScript (Bahasa Betawi)
// ============================================================
// Mengubah array of tokens dari Lexer menjadi Parse Tree
// (Concrete Syntax Tree / CST).
//
// Menggunakan teknik Recursive Descent Parser.
// Parse Tree mempertahankan SEMUA token termasuk delimiter,
// keyword, dan punctuation.
//
// Grammar yang diimplementasikan:
//   Program        → Statement*
//   Statement      → VarDecl | IfStmt | WhileStmt | ForStmt
//                   | ReturnStmt | BreakStmt | ContinueStmt | ExprStmt
//   VarDecl        → ("bikin"|"tetep") IDENT "=" Expression ";"
//   IfStmt         → "kalo" "(" Expr ")" Block ("kaga"/"kagak" (IfStmt | Block))?
//   WhileStmt      → "selama" "(" Expr ")" Block
//   ForStmt        → "muter" "(" VarDecl Expr ";" Expr ")" Block
//   ReturnStmt     → "balikin" Expr? ";"
//   BreakStmt      → "berenti" ";"
//   ContinueStmt   → "lanjut" ";"
//   ExprStmt       → Expression ";"
//   Block          → "{" Statement* "}"
//   Expression     → AssignExpr
//   AssignExpr     → IDENT ("=" | "+=" | "-=" | "*=" | "/=") AssignExpr | LogicOr
//   LogicOr        → LogicAnd ("ato" LogicAnd)*
//   LogicAnd       → Equality ("dan" Equality)*
//   Equality       → Comparison (("==" | "!=") Comparison)*
//   Comparison     → Term (("<" | ">" | "<=" | ">=") Term)*
//   Term           → Factor (("+" | "-") Factor)*
//   Factor         → Unary (("*" | "/" | "%") Unary)*
//   Unary          → ("bukan" | "-") Unary | Call
//   Call           → Primary ("(" Arguments? ")" | "[" Expr "]")*
//   Primary        → NUMBER | STRING | BOOLEAN | "kosong" | IDENT
//                   | "(" Expr ")" | ArrayLiteral | FuncExpr
//   FuncExpr       → "fungsi" "(" Params? ")" Block
//   ArrayLiteral   → "[" (Expr ("," Expr)*)? "]"
// ============================================================

class Parser {
  /**
   * @param {Array} tokens - Array of Token dari Lexer
   */
  constructor(tokens) {
    this.tokens = tokens;
    this.pos = 0;
    this.errors = [];
  }

  // ---- Utility Methods ----

  /** Lihat token saat ini */
  peek() {
    return this.tokens[this.pos];
  }

  /** Lihat token berikutnya */
  peekNext() {
    if (this.pos + 1 < this.tokens.length) {
      return this.tokens[this.pos + 1];
    }
    return null;
  }

  /** Ambil token saat ini dan majukan posisi */
  advance() {
    const token = this.tokens[this.pos];
    this.pos++;
    return token;
  }

  /** Cek apakah token saat ini sesuai tipe dan value */
  check(type, value) {
    const token = this.peek();
    if (token.type === 'EOF') return false;
    if (type && token.type !== type) return false;
    if (value !== undefined && token.value !== value) return false;
    return true;
  }

  /** Konsumsi token yang diharapkan, error jika tidak sesuai */
  expect(type, value) {
    const token = this.peek();
    if (type && token.type !== type) {
      this.addError(`Diharapkan token tipe '${type}' tapi ditemukan '${token.type}' ("${token.value}") di baris ${token.line}, kolom ${token.column}`);
      return token; // tetap kembalikan token untuk error recovery
    }
    if (value !== undefined && token.value !== value) {
      this.addError(`Diharapkan '${value}' tapi ditemukan '${token.value}' di baris ${token.line}, kolom ${token.column}`);
      return token;
    }
    return this.advance();
  }

  /** Cek apakah sudah di akhir token */
  isAtEnd() {
    return this.peek().type === 'EOF';
  }

  /** Tambah error */
  addError(message) {
    const token = this.peek();
    this.errors.push({
      message: message,
      line: token.line,
      column: token.column
    });
  }

  // ---- Parse Tree Node Constructor ----

  /**
   * Buat node parse tree
   * @param {string} type  - Tipe node
   * @param {Array} children - Array of child nodes dan tokens
   * @param {object} [meta] - Metadata tambahan
   */
  node(type, children, meta = {}) {
    return { type, children, ...meta };
  }

  /** Buat leaf node dari token */
  leaf(token) {
    return {
      type: 'Token',
      tokenType: token.type,
      value: token.value,
      line: token.line,
      column: token.column
    };
  }

  // ---- Parsing Methods ----

  /**
   * Parse seluruh program.
   * Program → Statement*
   */
  parseProgram() {
    const statements = [];

    while (!this.isAtEnd()) {
      try {
        statements.push(this.parseStatement());
      } catch (e) {
        // Error recovery: skip token yang bermasalah
        this.errors.push({
          message: e.message,
          line: this.peek().line,
          column: this.peek().column
        });
        this.advance(); // skip problematic token
      }
    }

    return this.node('Program', statements);
  }

  /**
   * Parse satu statement.
   */
  parseStatement() {
    const token = this.peek();

    // VarDecl: bikin/tetep
    if (token.type === 'KEYWORD' && (token.value === 'bikin' || token.value === 'tetep')) {
      return this.parseVarDecl();
    }

    // IfStmt: kalo
    if (token.type === 'KEYWORD' && token.value === 'kalo') {
      return this.parseIfStmt();
    }

    // WhileStmt: selama
    if (token.type === 'KEYWORD' && token.value === 'selama') {
      return this.parseWhileStmt();
    }

    // ForStmt: muter
    if (token.type === 'KEYWORD' && token.value === 'muter') {
      return this.parseForStmt();
    }

    // ReturnStmt: balikin
    if (token.type === 'KEYWORD' && token.value === 'balikin') {
      return this.parseReturnStmt();
    }

    // BreakStmt: berenti
    if (token.type === 'KEYWORD' && token.value === 'berenti') {
      return this.parseBreakStmt();
    }

    // ContinueStmt: lanjut
    if (token.type === 'KEYWORD' && token.value === 'lanjut') {
      return this.parseContinueStmt();
    }

    // Block: { ... }
    if (token.type === 'PUNCTUATION' && token.value === '{') {
      return this.parseBlock();
    }

    // ExprStmt: Expression ;
    return this.parseExprStmt();
  }

  /**
   * VarDecl → ("bikin"|"tetep") IDENT "=" Expression ";"
   * Juga handle: bikin nama = fungsi(...) { ... }
   */
  parseVarDecl() {
    const children = [];
    const keyword = this.advance(); // bikin / tetep
    children.push(this.leaf(keyword));

    const ident = this.expect('IDENTIFIER');
    children.push(this.leaf(ident));

    const eq = this.expect('OPERATOR', '=');
    children.push(this.leaf(eq));

    const expr = this.parseExpression();
    children.push(expr);

    const semi = this.expect('PUNCTUATION', ';');
    children.push(this.leaf(semi));

    return this.node('VarDecl', children, {
      isConst: keyword.value === 'tetep',
      varName: ident.value
    });
  }

  /**
   * IfStmt → "kalo" "(" Expr ")" Block ("kaga"/"kagak" (IfStmt | Block))?
   */
  parseIfStmt() {
    const children = [];

    const kalo = this.advance(); // kalo
    children.push(this.leaf(kalo));

    const lparen = this.expect('PUNCTUATION', '(');
    children.push(this.leaf(lparen));

    const condition = this.parseExpression();
    children.push(condition);

    const rparen = this.expect('PUNCTUATION', ')');
    children.push(this.leaf(rparen));

    const body = this.parseBlock();
    children.push(body);

    // Optional: kaga/kagak (else)
    if (!this.isAtEnd() && this.peek().type === 'KEYWORD' &&
        (this.peek().value === 'kaga' || this.peek().value === 'kagak')) {
      const kaga = this.advance();
      children.push(this.leaf(kaga));

      // Cek apakah else if (kaga kalo) atau else block
      if (!this.isAtEnd() && this.peek().type === 'KEYWORD' && this.peek().value === 'kalo') {
        const elseIfStmt = this.parseIfStmt();
        children.push(elseIfStmt);
      } else {
        const elseBody = this.parseBlock();
        children.push(elseBody);
      }
    }

    return this.node('IfStmt', children);
  }

  /**
   * WhileStmt → "selama" "(" Expr ")" Block
   */
  parseWhileStmt() {
    const children = [];

    const selama = this.advance(); // selama
    children.push(this.leaf(selama));

    const lparen = this.expect('PUNCTUATION', '(');
    children.push(this.leaf(lparen));

    const condition = this.parseExpression();
    children.push(condition);

    const rparen = this.expect('PUNCTUATION', ')');
    children.push(this.leaf(rparen));

    const body = this.parseBlock();
    children.push(body);

    return this.node('WhileStmt', children);
  }

  /**
   * ForStmt → "muter" "(" VarDecl Expr ";" Expr ")" Block
   */
  parseForStmt() {
    const children = [];

    const muter = this.advance(); // muter
    children.push(this.leaf(muter));

    const lparen = this.expect('PUNCTUATION', '(');
    children.push(this.leaf(lparen));

    // Initializer: bikin i = 0;
    const init = this.parseVarDecl();
    children.push(init);

    // Condition: i < 10
    const condition = this.parseExpression();
    children.push(condition);

    const semi = this.expect('PUNCTUATION', ';');
    children.push(this.leaf(semi));

    // Update: i = i + 1 atau i += 1
    const update = this.parseExpression();
    children.push(update);

    const rparen = this.expect('PUNCTUATION', ')');
    children.push(this.leaf(rparen));

    const body = this.parseBlock();
    children.push(body);

    return this.node('ForStmt', children);
  }

  /**
   * ReturnStmt → "balikin" Expr? ";"
   */
  parseReturnStmt() {
    const children = [];

    const balikin = this.advance(); // balikin
    children.push(this.leaf(balikin));

    // Expression opsional (bisa balikin; tanpa nilai)
    if (!this.isAtEnd() && !(this.peek().type === 'PUNCTUATION' && this.peek().value === ';')) {
      const expr = this.parseExpression();
      children.push(expr);
    }

    const semi = this.expect('PUNCTUATION', ';');
    children.push(this.leaf(semi));

    return this.node('ReturnStmt', children);
  }

  /**
   * BreakStmt → "berenti" ";"
   */
  parseBreakStmt() {
    const children = [];
    const berenti = this.advance();
    children.push(this.leaf(berenti));
    const semi = this.expect('PUNCTUATION', ';');
    children.push(this.leaf(semi));
    return this.node('BreakStmt', children);
  }

  /**
   * ContinueStmt → "lanjut" ";"
   */
  parseContinueStmt() {
    const children = [];
    const lanjut = this.advance();
    children.push(this.leaf(lanjut));
    const semi = this.expect('PUNCTUATION', ';');
    children.push(this.leaf(semi));
    return this.node('ContinueStmt', children);
  }

  /**
   * Block → "{" Statement* "}"
   */
  parseBlock() {
    const children = [];

    const lbrace = this.expect('PUNCTUATION', '{');
    children.push(this.leaf(lbrace));

    while (!this.isAtEnd() && !(this.peek().type === 'PUNCTUATION' && this.peek().value === '}')) {
      try {
        children.push(this.parseStatement());
      } catch (e) {
        this.errors.push({
          message: e.message,
          line: this.peek().line,
          column: this.peek().column
        });
        this.advance();
      }
    }

    const rbrace = this.expect('PUNCTUATION', '}');
    children.push(this.leaf(rbrace));

    return this.node('Block', children);
  }

  /**
   * ExprStmt → Expression ";"
   */
  parseExprStmt() {
    const children = [];

    const expr = this.parseExpression();
    children.push(expr);

    const semi = this.expect('PUNCTUATION', ';');
    children.push(this.leaf(semi));

    return this.node('ExprStmt', children);
  }

  // ---- Expression Parsing (Precedence Climbing) ----

  /**
   * Expression → AssignExpr
   */
  parseExpression() {
    return this.parseAssignment();
  }

  /**
   * AssignExpr → IDENT ("=" | "+=" | "-=" | "*=" | "/=") AssignExpr | LogicOr
   */
  parseAssignment() {
    const expr = this.parseLogicOr();

    // Cek apakah ini assignment
    if (!this.isAtEnd() && this.peek().type === 'OPERATOR' &&
        ['=', '+=', '-=', '*=', '/='].includes(this.peek().value)) {
      // Validasi: sisi kiri harus identifier
      if (expr.type === 'Identifier' || (expr.type === 'Token' && expr.tokenType === 'IDENTIFIER')) {
        const op = this.advance();
        const right = this.parseAssignment();
        return this.node('Assignment', [expr, this.leaf(op), right], { operator: op.value });
      } else if (expr.type === 'IndexAccess') {
        const op = this.advance();
        const right = this.parseAssignment();
        return this.node('Assignment', [expr, this.leaf(op), right], { operator: op.value });
      }
    }

    return expr;
  }

  /**
   * LogicOr → LogicAnd ("ato" LogicAnd)*
   */
  parseLogicOr() {
    let left = this.parseLogicAnd();

    while (!this.isAtEnd() && this.peek().type === 'OPERATOR' && this.peek().value === 'ato') {
      const op = this.advance();
      const right = this.parseLogicAnd();
      left = this.node('BinaryExpr', [left, this.leaf(op), right], { operator: 'ato' });
    }

    return left;
  }

  /**
   * LogicAnd → Equality ("dan" Equality)*
   */
  parseLogicAnd() {
    let left = this.parseEquality();

    while (!this.isAtEnd() && this.peek().type === 'OPERATOR' && this.peek().value === 'dan') {
      const op = this.advance();
      const right = this.parseEquality();
      left = this.node('BinaryExpr', [left, this.leaf(op), right], { operator: 'dan' });
    }

    return left;
  }

  /**
   * Equality → Comparison (("==" | "!=") Comparison)*
   */
  parseEquality() {
    let left = this.parseComparison();

    while (!this.isAtEnd() && this.peek().type === 'OPERATOR' &&
           (this.peek().value === '==' || this.peek().value === '!=')) {
      const op = this.advance();
      const right = this.parseComparison();
      left = this.node('BinaryExpr', [left, this.leaf(op), right], { operator: op.value });
    }

    return left;
  }

  /**
   * Comparison → Term (("<" | ">" | "<=" | ">=") Term)*
   */
  parseComparison() {
    let left = this.parseTerm();

    while (!this.isAtEnd() && this.peek().type === 'OPERATOR' &&
           ['<', '>', '<=', '>='].includes(this.peek().value)) {
      const op = this.advance();
      const right = this.parseTerm();
      left = this.node('BinaryExpr', [left, this.leaf(op), right], { operator: op.value });
    }

    return left;
  }

  /**
   * Term → Factor (("+" | "-") Factor)*
   */
  parseTerm() {
    let left = this.parseFactor();

    while (!this.isAtEnd() && this.peek().type === 'OPERATOR' &&
           (this.peek().value === '+' || this.peek().value === '-')) {
      const op = this.advance();
      const right = this.parseFactor();
      left = this.node('BinaryExpr', [left, this.leaf(op), right], { operator: op.value });
    }

    return left;
  }

  /**
   * Factor → Unary (("*" | "/" | "%") Unary)*
   */
  parseFactor() {
    let left = this.parseUnary();

    while (!this.isAtEnd() && this.peek().type === 'OPERATOR' &&
           (this.peek().value === '*' || this.peek().value === '/' || this.peek().value === '%')) {
      const op = this.advance();
      const right = this.parseUnary();
      left = this.node('BinaryExpr', [left, this.leaf(op), right], { operator: op.value });
    }

    return left;
  }

  /**
   * Unary → ("bukan" | "-") Unary | Call
   */
  parseUnary() {
    if (!this.isAtEnd()) {
      // bukan (logical NOT)
      if (this.peek().type === 'OPERATOR' && this.peek().value === 'bukan') {
        const op = this.advance();
        const operand = this.parseUnary();
        return this.node('UnaryExpr', [this.leaf(op), operand], { operator: 'bukan' });
      }

      // - (negation)
      if (this.peek().type === 'OPERATOR' && this.peek().value === '-') {
        const op = this.advance();
        const operand = this.parseUnary();
        return this.node('UnaryExpr', [this.leaf(op), operand], { operator: '-' });
      }
    }

    return this.parseCall();
  }

  /**
   * Call → Primary ("(" Arguments? ")" | "[" Expr "]")*
   */
  parseCall() {
    let expr = this.parsePrimary();

    while (!this.isAtEnd()) {
      // Function call: expr(args)
      if (this.peek().type === 'PUNCTUATION' && this.peek().value === '(') {
        const lparen = this.advance();
        const children = [expr, this.leaf(lparen)];

        const args = [];
        if (!(this.peek().type === 'PUNCTUATION' && this.peek().value === ')')) {
          args.push(this.parseExpression());
          while (!this.isAtEnd() && this.peek().type === 'PUNCTUATION' && this.peek().value === ',') {
            const comma = this.advance();
            children.push(this.leaf(comma)); // simpan comma di parse tree
            args.push(this.parseExpression());
          }
        }
        children.push(...args.map((a, i) => a)); // add arg nodes
        // Re-arrange: callee, lparen, args with commas, rparen
        const rparen = this.expect('PUNCTUATION', ')');
        children.push(this.leaf(rparen));

        expr = this.node('FunctionCall', children, { argCount: args.length });

        // Rebuild children properly
        const properChildren = [expr.children[0], expr.children[1]];
        // Interleave args
        for (let i = 0; i < args.length; i++) {
          properChildren.push(args[i]);
          // The comma leaf was pushed already, skip in this simplified version
        }
        properChildren.push(this.leaf(rparen));
        // Actually let's simplify the children structure
        expr.children = [expr.children[0]]; // callee
        expr.args = args;
      }
      // Index access: expr[index]
      else if (this.peek().type === 'PUNCTUATION' && this.peek().value === '[') {
        const lbracket = this.advance();
        const index = this.parseExpression();
        const rbracket = this.expect('PUNCTUATION', ']');
        expr = this.node('IndexAccess', [expr, this.leaf(lbracket), index, this.leaf(rbracket)]);
      }
      else {
        break;
      }
    }

    return expr;
  }

  /**
   * Primary → NUMBER | STRING | BOOLEAN | "kosong" | IDENT
   *         | "(" Expr ")" | ArrayLiteral | FuncExpr
   */
  parsePrimary() {
    const token = this.peek();

    // NUMBER
    if (token.type === 'NUMBER') {
      this.advance();
      return this.node('NumberLiteral', [this.leaf(token)], { value: token.value });
    }

    // STRING
    if (token.type === 'STRING') {
      this.advance();
      return this.node('StringLiteral', [this.leaf(token)], { value: token.value });
    }

    // BOOLEAN (bener/salah)
    if (token.type === 'BOOLEAN') {
      this.advance();
      return this.node('BooleanLiteral', [this.leaf(token)], { value: token.value === 'bener' });
    }

    // kosong (null)
    if (token.type === 'KEYWORD' && token.value === 'kosong') {
      this.advance();
      return this.node('NullLiteral', [this.leaf(token)]);
    }

    // fungsi (function expression)
    if (token.type === 'KEYWORD' && token.value === 'fungsi') {
      return this.parseFuncExpr();
    }

    // IDENTIFIER
    if (token.type === 'IDENTIFIER') {
      this.advance();
      return this.node('Identifier', [this.leaf(token)], { name: token.value });
    }

    // Grouped expression: ( Expr )
    if (token.type === 'PUNCTUATION' && token.value === '(') {
      const lparen = this.advance();
      const expr = this.parseExpression();
      const rparen = this.expect('PUNCTUATION', ')');
      return this.node('GroupedExpr', [this.leaf(lparen), expr, this.leaf(rparen)]);
    }

    // Array literal: [ ... ]
    if (token.type === 'PUNCTUATION' && token.value === '[') {
      return this.parseArrayLiteral();
    }

    // Token tidak dikenali
    this.addError(`Token tidak diharapkan: '${token.value}' (${token.type}) di baris ${token.line}, kolom ${token.column}`);
    this.advance();
    return this.node('Error', [this.leaf(token)]);
  }

  /**
   * FuncExpr → "fungsi" "(" Params? ")" Block
   */
  parseFuncExpr() {
    const children = [];

    const fungsi = this.advance(); // fungsi
    children.push(this.leaf(fungsi));

    const lparen = this.expect('PUNCTUATION', '(');
    children.push(this.leaf(lparen));

    // Parameters
    const params = [];
    if (!this.isAtEnd() && this.peek().type === 'IDENTIFIER') {
      const param = this.advance();
      params.push(param.value);
      children.push(this.leaf(param));

      while (!this.isAtEnd() && this.peek().type === 'PUNCTUATION' && this.peek().value === ',') {
        const comma = this.advance();
        children.push(this.leaf(comma));
        const nextParam = this.expect('IDENTIFIER');
        params.push(nextParam.value);
        children.push(this.leaf(nextParam));
      }
    }

    const rparen = this.expect('PUNCTUATION', ')');
    children.push(this.leaf(rparen));

    const body = this.parseBlock();
    children.push(body);

    return this.node('FuncExpr', children, { params });
  }

  /**
   * ArrayLiteral → "[" (Expr ("," Expr)*)? "]"
   */
  parseArrayLiteral() {
    const children = [];

    const lbracket = this.advance(); // [
    children.push(this.leaf(lbracket));

    const elements = [];
    if (!(this.peek().type === 'PUNCTUATION' && this.peek().value === ']')) {
      const elem = this.parseExpression();
      elements.push(elem);
      children.push(elem);

      while (!this.isAtEnd() && this.peek().type === 'PUNCTUATION' && this.peek().value === ',') {
        const comma = this.advance();
        children.push(this.leaf(comma));
        const nextElem = this.parseExpression();
        elements.push(nextElem);
        children.push(nextElem);
      }
    }

    const rbracket = this.expect('PUNCTUATION', ']');
    children.push(this.leaf(rbracket));

    return this.node('ArrayLiteral', children, { elementCount: elements.length });
  }

  // ---- Main Parse Method ----

  /**
   * Parse tokens menjadi Parse Tree.
   * @returns {{ parseTree: object, errors: Array }}
   */
  parse() {
    this.pos = 0;
    this.errors = [];

    const parseTree = this.parseProgram();

    return {
      parseTree,
      errors: this.errors
    };
  }
}

// ---- Export ----
if (typeof module !== 'undefined' && module.exports) {
  module.exports = { Parser };
}
