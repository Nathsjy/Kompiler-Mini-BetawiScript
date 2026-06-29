// ============================================================
// COMPILER PIPELINE - BetawiScript (Bahasa Betawi)
// ============================================================
// Orchestrator yang menjalankan seluruh pipeline kompilasi:
//
//   Source Code
//       ↓
//   [1. LEXER]        → Tokens
//       ↓
//   [2. PARSER]       → Parse Tree (CST)
//       ↓
//   [3. AST]          → Abstract Syntax Tree
//       ↓
//   [4. SEMANTIC]     → Annotated AST + Errors/Warnings
//       ↓
//   [5. OPTIMIZER]    → Optimized AST
//       ↓
//   [6. CODE GEN]     → JavaScript Code
//       ↓
//   [7. EXECUTE]      → Result
// ============================================================

class BetawiCompiler {
  constructor() {
    this.results = {};
  }

  /**
   * Compile source code BetawiScript
   * @param {string} source - Source code BetawiScript
   * @returns {object} Hasil setiap tahap kompilasi
   */
  compile(source) {
    this.results = {
      source: source,
      stages: {},
      success: true,
      errors: [],
      warnings: []
    };

    try {
      // ========== STAGE 1: LEXER ==========
      const lexer = new Lexer(source);
      const lexerResult = lexer.tokenize();

      this.results.stages.lexer = {
        name: 'Lexer (Tokenizer)',
        tokens: lexerResult.tokens,
        errors: lexerResult.errors,
        tokenCount: lexerResult.tokens.length - 1, // exclude EOF
        summary: this.generateTokenSummary(lexerResult.tokens)
      };

      if (lexerResult.errors.length > 0) {
        this.results.errors.push(...lexerResult.errors.map(e => ({
          stage: 'Lexer', ...e
        })));
      }

      // ========== STAGE 2: PARSER ==========
      const parser = new Parser(lexerResult.tokens);
      const parserResult = parser.parse();

      this.results.stages.parser = {
        name: 'Parser (Parse Tree)',
        parseTree: parserResult.parseTree,
        errors: parserResult.errors
      };

      if (parserResult.errors.length > 0) {
        this.results.errors.push(...parserResult.errors.map(e => ({
          stage: 'Parser', ...e
        })));
      }

      // ========== STAGE 3: AST ==========
      const astTransformer = new ASTTransformer();
      const ast = astTransformer.transform(parserResult.parseTree);

      this.results.stages.ast = {
        name: 'AST (Abstract Syntax Tree)',
        ast: ast
      };

      // ========== STAGE 4: SEMANTIC ANALYSIS ==========
      const semanticAnalyzer = new SemanticAnalyzer();
      const semanticResult = semanticAnalyzer.analyze(ast);

      this.results.stages.semantic = {
        name: 'Semantic Analysis',
        annotatedAST: semanticResult.ast,
        errors: semanticResult.errors,
        warnings: semanticResult.warnings,
        symbolTable: semanticResult.symbolTable,
        scopeSnapshots: semanticResult.scopeSnapshots
      };

      if (semanticResult.errors.length > 0) {
        this.results.errors.push(...semanticResult.errors.map(e => ({
          stage: 'Semantic', ...e
        })));
      }
      if (semanticResult.warnings.length > 0) {
        this.results.warnings.push(...semanticResult.warnings.map(w => ({
          stage: 'Semantic', ...w
        })));
      }

      // ========== STAGE 5: CODE OPTIMIZATION ==========
      const optimizer = new CodeOptimizer();
      const optimizerResult = optimizer.optimize(JSON.parse(JSON.stringify(ast))); // deep clone

      this.results.stages.optimizer = {
        name: 'Code Optimization',
        optimizedAST: optimizerResult.ast,
        optimizations: optimizerResult.optimizations,
        optimizationCount: optimizerResult.optimizations.length
      };

      // ========== STAGE 6: CODE GENERATION ==========
      const codeGen = new CodeGenerator();
      const codeGenResult = codeGen.generate(optimizerResult.ast);

      this.results.stages.codegen = {
        name: 'Code Generator',
        code: codeGenResult.code
      };

      // Set overall success
      this.results.success = this.results.errors.filter(
        e => e.stage !== 'Semantic' || e.type === 'error'
      ).length === 0;

    } catch (error) {
      this.results.success = false;
      this.results.errors.push({
        stage: 'Compiler',
        message: `Error internal kompiler: ${error.message}`,
        stack: error.stack
      });
    }

    return this.results;
  }

