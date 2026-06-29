# 🏮 BetawiScript — Kompiler Mini dengan Bahasa Betawi

> Proyek Mata Kuliah **Teknik Kompilasi** — Semester 6

BetawiScript adalah bahasa pemrograman mini yang menggunakan **sintaks Bahasa Betawi** sebagai keyword-nya. Proyek ini mengimplementasikan seluruh pipeline kompilasi dari awal hingga akhir, lengkap dengan Web IDE interaktif.

---

## 📋 Daftar Isi
- [Tentang Proyek](#-tentang-proyek)
- [Fitur](#-fitur)
- [Cara Menjalankan](#-cara-menjalankan)
- [Desain Bahasa](#-desain-bahasa)
- [Pipeline Kompilasi](#-pipeline-kompilasi)
- [Struktur Proyek](#-struktur-proyek)

---

## 📖 Tentang Proyek

Proyek ini membuat **kompiler mini** lengkap yang memproses bahasa pemrograman buatan sendiri dengan sintaks Bahasa Betawi. Kompiler ini mengimplementasikan 7 tahap utama kompilasi:

1. **Lexer** (Tokenizer) — Memecah source code menjadi token
2. **Parser** — Membuat Parse Tree dari token
3. **AST** — Mengubah Parse Tree menjadi Abstract Syntax Tree
4. **Semantic Analysis** — Analisis makna & validasi
5. **Code Optimization** — Optimasi kode untuk efisiensi
6. **Code Generation** — Menghasilkan kode JavaScript
7. **Execution** — Menjalankan kode yang dihasilkan

---

## ✨ Fitur

- 🔤 **7 Tipe Token**: KEYWORD, IDENTIFIER, NUMBER, STRING, OPERATOR, PUNCTUATION, BOOLEAN
- 🌳 **Visualisasi Parse Tree & AST**: Tampilan tree interaktif
- 📊 **Symbol Table**: Track variabel & fungsi
- 🚀 **4 Teknik Optimasi**: Constant Folding, Propagation, Dead Code Elimination, Strength Reduction
- 💻 **Web IDE Premium**: Dark-mode, syntax highlighting, contoh program
- ⚡ **Eksekusi Real-time**: Compile & run langsung di browser

---

## 🚀 Cara Menjalankan

Cukup buka file `index.html` di browser:

```
1. Double-click file index.html
2. Atau buka dengan browser: Chrome / Firefox / Edge
3. Tidak perlu install apapun!
```

---

## 📝 Desain Bahasa

### Keyword

| Betawi | Fungsi | Contoh |
|--------|--------|--------|
| `bikin` | Deklarasi variabel | `bikin x = 10;` |
| `tetep` | Konstanta | `tetep PI = 3.14;` |
| `kalo` | If | `kalo (x > 0) { ... }` |
| `kaga` | Else | `kaga { ... }` |
| `selama` | While | `selama (x > 0) { ... }` |
| `muter` | For | `muter (bikin i = 0; i < 10; i += 1) { ... }` |
| `fungsi` | Function | `bikin f = fungsi(x) { ... };` |
| `balikin` | Return | `balikin hasil;` |
| `bener` | True | `bikin aktif = bener;` |
| `salah` | False | `bikin mati = salah;` |
| `kosong` | Null | `bikin data = kosong;` |
| `berenti` | Break | `berenti;` |
| `lanjut` | Continue | `lanjut;` |

### Fungsi Bawaan

| Betawi | Fungsi | Penjelasan |
|--------|--------|------------|
| `omong()` | print | Output ke console |
| `tanya()` | input | Input dari user |
| `ppianjang()` | length | Panjang string/array |
| `tipe()` | typeof | Cek tipe data |
| `angkain()` | parseInt | Konversi ke integer |
| `desimalin()` | parseFloat | Konversi ke float |

### Operator

| Betawi | JavaScript | Tipe |
|--------|-----------|------|
| `dan` | `&&` | Logika AND |
| `ato` | `\|\|` | Logika OR |
| `bukan` | `!` | Logika NOT |
| `+` `-` `*` `/` `%` | sama | Aritmatika |
| `==` `!=` `<` `>` `<=` `>=` | sama | Perbandingan |

---

## 🔧 Pipeline Kompilasi

```
Source Code (BetawiScript)
        │
        ▼
  ┌──────────┐
  │  LEXER   │  → Array of Tokens (7 tipe)
  └──────────┘
        │
        ▼
  ┌──────────┐
  │  PARSER  │  → Parse Tree (CST)
  └──────────┘
        │
        ▼
  ┌──────────┐
  │   AST    │  → Abstract Syntax Tree
  └──────────┘
        │
        ▼
  ┌──────────┐
  │ SEMANTIC │  → Annotated AST + Errors
  └──────────┘
        │
        ▼
  ┌──────────┐
  │OPTIMIZER │  → Optimized AST
  └──────────┘
        │
        ▼
  ┌──────────┐
  │ CODEGEN  │  → JavaScript Code
  └──────────┘
        │
        ▼
  ┌──────────┐
  │ EXECUTE  │  → Output / Result
  └──────────┘
```

---

## 📁 Struktur Proyek

```
Kompiler-BetawiScript/
├── index.html              # Web IDE utama
├── css/
│   └── style.css           # Styling premium dark-mode
├── src/
│   ├── lexer.js            # Lexer / Tokenizer
│   ├── parser.js           # Parser → Parse Tree
│   ├── ast.js              # Parse Tree → AST
│   ├── semantic.js         # Semantic Analyzer
│   ├── optimizer.js        # Code Optimizer
│   ├── codegen.js          # Code Generator → JavaScript
│   └── compiler.js         # Pipeline orchestrator + contoh 
└── README.md               # Dokumentasi project ini


---

## 📄 Contoh Program

```javascript
// Menghitung Faktorial
bikin faktorial = fungsi(n) {
  kalo (n <= 1) {
    balikin 1;
  } kaga {
    balikin n * faktorial(n - 1);
  }
};

bikin hasil = faktorial(5);
omong("Faktorial 5 = " + hasil);

