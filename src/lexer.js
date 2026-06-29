// ============================================================
// LEXER / TOKENIZER - BetawiScript (Bahasa Betawi)
// ============================================================
// Mengubah source code BetawiScript menjadi array of tokens.
// Mendukung 7 tipe token:
//   1. KEYWORD      - Kata kunci bahasa (bikin, kalo, fungsi, dll)
//   2. IDENTIFIER   - Nama variabel/fungsi
//   3. NUMBER       - Literal angka (integer & float)
//   4. STRING       - Literal string (dengan tanda kutip ganda)
//   5. OPERATOR     - Operator aritmatika, perbandingan, logika, assignment
//   6. PUNCTUATION  - Tanda baca / delimiter
//   7. BOOLEAN      - Literal boolean (bener, salah)
// ============================================================

// ---- Definisi Tipe Token ----
const TokenType = {
  KEYWORD: 'KEYWORD',
  IDENTIFIER: 'IDENTIFIER',
  NUMBER: 'NUMBER',
  STRING: 'STRING',
  OPERATOR: 'OPERATOR',
  PUNCTUATION: 'PUNCTUATION',
  BOOLEAN: 'BOOLEAN',
  EOF: 'EOF'           // End of file marker
};

// ---- Daftar Keyword Bahasa Betawi ----
const KEYWORDS = new Set([
  'bikin',      // let/var - deklarasi variabel
  'tetep',      // const - konstanta
  'kalo',       // if - kondisi
  'kaga',       // else - alternatif
  'kagak',      // else (alias) - alternatif
  'selama',     // while - perulangan while
  'muter',      // for - perulangan for
  'fungsi',     // function - deklarasi fungsi
  'balikin',    // return - kembalikan nilai
  'kosong',     // null
  'berenti',    // break
  'lanjut',     // continue
]);

// ---- Literal Boolean ----
const BOOLEANS = new Set([
  'bener',      // true
  'salah',      // false
]);

// ---- Operator Kata (Word Operators) ----
const WORD_OPERATORS = new Set([
  'dan',        // && (logical AND)
  'ato',        // || (logical OR)
  'bukan',      // !  (logical NOT)
]);

// ---- Operator Simbol ----
const SYMBOL_OPERATORS = [
  // Multi-character operators (harus dicek duluan)
  '==', '!=', '<=', '>=', '+=', '-=', '*=', '/=',
  // Single-character operators
  '+', '-', '*', '/', '%', '<', '>', '=',
];

// ---- Punctuation / Delimiter ----
const PUNCTUATION_CHARS = new Set([
  '(', ')', '{', '}', '[', ']', ';', ',', '.'
]);

// ============================================================
// Kelas Token
// ============================================================
class Token {
  /**
   * @param {string} type   - Tipe token (dari TokenType)
   * @param {*}      value  - Nilai token
   * @param {number} line   - Nomor baris (1-indexed)
   * @param {number} column - Nomor kolom (1-indexed)
   */
  constructor(type, value, line, column) {
    this.type = type;
    this.value = value;
    this.line = line;
    this.column = column;
  }

  toString() {
    return `Token(${this.type}, ${JSON.stringify(this.value)}, line:${this.line}, col:${this.column})`;
  }
}

// ============================================================
// Kelas Lexer
// ============================================================
class Lexer {
  /**
   * @param {string} source - Source code BetawiScript
   */
  constructor(source) {
    this.source = source;
    this.tokens = [];
    this.pos = 0;          // Posisi karakter saat ini
    this.line = 1;         // Baris saat ini (1-indexed)
    this.column = 1;       // Kolom saat ini (1-indexed)
    this.errors = [];      // Daftar error yang ditemukan
  }

  // ---- Utility Methods ----

  /** Cek apakah sudah di akhir source */
  isAtEnd() {
    return this.pos >= this.source.length;
  }

  /** Lihat karakter saat ini tanpa memajukan posisi */
  peek() {
    if (this.isAtEnd()) return '\0';
    return this.source[this.pos];
  }