  /**
   * Compile dan execute
   * @param {string} source - Source code BetawiScript
   * @returns {object} Hasil kompilasi + eksekusi
   */
  compileAndRun(source) {
    const result = this.compile(source);

    if (result.stages.codegen && result.stages.codegen.code) {
      try {
        // Capture console.log output
        const outputs = [];
        const originalLog = console.log;

        // Override console.log untuk capture output
        const captureLog = (...args) => {
          outputs.push(args.map(a => {
            if (typeof a === 'object') return JSON.stringify(a, null, 2);
            return String(a);
          }).join(' '));
        };

        // Execute generated code
        const code = result.stages.codegen.code;

        // Wrap dalam function untuk isolasi
        const wrappedCode = `
          (function() {
            const console = { log: captureLog };
            ${code.replace(/\/\/ ===.*===/g, '')}
          })();
        `;

        // eslint-disable-next-line no-eval
        const execFunc = new Function('captureLog', wrappedCode);
        execFunc(captureLog);

        result.stages.execution = {
          name: 'Execution',
          output: outputs,
          success: true
        };

      } catch (error) {
        result.stages.execution = {
          name: 'Execution',
          output: [],
          success: false,
          error: error.message
        };
      }
    }

    return result;
  }

  /**
   * Generate ringkasan token
   */
  generateTokenSummary(tokens) {
    const counts = {};
    for (const token of tokens) {
      if (token.type === 'EOF') continue;
      counts[token.type] = (counts[token.type] || 0) + 1;
    }
    return counts;
  }
}

