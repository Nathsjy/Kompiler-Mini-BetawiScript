// ============================================================
// AST TRANSFORMER - BetawiScript (Bahasa Betawi)
// ============================================================
// Mengubah Parse Tree (Concrete Syntax Tree) menjadi
// Abstract Syntax Tree (AST).
//
// AST menghilangkan node-node yang tidak bermakna secara
// semantik seperti: punctuation, keyword tokens, semicolons,
// kurung, dll.
//
// Parse Tree → AST:
//   - VarDecl      → { type: 'VariableDeclaration', name, value, isConst }
//   - IfStmt       → { type: 'IfStatement', condition, consequent, alternate }
//   - WhileStmt    → { type: 'WhileStatement', condition, body }
//   - ForStmt      → { type: 'ForStatement', init, condition, update, body }
//   - BinaryExpr   → { type: 'BinaryExpression', operator, left, right }
//   - UnaryExpr    → { type: 'UnaryExpression', operator, operand }
//   - FunctionCall → { type: 'CallExpression', callee, arguments }
//   - FuncExpr     → { type: 'FunctionExpression', params, body }
//   - dll.
// ============================================================

class ASTTransformer {
  /**
   * Transform Parse Tree menjadi AST
   * @param {object} parseTree - Parse Tree dari Parser
   * @returns {object} AST
   */
  transform(parseTree) {
    return this.transformNode(parseTree);
  }

  /**
   * Transform satu node parse tree menjadi AST node
   */
  transformNode(node) {
    if (!node) return null;

    switch (node.type) {
      case 'Program':
        return this.transformProgram(node);
      case 'VarDecl':
        return this.transformVarDecl(node);
      case 'IfStmt':
        return this.transformIfStmt(node);
      case 'WhileStmt':
        return this.transformWhileStmt(node);
      case 'ForStmt':
        return this.transformForStmt(node);
      case 'ReturnStmt':
        return this.transformReturnStmt(node);
      case 'BreakStmt':
        return { type: 'BreakStatement' };
      case 'ContinueStmt':
        return { type: 'ContinueStatement' };
      case 'Block':
        return this.transformBlock(node);
      case 'ExprStmt':
        return this.transformExprStmt(node);
      case 'Assignment':
        return this.transformAssignment(node);
      case 'BinaryExpr':
        return this.transformBinaryExpr(node);
      case 'UnaryExpr':
        return this.transformUnaryExpr(node);
      case 'FunctionCall':
        return this.transformFunctionCall(node);
      case 'FuncExpr':
        return this.transformFuncExpr(node);
      case 'IndexAccess':
        return this.transformIndexAccess(node);
      case 'GroupedExpr':
        return this.transformGroupedExpr(node);
      case 'ArrayLiteral':
        return this.transformArrayLiteral(node);
      case 'NumberLiteral':
        return { type: 'NumericLiteral', value: node.value };
      case 'StringLiteral':
        return { type: 'StringLiteral', value: node.value };
      case 'BooleanLiteral':
        return { type: 'BooleanLiteral', value: node.value };
      case 'NullLiteral':
        return { type: 'NullLiteral', value: null };
      case 'Identifier':
        return { type: 'Identifier', name: node.name };
      case 'Error':
        return { type: 'ErrorNode' };
      default:
        // Jika node tipe Token (leaf), skip
        if (node.type === 'Token') return null;
        return null;
    }
  }

  /**
   * Program → { type: 'Program', body: [...] }
   */
  transformProgram(node) {
    const body = [];
    for (const child of node.children) {
      const transformed = this.transformNode(child);
      if (transformed) {
        body.push(transformed);
      }
    }
    return {
      type: 'Program',
      body
    };
  }

  /**
   * VarDecl → { type: 'VariableDeclaration', name, value, isConst }
   * Children: [keyword, identifier, =, expression, ;]
   */
  transformVarDecl(node) {
    // Cari expression node (bukan Token leaf)
    const exprNode = node.children.find(c => c.type !== 'Token');
    return {
      type: 'VariableDeclaration',
      name: node.varName,
      isConst: node.isConst,
      value: this.transformNode(exprNode)
    };
  }

  /**
   * IfStmt → { type: 'IfStatement', condition, consequent, alternate }
   * Children: [kalo, (, condition, ), block, kaga?, elseBlock?]
   */
  transformIfStmt(node) {
    // Filter out Token leaves, keep meaningful nodes
    const meaningfulNodes = node.children.filter(c => c.type !== 'Token');
    // meaningfulNodes[0] = condition expression
    // meaningfulNodes[1] = consequent block
    // meaningfulNodes[2] = alternate (IfStmt or Block), if exists

    const condition = this.transformNode(meaningfulNodes[0]);
    const consequent = this.transformNode(meaningfulNodes[1]);
    const alternate = meaningfulNodes[2] ? this.transformNode(meaningfulNodes[2]) : null;

    return {
      type: 'IfStatement',
      condition,
      consequent,
      alternate
    };
  }

  /**
   * WhileStmt → { type: 'WhileStatement', condition, body }
   * Children: [selama, (, condition, ), block]
   */
  transformWhileStmt(node) {
    const meaningfulNodes = node.children.filter(c => c.type !== 'Token');
    return {
      type: 'WhileStatement',
      condition: this.transformNode(meaningfulNodes[0]),
      body: this.transformNode(meaningfulNodes[1])
    };
  }