  /** Lihat karakter berikutnya tanpa memajukan posisi */
  peekNext() {
    if (this.pos + 1 >= this.source.length) return '\0';
    return this.source[this.pos + 1];
  }

  /** Ambil karakter saat ini dan majukan posisi */
  advance() {
    const ch = this.source[this.pos];
    this.pos++;
    if (ch === '\n') {
      this.line++;
      this.column = 1;
    } else {
      this.column++;
    }
    return ch;
  }

  /** Cek apakah karakter adalah huruf atau underscore */
  isAlpha(ch) {
    return /[a-zA-Z_]/.test(ch);
  }

  /** Cek apakah karakter adalah digit */
  isDigit(ch) {
    return /[0-9]/.test(ch);
  }

  /** Cek apakah karakter adalah alfanumerik atau underscore */
  isAlphaNumeric(ch) {
    return this.isAlpha(ch) || this.isDigit(ch);
  }

  /** Tambahkan error */
  addError(message) {
    this.errors.push({
      message: message,
      line: this.line,
      column: this.column
    });
  }

  // ---- Scanning Methods ----

  /** Skip whitespace (spasi, tab, newline) */
  skipWhitespace() {
    while (!this.isAtEnd()) {
      const ch = this.peek();
      if (ch === ' ' || ch === '\t' || ch === '\r' || ch === '\n') {
        this.advance();
      } else {
        break;
      }
    }
  }

  /** Skip komentar: // (single-line) dan multi-line */
  skipComment() {
    if (this.peek() === '/' && this.peekNext() === '/') {
      // Single-line comment: skip sampai akhir baris
      while (!this.isAtEnd() && this.peek() !== '\n') {
        this.advance();
      }
      return true;
    }
    if (this.peek() === '/' && this.peekNext() === '*') {
      // Multi-line comment: skip sampai */
      this.advance(); // skip /
      this.advance(); // skip *
      const startLine = this.line;
      while (!this.isAtEnd()) {
        if (this.peek() === '*' && this.peekNext() === '/') {
          this.advance(); // skip *
          this.advance(); // skip /
          return true;
        }
        this.advance();
      }
      this.addError(`Komentar multi-line yang dibuka di baris ${startLine} tidak ditutup (kurang */)`);
      return true;
    }
    return false;
  }

  /** Scan angka (integer dan float) → Token NUMBER */
  scanNumber() {
    const startCol = this.column;
    const startLine = this.line;
    let numStr = '';

    // Ambil digit sebelum titik desimal
    while (!this.isAtEnd() && this.isDigit(this.peek())) {
      numStr += this.advance();
    }

    // Cek apakah ada titik desimal
    if (!this.isAtEnd() && this.peek() === '.' && this.isDigit(this.peekNext())) {
      numStr += this.advance(); // ambil '.'
      while (!this.isAtEnd() && this.isDigit(this.peek())) {
        numStr += this.advance();
      }
    }

    const value = parseFloat(numStr);
    return new Token(TokenType.NUMBER, value, startLine, startCol);
  }

  /** Scan string literal (dengan tanda kutip ganda) → Token STRING */
  scanString() {
    const startCol = this.column;
    const startLine = this.line;
    this.advance(); // skip tanda kutip pembuka "
    let str = '';

    while (!this.isAtEnd() && this.peek() !== '"') {
      if (this.peek() === '\n') {
        this.addError(`String tidak boleh multi-line (baris ${startLine})`);
        break;
      }
      // Handle escape characters
      if (this.peek() === '\\') {
        this.advance(); // skip backslash
        const escaped = this.advance();
        switch (escaped) {
          case 'n':  str += '\n'; break;
          case 't':  str += '\t'; break;
          case '\\': str += '\\'; break;
          case '"':  str += '"';  break;
          default:   str += '\\' + escaped; break;
        }
      } else {
        str += this.advance();
      }
    }

    if (this.isAtEnd()) {
      this.addError(`String yang dibuka di baris ${startLine} tidak ditutup (kurang ")`);
    } else {
      this.advance(); // skip tanda kutip penutup "
    }

    return new Token(TokenType.STRING, str, startLine, startCol);
  }