// ---- Contoh Program BetawiScript ----
const EXAMPLE_PROGRAMS = {
  'hello': {
    name: '🎉 Halo Dunia',
    description: 'Program Hello World dalam BetawiScript',
    code: `// Program Halo Dunia - BetawiScript
bikin pesan = "Halo Bang! Selamat datang di BetawiScript!";
omong(pesan);
omong("Aye dari Betawi, cuy!");`
  },

  'variables': {
    name: '📦 Variabel & Tipe Data',
    description: 'Demonstrasi deklarasi variabel dan tipe data',
    code: `// Demonstrasi Variabel & Tipe Data
bikin nama = "Nico";
bikin umur = 21;
bikin tinggi = 175.5;
bikin mahasiswa = bener;
tetep PI = 3.14159;
bikin hobi = ["coding", "gaming", "makan"];

omong("Nama: " + nama);
omong("Umur: " + umur);
omong("Tinggi: " + tinggi);
omong("Mahasiswa: " + mahasiswa);
omong("PI: " + PI);
omong("Hobi pertama: " + hobi[0]);`
  },

  'kondisi': {
    name: '🔀 Kondisi (Kalo/Kaga)',
    description: 'Demonstrasi percabangan if-else',
    code: `// Demonstrasi Percabangan
bikin nilai = 85;

kalo (nilai >= 90) {
  omong("Grade: A - Mantep banget, Bang!");
} kaga kalo (nilai >= 80) {
  omong("Grade: B - Lumayan juga lu!");
} kaga kalo (nilai >= 70) {
  omong("Grade: C - Ya gitu deh...");
} kaga {
  omong("Grade: D - Kudu belajar lagi, Bro!");
}

bikin lulus = nilai >= 70;
kalo (lulus) {
  omong("Selamat, lu lulus!");
}`
  },

  'loop': {
    name: '🔄 Perulangan (Selama/Muter)',
    description: 'Demonstrasi while dan for loop',
    code: `// Demonstrasi Perulangan
omong("=== Loop SELAMA (while) ===");
bikin i = 1;
selama (i <= 5) {
  omong("Iterasi ke-" + i);
  i = i + 1;
}

omong("=== Loop MUTER (for) ===");
muter (bikin j = 0; j < 5; j += 1) {
  omong("Muter ke-" + j);
}`
  },

  'fungsi': {
    name: '⚡ Fungsi',
    description: 'Demonstrasi deklarasi dan pemanggilan fungsi',
    code: `// Demonstrasi Fungsi
bikin sapa = fungsi(nama) {
  balikin "Halo, " + nama + "! Apa kabar?";
};

bikin tambah = fungsi(a, b) {
  balikin a + b;
};

bikin faktorial = fungsi(n) {
  kalo (n <= 1) {
    balikin 1;
  } kaga {
    balikin n * faktorial(n - 1);
  }
};

omong(sapa("Bang Jago"));
omong("3 + 4 = " + tambah(3, 4));
omong("Faktorial 5 = " + faktorial(5));
omong("Faktorial 10 = " + faktorial(10));`
  },

  'fibonacci': {
    name: '🔢 Fibonacci',
    description: 'Menghitung deret Fibonacci',
    code: `// Deret Fibonacci
bikin fibonacci = fungsi(n) {
  kalo (n <= 0) {
    balikin 0;
  } kaga kalo (n == 1) {
    balikin 1;
  } kaga {
    balikin fibonacci(n - 1) + fibonacci(n - 2);
  }
};

omong("=== Deret Fibonacci ===");
muter (bikin i = 0; i < 10; i += 1) {
  omong("Fibonacci(" + i + ") = " + fibonacci(i));
}`
  },

  'optimasi': {
    name: '🚀 Demo Optimasi',
    description: 'Menunjukkan berbagai teknik optimasi compiler',
    code: `// Demo Optimasi Compiler
// 1. Constant Folding: ekspresi konstan dievaluasi saat compile
bikin hasil1 = 3 + 4 * 2;
bikin hasil2 = 10 - 3 + 1;

// 2. Strength Reduction: operasi mahal → murah
bikin x = 7;
bikin double = x * 2;
bikin sama = x * 1;
bikin nol = x * 0;
bikin tambahNol = x + 0;

// 3. Dead Code Elimination
bikin cekDead = fungsi() {
  balikin 42;
  omong("Kode ini kagak akan pernah jalan!");
  bikin y = 100;
};

// 4. Constant Propagation
tetep MAX = 100;
bikin limit = MAX;

omong("Hasil 1: " + hasil1);
omong("Hasil 2: " + hasil2);
omong("Fungsi: " + cekDead());`
  },

  'kalkulator': {
    name: '🧮 Kalkulator Sederhana',
    description: 'Program kalkulator dengan fungsi-fungsi operasi',
    code: `// Kalkulator Sederhana BetawiScript
bikin tambah = fungsi(a, b) {
  balikin a + b;
};

bikin kurang = fungsi(a, b) {
  balikin a - b;
};

bikin kali = fungsi(a, b) {
  balikin a * b;
};

bikin bagi = fungsi(a, b) {
  kalo (b == 0) {
    omong("Error: Kagak bisa bagi sama nol, Bang!");
    balikin 0;
  } kaga {
    balikin a / b;
  }
};

bikin a = 15;
bikin b = 4;

omong("=== Kalkulator BetawiScript ===");
omong(a + " + " + b + " = " + tambah(a, b));
omong(a + " - " + b + " = " + kurang(a, b));
omong(a + " * " + b + " = " + kali(a, b));
omong(a + " / " + b + " = " + bagi(a, b));`
  },

  'fizzbuzz': {
    name: '🎮 FizzBuzz',
    description: 'Program FizzBuzz klasik dalam BetawiScript',
    code: `// FizzBuzz - BetawiScript Style
omong("=== FizzBuzz Betawi ===");

muter (bikin i = 1; i <= 30; i += 1) {
  kalo (i % 15 == 0) {
    omong(i + ": BetawiBuzz!");
  } kaga kalo (i % 3 == 0) {
    omong(i + ": Betawi!");
  } kaga kalo (i % 5 == 0) {
    omong(i + ": Buzz!");
  } kaga {
    omong(i);
  }
}`
  }
};

// ---- Export ----
if (typeof module !== 'undefined' && module.exports) {
  module.exports = { BetawiCompiler, EXAMPLE_PROGRAMS };
}