  /**
   * ForStmt → { type: 'ForStatement', init, condition, update, body }
   * Children: [muter, (, VarDecl, condition, ;, update, ), block]
   */
  transformForStmt(node) {
    const meaningfulNodes = node.children.filter(c => c.type !== 'Token');
    // meaningfulNodes: [VarDecl, conditionExpr, updateExpr, Block]
    return {
      type: 'ForStatement',
      init: this.transformNode(meaningfulNodes[0]),
      condition: this.transformNode(meaningfulNodes[1]),
      update: this.transformNode(meaningfulNodes[2]),
      body: this.transformNode(meaningfulNodes[3])
    };
  }

  /**
   * ReturnStmt → { type: 'ReturnStatement', argument }
   * Children: [balikin, expression?, ;]
   */
  transformReturnStmt(node) {
    const meaningfulNodes = node.children.filter(c => c.type !== 'Token');
    return {
      type: 'ReturnStatement',
      argument: meaningfulNodes.length > 0 ? this.transformNode(meaningfulNodes[0]) : null
    };
  }

  /**
   * Block → { type: 'BlockStatement', body: [...] }
   * Children: [{, statement*, }]
   */
  transformBlock(node) {
    const body = [];
    for (const child of node.children) {
      if (child.type !== 'Token') { // Skip { dan }
        const transformed = this.transformNode(child);
        if (transformed) {
          body.push(transformed);
        }
      }
    }
    return {
      type: 'BlockStatement',
      body
    };
  }

  /**
   * ExprStmt → { type: 'ExpressionStatement', expression }
   * Children: [expression, ;]
   */
  transformExprStmt(node) {
    const meaningfulNodes = node.children.filter(c => c.type !== 'Token');
    return {
      type: 'ExpressionStatement',
      expression: this.transformNode(meaningfulNodes[0])
    };
  }

  /**
   * Assignment → { type: 'AssignmentExpression', operator, left, right }
   * Children: [left, =, right]
   */
  transformAssignment(node) {
    // children[0] = target, args/children[1+] for value
    const left = this.transformNode(node.children[0]);
    // Cari node terakhir yang bukan Token (itu value expression)
    const meaningfulNodes = node.children.filter(c => c.type !== 'Token');
    const right = meaningfulNodes.length > 1
      ? this.transformNode(meaningfulNodes[meaningfulNodes.length - 1])
      : null;

    return {
      type: 'AssignmentExpression',
      operator: node.operator,
      left,
      right
    };
  }

  /**
   * BinaryExpr → { type: 'BinaryExpression', operator, left, right }
   * Children: [left, operator, right]
   */
  transformBinaryExpr(node) {
    const meaningfulNodes = node.children.filter(c => c.type !== 'Token');
    return {
      type: 'BinaryExpression',
      operator: node.operator,
      left: this.transformNode(meaningfulNodes[0]),
      right: this.transformNode(meaningfulNodes[1])
    };
  }

  /**
   * UnaryExpr → { type: 'UnaryExpression', operator, operand }
   * Children: [operator, operand]
   */
  transformUnaryExpr(node) {
    const meaningfulNodes = node.children.filter(c => c.type !== 'Token');
    return {
      type: 'UnaryExpression',
      operator: node.operator,
      operand: this.transformNode(meaningfulNodes[0])
    };
  }

  /**
   * FunctionCall → { type: 'CallExpression', callee, arguments }
   */
  transformFunctionCall(node) {
    const callee = this.transformNode(node.children[0]);
    const args = (node.args || []).map(a => this.transformNode(a));

    return {
      type: 'CallExpression',
      callee,
      arguments: args
    };
  }

  /**
   * FuncExpr → { type: 'FunctionExpression', params, body }
   * Children: [fungsi, (, params..., ), block]
   */
  transformFuncExpr(node) {
    const meaningfulNodes = node.children.filter(c => c.type !== 'Token');
    // meaningfulNodes terakhir adalah Block
    const body = this.transformNode(meaningfulNodes[meaningfulNodes.length - 1]);

    return {
      type: 'FunctionExpression',
      params: node.params || [],
      body
    };
  }

  /**
   * IndexAccess → { type: 'MemberExpression', object, index }
   * Children: [object, [, index, ]]
   */
  transformIndexAccess(node) {
    const meaningfulNodes = node.children.filter(c => c.type !== 'Token');
    return {
      type: 'MemberExpression',
      object: this.transformNode(meaningfulNodes[0]),
      index: this.transformNode(meaningfulNodes[1]),
      computed: true
    };
  }

  /**
   * GroupedExpr → transform inner expression (hilangkan kurung)
   * Children: [(, expr, )]
   */
  transformGroupedExpr(node) {
    const meaningfulNodes = node.children.filter(c => c.type !== 'Token');
    return this.transformNode(meaningfulNodes[0]);
  }

  /**
   * ArrayLiteral → { type: 'ArrayExpression', elements }
   * Children: [, elements..., ]
   */
  transformArrayLiteral(node) {
    const elements = node.children
      .filter(c => c.type !== 'Token')
      .map(c => this.transformNode(c));

    return {
      type: 'ArrayExpression',
      elements
    };
  }
}

// ---- Export ----
if (typeof module !== 'undefined' && module.exports) {
  module.exports = { ASTTransformer };
}
