"use strict";
var __createBinding = (this && this.__createBinding) || (Object.create ? (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    var desc = Object.getOwnPropertyDescriptor(m, k);
    if (!desc || ("get" in desc ? !m.__esModule : desc.writable || desc.configurable)) {
      desc = { enumerable: true, get: function() { return m[k]; } };
    }
    Object.defineProperty(o, k2, desc);
}) : (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    o[k2] = m[k];
}));
var __setModuleDefault = (this && this.__setModuleDefault) || (Object.create ? (function(o, v) {
    Object.defineProperty(o, "default", { enumerable: true, value: v });
}) : function(o, v) {
    o["default"] = v;
});
var __importStar = (this && this.__importStar) || (function () {
    var ownKeys = function(o) {
        ownKeys = Object.getOwnPropertyNames || function (o) {
            var ar = [];
            for (var k in o) if (Object.prototype.hasOwnProperty.call(o, k)) ar[ar.length] = k;
            return ar;
        };
        return ownKeys(o);
    };
    return function (mod) {
        if (mod && mod.__esModule) return mod;
        var result = {};
        if (mod != null) for (var k = ownKeys(mod), i = 0; i < k.length; i++) if (k[i] !== "default") __createBinding(result, mod, k[i]);
        __setModuleDefault(result, mod);
        return result;
    };
})();
Object.defineProperty(exports, "__esModule", { value: true });
exports.RpgleFoldingProvider = void 0;
const vscode = __importStar(require("vscode"));
const outputChannel_1 = require("../outputChannel");
class RpgleFoldingProvider {
    provideFoldingRanges(document, context, token) {
        const foldingRanges = [];
        const lines = document.lineCount;
        const config = vscode.workspace.getConfiguration('ibmiSourceFold');
        const enableCommentFolding = config.get('enableCommentFolding', true);
        const enableProcedureFolding = config.get('enableProcedureFolding', true);
        const enableSubroutineFolding = config.get('enableSubroutineFolding', true);
        const enableIfGroupFolding = config.get('enableIfGroupFolding', true);
        const debugMode = config.get('debugMode', false);
        (0, outputChannel_1.debugLog)(`Processing document: ${document.uri.fsPath}, total lines: ${lines}`);
        let inFreeFormat = false;
        for (let i = 0; i < lines; i++) {
            const line = document.lineAt(i);
            const text = line.text;
            const trimmedText = text.trim();
            const upperText = trimmedText.toUpperCase();
            if (upperText.startsWith('/FREE')) {
                inFreeFormat = true;
            }
            if (upperText.startsWith('/END-FREE')) {
                inFreeFormat = false;
            }
            if (enableCommentFolding && this.isCommentStart(text, i, inFreeFormat)) {
                const endLine = this.findCommentEnd(document, i, lines);
                if (endLine > i) {
                    (0, outputChannel_1.debugLog)(`[COMMENT FOLDING] Line ${i}: Comment block created from ${i} to ${endLine}`);
                    foldingRanges.push(new vscode.FoldingRange(i, endLine, vscode.FoldingRangeKind.Comment));
                    i = endLine;
                }
            }
            if (enableProcedureFolding) {
                if (this.isProcedureStart(text)) {
                    const endLine = this.findProcedureEnd(document, i, lines);
                    if (endLine > i) {
                        (0, outputChannel_1.debugLog)(`[PROCEDURE FOLDING] Line ${i}: Procedure block created from ${i} to ${endLine}`, text.trim());
                        foldingRanges.push(new vscode.FoldingRange(i, endLine, vscode.FoldingRangeKind.Region));
                    }
                }
            }
            if (enableSubroutineFolding) {
                if (this.isSubroutineStart(text)) {
                    const endLine = this.findSubroutineEnd(document, i, lines);
                    if (endLine > i) {
                        (0, outputChannel_1.debugLog)(`[SUBROUTINE FOLDING] Line ${i}: Subroutine block created from ${i} to ${endLine}`, text.trim());
                        foldingRanges.push(new vscode.FoldingRange(i, endLine, vscode.FoldingRangeKind.Region));
                    }
                }
            }
            if (enableIfGroupFolding) {
                if (this.isIfStart(text)) {
                    const endLine = this.findIfEnd(document, i, lines);
                    if (endLine > i) {
                        (0, outputChannel_1.debugLog)(`[IF FOLDING] Line ${i}: IF block created from ${i} to ${endLine}`, text);
                        foldingRanges.push(new vscode.FoldingRange(i, endLine, vscode.FoldingRangeKind.Region));
                        i = endLine;
                    }
                }
            }
            if (this.isSelectStart(text)) {
                const endLine = this.findSelectEnd(document, i, lines);
                if (endLine > i) {
                    (0, outputChannel_1.debugLog)(`[SELECT FOLDING] Line ${i}: SELECT block created from ${i} to ${endLine}`, trimmedText);
                    foldingRanges.push(new vscode.FoldingRange(i, endLine, vscode.FoldingRangeKind.Region));
                }
            }
            if (this.isDowStart(text)) {
                const endLine = this.findDowEnd(document, i, lines);
                if (endLine > i) {
                    (0, outputChannel_1.debugLog)(`[DOW/DOU FOLDING] Line ${i}: DOW/DOU block created from ${i} to ${endLine}`, trimmedText);
                    foldingRanges.push(new vscode.FoldingRange(i, endLine, vscode.FoldingRangeKind.Region));
                }
            }
            if (this.isForStart(text)) {
                const endLine = this.findForEnd(document, i, lines);
                if (endLine > i) {
                    (0, outputChannel_1.debugLog)(`[FOR FOLDING] Line ${i}: FOR block created from ${i} to ${endLine}`, trimmedText);
                    foldingRanges.push(new vscode.FoldingRange(i, endLine, vscode.FoldingRangeKind.Region));
                }
            }
            if (this.isFixedFormatSpec(text)) {
                let specType;
                if (/^\d{12}/.test(text)) {
                    specType = text.charAt(17).toUpperCase();
                }
                else if (/^\d{6}\s{5}/.test(text)) {
                    specType = text.charAt(11).toUpperCase();
                }
                else {
                    specType = text.charAt(5).toUpperCase();
                }
                if (specType === 'P' || specType === 'E') {
                    const endLine = this.findFixedFormatEnd(document, i, lines);
                    if (endLine > i) {
                        (0, outputChannel_1.debugLog)(`[FIXED FORMAT FOLDING] Line ${i}: Fixed format ${specType} spec block from ${i} to ${endLine}`, text);
                        foldingRanges.push(new vscode.FoldingRange(i, endLine, vscode.FoldingRangeKind.Region));
                        i = endLine;
                    }
                }
            }
        }
        (0, outputChannel_1.debugLog)(`Total folding ranges created: ${foldingRanges.length}`);
        return foldingRanges;
    }
    isCommentStart(text, lineNum, inFreeFormat) {
        const trimmed = text.trim();
        // Strip numeric prefix (6 or 12 digits) so that lines like "000100     C*" or
        // "202504140004     C*" are correctly identified as comment lines.
        const stripped = this.removeFixedFormatPrefix(trimmed).trimStart();
        if (stripped.startsWith('/**') ||
            stripped.startsWith('/*') ||
            stripped.startsWith('//')) {
            return true;
        }
        if (inFreeFormat) {
            return false;
        }
        return stripped.startsWith('*') &&
            !stripped.startsWith('*=') &&
            !stripped.startsWith('**');
    }
    findCommentEnd(document, startLine, lines) {
        const rawFirst = document.lineAt(startLine).text.trim();
        const firstLine = this.removeFixedFormatPrefix(rawFirst).trimStart();
        // Block comment /* ... */ or /** ... */
        if (firstLine.startsWith('/*')) {
            for (let i = startLine + 1; i < lines; i++) {
                const line = document.lineAt(i).text.trim();
                const stripped = this.removeFixedFormatPrefix(line).trimStart();
                if (stripped.includes('*/')) {
                    return i;
                }
            }
            // No closing */ found — return last line to avoid fallthrough to * comment logic
            return lines - 1;
        }
        for (let i = startLine + 1; i < lines; i++) {
            const line = document.lineAt(i).text;
            const rawTrimmed = line.trim();
            const trimmed = this.removeFixedFormatPrefix(rawTrimmed).trimStart();
            if (trimmed.startsWith('*') && !trimmed.startsWith('*=') && !trimmed.startsWith('**')) {
                continue;
            }
            if (trimmed.startsWith('//')) {
                continue;
            }
            if (trimmed.length === 0) {
                continue;
            }
            return i - 1;
        }
        return lines - 1;
    }
    isProcedureStart(text) {
        const opcode = this.getOpcode(text);
        return opcode === 'DCL-PI' ||
            opcode === 'DCL-PR' ||
            opcode === 'DCL-PROC';
    }
    findProcedureEnd(document, startLine, lines) {
        for (let i = startLine + 1; i < lines; i++) {
            const line = document.lineAt(i).text;
            const opcode = this.getOpcode(line);
            if (opcode === 'END-PI' ||
                opcode === 'END-PR' ||
                opcode === 'END-PROC' ||
                opcode === 'ENDPGM' ||
                opcode === 'ENDP') {
                return i;
            }
        }
        return lines - 1;
    }
    isSubroutineStart(text) {
        const opcode = this.getOpcode(text);
        const result = opcode === 'BEGSR';
        if (result) {
            (0, outputChannel_1.debugLog)(`[DEBUG] isSubroutineStart: opcode: "${opcode}", result: ${result}`, text);
        }
        return result;
    }
    findSubroutineEnd(document, startLine, lines) {
        return this.findBlockEnd(document, startLine, lines, ['BEGSR'], ['ENDSR']);
    }
    isIfStart(text) {
        const opcode = this.getOpcode(text);
        const result = opcode === 'IF';
        if (result) {
            (0, outputChannel_1.debugLog)(`[DEBUG] isIfStart: opcode: "${opcode}", result: ${result}`, text);
        }
        return result;
    }
    findIfEnd(document, startLine, lines) {
        return this.findBlockEnd(document, startLine, lines, ['IF'], ['ENDIF', 'END']);
    }
    isCFixedFormat(text) {
        return this.getFixedFormatSpecChar(text) === 'C';
    }
    getFixedFormatSpecChar(text) {
        if (/^\d{12}/.test(text) && text.length > 17) {
            return text.charAt(17).toUpperCase();
        }
        if (/^\d{6}\s{5}/.test(text) && text.length > 11) {
            return text.charAt(11).toUpperCase();
        }
        if (text.length > 5) {
            return text.charAt(5).toUpperCase();
        }
        return '';
    }
    // Unified method to get opcode from any format (fixed or free)
    getOpcode(text) {
        // Fixed format C/O spec: extract opcode from absolute column position
        if (this.isCFixedFormat(text)) {
            return this.extractFixedFormatOpcode(text);
        }
        // For other formats and free format, extract keyword after removing numeric prefix
        const keywordText = this.removeFixedFormatPrefix(text);
        const trimmedForMatch = keywordText.replace(/^\s+/, '');
        if (trimmedForMatch.length === 0) {
            return '';
        }
        const match = trimmedForMatch.match(/^([A-Z@#])/i);
        if (match) {
            // Collect the full keyword (alphanumeric + hyphens for names like DCL-PROC)
            const keywordMatch = trimmedForMatch.match(/^([A-Z@#][A-Z0-9@#_-]*)/i);
            return keywordMatch ? keywordMatch[1].toUpperCase() : '';
        }
        return '';
    }
    extractFixedFormatOpcode(text) {
        // Fixed format C/O spec opcode positions per IBM documentation:
        // Standard: Column 26-35 (index 25-34), opcode length = 10
        // With 6-digit prefix: Column 32-41 (index 31-40)
        // With 12-digit prefix: Column 38-47 (index 37-46)
        let opcodeStart;
        const opcodeLen = 10;
        if (/^\d{12}/.test(text)) {
            opcodeStart = 37; // 12-digit prefix (12) + Column 26 (25) = 37
        }
        else if (/^\d{6}\s{5}/.test(text)) {
            opcodeStart = 31; // 6-digit prefix (6) + Column 26 (25) = 31
        }
        else {
            opcodeStart = 25; // Standard Column 26 = index 25
        }
        const opcodeEnd = opcodeStart + opcodeLen;
        let raw;
        if (text.length > opcodeEnd) {
            raw = text.substring(opcodeStart, opcodeEnd).trim();
        }
        else if (text.length > opcodeStart) {
            raw = text.substring(opcodeStart).trim();
        }
        else {
            return '';
        }
        const match = raw.match(/^([A-Z]+)/i);
        const opcode = match ? match[1].toUpperCase() : raw.toUpperCase();
        // Simplify fixed-format conditional opcodes to their base form:
        // IFEQ/IFGT/IFLT/IFGE/IFLE/IFNE/IFxx -> IF
        // DOWEQ/DOWGT/... -> DOW, DOUEQ/DOUGT/... -> DOU
        // WHENEQ/WHENGT/... -> WHEN
        // ANDEQ/ANDGT/... -> AND, OREQ/ORGT/... -> OR (for completeness)
        return this.simplifyFixedOpcode(opcode);
    }
    // Map fixed-format conditional opcodes to their base form
    // e.g. IFEQ -> IF, DOWGT -> DOW, DOULE -> DOU, WHENNE -> WHEN
    // Also handles 2-char comparison codes: IFxx -> IF (where xx is any 2 chars after IF)
    simplifyFixedOpcode(opcode) {
        const conditionalSuffixes = ['EQ', 'GT', 'LT', 'GE', 'LE', 'NE'];
        const baseOpcodes = ['IF', 'DO', 'DOW', 'DOU', 'WHEN', 'AND', 'OR'];
        for (const base of baseOpcodes) {
            if (opcode === base) {
                return base;
            }
            // Match base + conditional suffix (e.g. IFEQ, DOWGT, DOULE, WHENNE)
            if (opcode.startsWith(base)) {
                const suffix = opcode.substring(base.length);
                if (conditionalSuffixes.includes(suffix)) {
                    return base;
                }
                // Handle 2-char comparison code (e.g. IFxx where xx is any 2 chars)
                if (suffix.length === 2) {
                    return base;
                }
            }
        }
        return opcode;
    }
    removeFixedFormatPrefix(text) {
        // RPGLE: Remove only the numeric prefix, keep the spacing for proper parsing.
        // IMPORTANT: check 12-digit FIRST — a 12-digit prefix also satisfies /^\d{6}/,
        // so checking 6-digit first would incorrectly strip only 6 of the 12 prefix digits.
        if (/^\d{12}/.test(text) && text.length > 12) {
            return text.substring(12);
        }
        // For 6-digit: skip 6 digits, keep the 5 following spaces
        if (/^\d{6}/.test(text) && text.length > 6) {
            return text.substring(6);
        }
        return text;
    }
    // Generic method to find end of a block with depth tracking
    findBlockEnd(document, startLine, lines, startOpcodes, endOpcodes) {
        let depth = 1;
        for (let i = startLine + 1; i < lines; i++) {
            const line = document.lineAt(i).text;
            // Skip comment lines so that keywords inside comments (e.g. "* IF you want...")
            // do not affect block depth counting.
            const rawTrimmed = line.trim();
            const stripped = this.removeFixedFormatPrefix(rawTrimmed).trimStart();
            const isComment = stripped.startsWith('//') ||
                (stripped.startsWith('/*')) ||
                (stripped.startsWith('*') && !stripped.startsWith('*=') && !stripped.startsWith('**'));
            if (isComment)
                continue;
            const opcode = this.getOpcode(line);
            if (startOpcodes.includes(opcode)) {
                depth++;
                (0, outputChannel_1.debugLog)(`[DEBUG] findBlockEnd: nested ${opcode} at line ${i}, depth: ${depth}`);
            }
            if (endOpcodes.includes(opcode)) {
                depth--;
                (0, outputChannel_1.debugLog)(`[DEBUG] findBlockEnd: ${opcode} at line ${i}, depth: ${depth}`);
                if (depth === 0)
                    return i;
            }
        }
        return lines - 1;
    }
    isSelectStart(text) {
        const opcode = this.getOpcode(text);
        const result = opcode === 'SELECT';
        if (result) {
            (0, outputChannel_1.debugLog)(`[DEBUG] isSelectStart: opcode: "${opcode}", result: ${result}`, text);
        }
        return result;
    }
    findSelectEnd(document, startLine, lines) {
        return this.findBlockEnd(document, startLine, lines, ['SELECT'], ['ENDSL']);
    }
    isDowStart(text) {
        const opcode = this.getOpcode(text);
        const result = opcode === 'DO' || opcode === 'DOW' || opcode === 'DOU';
        if (result) {
            (0, outputChannel_1.debugLog)(`[DEBUG] isDowStart: opcode: "${opcode}", result: ${result}`, text);
        }
        return result;
    }
    findDowEnd(document, startLine, lines) {
        return this.findBlockEnd(document, startLine, lines, ['DO', 'DOW', 'DOU'], ['ENDDO']);
    }
    isForStart(text) {
        const opcode = this.getOpcode(text);
        const result = opcode === 'FOR';
        if (result) {
            (0, outputChannel_1.debugLog)(`[DEBUG] isForStart: opcode: "${opcode}", result: ${result}`, text);
        }
        return result;
    }
    findForEnd(document, startLine, lines) {
        return this.findBlockEnd(document, startLine, lines, ['FOR'], ['ENDFOR']);
    }
    isFixedFormatSpec(text) {
        if (text.length < 12)
            return false;
        const specIndicators = 'HFDCIOP';
        if (/^\d{12}/.test(text)) {
            if (text.length < 18)
                return false;
            return specIndicators.includes(text.charAt(17).toUpperCase());
        }
        if (/^\d{6}\s{5}/.test(text)) {
            if (text.length < 12)
                return false;
            return specIndicators.includes(text.charAt(11).toUpperCase());
        }
        if (text.length < 6)
            return false;
        return specIndicators.includes(text.charAt(5).toUpperCase());
    }
    findFixedFormatEnd(document, startLine, lines) {
        const startText = document.lineAt(startLine).text;
        let startSpec;
        let formatType;
        if (/^\d{12}/.test(startText)) {
            formatType = '12digit';
            startSpec = startText.charAt(17).toUpperCase();
        }
        else if (/^\d{6}\s{5}/.test(startText)) {
            formatType = '6digit';
            startSpec = startText.charAt(11).toUpperCase();
        }
        else {
            formatType = 'standard';
            startSpec = startText.charAt(5).toUpperCase();
        }
        // Helper: get spec char and the character immediately after it (to detect comment lines)
        const getSpecAndNext = (line) => {
            let specIdx;
            if (formatType === '12digit') {
                if (!/^\d{12}/.test(line) || line.length < 18)
                    return { spec: '', next: '' };
                specIdx = 17;
            }
            else if (formatType === '6digit') {
                if (!/^\d{6}\s{5}/.test(line) || line.length < 12)
                    return { spec: '', next: '' };
                specIdx = 11;
            }
            else {
                if (line.length < 6)
                    return { spec: '', next: '' };
                specIdx = 5;
            }
            return {
                spec: line.charAt(specIdx).toUpperCase(),
                next: specIdx + 1 < line.length ? line.charAt(specIdx + 1) : ' ',
            };
        };
        let lastMatchLine = startLine;
        for (let i = startLine + 1; i < lines; i++) {
            const line = document.lineAt(i).text;
            const { spec, next } = getSpecAndNext(line);
            if (spec === '')
                continue; // line too short or wrong prefix format, skip
            // A comment line in fixed-format RPGLE looks like: <spec>* ...
            // e.g. "C*", "D*", "P*", "H*" — the character after the spec letter is '*'
            // These should NOT interrupt a block that spans multiple spec sections.
            if (next === '*')
                continue;
            if (spec !== startSpec) {
                return lastMatchLine;
            }
            lastMatchLine = i;
        }
        return lastMatchLine > startLine ? lastMatchLine : lines - 1;
    }
}
exports.RpgleFoldingProvider = RpgleFoldingProvider;
//# sourceMappingURL=rpgleFolding.js.map