  /** Scan identifier atau keyword → Token KEYWORD/IDENTIFIER/BOOLEAN/OPERATOR */
  scanIdentifier() {
    const startCol = this.column;
    const startLine = this.line;
    let word = '';

    while (!this.isAtEnd() && this.isAlphaNumeric(this.peek())) {
      word += this.advance();
    }

    // Tentukan tipe token berdasarkan kata
    let type;
    if (BOOLEANS.has(word)) {
      type = TokenType.BOOLEAN;
    } else if (KEYWORDS.has(word)) {
      type = TokenType.KEYWORD;
    } else if (WORD_OPERATORS.has(word)) {
      type = TokenType.OPERATOR;
    } else {
      type = TokenType.IDENTIFIER;
    }

    return new Token(type, word, startLine, startCol);
  }

  /** Scan operator simbol → Token OPERATOR */
  scanOperator() {
    const startCol = this.column;
    const startLine = this.line;

    // Coba match multi-character operator dulu (2 karakter)
    if (!this.isAtEnd() && this.pos + 1 < this.source.length) {
      const twoChar = this.source.substring(this.pos, this.pos + 2);
      for (const op of SYMBOL_OPERATORS) {
        if (op.length === 2 && op === twoChar) {
          this.advance();
          this.advance();
          return new Token(TokenType.OPERATOR, op, startLine, startCol);
        }
      }
    }

    // Coba match single-character operator
    const oneChar = this.peek();
    for (const op of SYMBOL_OPERATORS) {
      if (op.length === 1 && op === oneChar) {
        this.advance();
        return new Token(TokenType.OPERATOR, op, startLine, startCol);
      }
    }

    return null;
  }

  // ---- Main Tokenize Method ----

  /**
   * Tokenize seluruh source code.
   * @returns {{ tokens: Token[], errors: Array }} Hasil tokenisasi
   */
  tokenize() {
    this.tokens = [];
    this.pos = 0;
    this.line = 1;
    this.column = 1;
    this.errors = [];

    while (!this.isAtEnd()) {
      // 1. Skip whitespace
      this.skipWhitespace();
      if (this.isAtEnd()) break;

      // 2. Skip komentar
      if (this.skipComment()) continue;

      const ch = this.peek();

      // 3. Angka → NUMBER
      if (this.isDigit(ch)) {
        this.tokens.push(this.scanNumber());
        continue;
      }

      // 4. String → STRING
      if (ch === '"') {
        this.tokens.push(this.scanString());
        continue;
      }

      // 5. Huruf/underscore → KEYWORD / IDENTIFIER / BOOLEAN / OPERATOR (dan/ato/bukan)
      if (this.isAlpha(ch)) {
        this.tokens.push(this.scanIdentifier());
        continue;
      }

      // 6. Punctuation → PUNCTUATION
      if (PUNCTUATION_CHARS.has(ch)) {
        const startCol = this.column;
        const startLine = this.line;
        this.advance();
        this.tokens.push(new Token(TokenType.PUNCTUATION, ch, startLine, startCol));
        continue;
      }

      // 7. Operator simbol → OPERATOR
      const opToken = this.scanOperator();
      if (opToken) {
        this.tokens.push(opToken);
        continue;
      }

      // 8. Karakter tidak dikenal → Error
      const startCol = this.column;
      const startLine = this.line;
      this.addError(`Karakter tidak dikenal: '${ch}' di baris ${startLine}, kolom ${startCol}`);
      this.advance(); // Skip karakter yang tidak dikenal
    }

    // Tambahkan token EOF di akhir
    this.tokens.push(new Token(TokenType.EOF, null, this.line, this.column));

    return {
      tokens: this.tokens,
      errors: this.errors
    };
  }
}

// ---- Export ----
// Untuk digunakan di modul lain via <script type="module"> atau langsung di browser
if (typeof module !== 'undefined' && module.exports) {
  module.exports = { Lexer, Token, TokenType, KEYWORDS, BOOLEANS, WORD_OPERATORS };
}
