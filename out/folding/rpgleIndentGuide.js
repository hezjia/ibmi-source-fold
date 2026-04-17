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
exports.RpgleIndentGuideProvider = void 0;
const vscode = __importStar(require("vscode"));
const rpgleFolding_1 = require("./rpgleFolding");
class RpgleIndentGuideProvider {
    constructor() {
        this.decorationTypes = [];
        this.foldingProvider = new rpgleFolding_1.RpgleFoldingProvider();
    }
    activate(context) {
        this.configSubscription = vscode.workspace.onDidChangeConfiguration(e => {
            if (e.affectsConfiguration('ibmiSourceFold.enableIndentGuide')) {
                if (this.activeEditor) {
                    this.refreshDecorations(this.activeEditor);
                }
            }
        });
        this.activeEditorSubscription = vscode.window.onDidChangeActiveTextEditor(editor => {
            this.activeEditor = editor;
            if (editor) {
                this.refreshDecorations(editor);
            }
        });
        this.editDetectionSubscription = vscode.workspace.onDidChangeTextDocument(e => {
            if (this.activeEditor && e.document === this.activeEditor.document) {
                if (this.refreshTimeout) {
                    clearTimeout(this.refreshTimeout);
                }
                this.refreshTimeout = setTimeout(() => {
                    this.refreshDecorations(this.activeEditor);
                }, 100);
            }
        });
        this.activeEditor = vscode.window.activeTextEditor;
        if (this.activeEditor) {
            this.refreshDecorations(this.activeEditor);
        }
    }
    deactivate() {
        if (this.refreshTimeout) {
            clearTimeout(this.refreshTimeout);
        }
        this.configSubscription?.dispose();
        this.activeEditorSubscription?.dispose();
        this.editDetectionSubscription?.dispose();
        this.clearAllDecorations();
    }
    clearAllDecorations() {
        if (this.activeEditor) {
            for (const dt of this.decorationTypes) {
                this.activeEditor.setDecorations(dt, []);
                dt.dispose();
            }
            this.decorationTypes = [];
        }
    }
    refreshDecorations(editor) {
        const config = vscode.workspace.getConfiguration('ibmiSourceFold');
        const enableIndentGuide = config.get('enableIndentGuide', true);
        if (!enableIndentGuide) {
            this.clearAllDecorations();
            return;
        }
        const doc = editor.document;
        if (doc.languageId !== 'rpgle' && doc.languageId !== 'sqlrpgle' && doc.languageId !== 'rpg') {
            this.clearAllDecorations();
            return;
        }
        const { lineDepths, lineInsertPositions } = this.calculateLineDepths(doc);
        this.createDecorations(editor, lineDepths, lineInsertPositions);
    }
    // =====================================================================
    // Format detection helpers
    // =====================================================================
    /**
     * Detect the format type of a line and return structured info.
     * Returns null for empty or unparseable lines.
     */
    parseLine(text) {
        if (text.trim().length === 0)
            return null;
        const prefixMatch = text.match(/^(\d{12}|\d{6})/);
        if (prefixMatch) {
            const prefixLength = prefixMatch[0].length;
            const body = text.substring(prefixLength);
            if (body.length > 5) {
                const specChar = body.charAt(5).toUpperCase();
                if ('HFDCIOP*'.includes(specChar)) {
                    const opcode = this.extractFixedOpcodeFromBody(body);
                    return {
                        format: prefixLength === 12 ? 'fixed12' : 'fixed6',
                        body,
                        opcode,
                        prefixLength
                    };
                }
            }
            const trimmed = body.trim();
            const keywordMatch = trimmed.match(/^([A-Z@#][A-Z0-9@#_-]*)/i);
            const opcode = keywordMatch ? this.simplifyOpcode(keywordMatch[1].toUpperCase()) : '';
            return {
                format: 'free',
                body,
                opcode,
                prefixLength
            };
        }
        // Fixed0 / no-prefix fixed format: spec char at column 6, with any prefix in columns 1-5.
        // This handles lines like "xxx  C      IF-START     IF ..." as fixed0.
        if (text.length > 6) {
            const specChar = text.charAt(5).toUpperCase();
            if ('HFDCIOP'.includes(specChar)) {
                const body = text;
                const opcode = this.extractFixedOpcodeFromBody(body);
                return { format: 'fixed0', body, opcode };
            }
            // Lines with a 5-column sequence/comment area and a free-format statement after column 6.
            // Example: "xxxxx  Select;" should return SELECT as the opcode.
            if (text.charAt(5) === ' ' && text.substring(0, 5).trim().length > 0) {
                const body = text.substring(5);
                const trimmed = body.trim();
                const keywordMatch = trimmed.match(/^([A-Z@#][A-Z0-9@#_-]*)/i);
                const opcode = keywordMatch ? this.simplifyOpcode(keywordMatch[1].toUpperCase()) : '';
                return {
                    format: 'free',
                    body,
                    opcode,
                    prefixLength: 5
                };
            }
        }
        // Free format
        const trimmed = text.trim();
        const keywordMatch = trimmed.match(/^([A-Z@#][A-Z0-9@#_-]*)/i);
        const opcode = keywordMatch ? this.simplifyOpcode(keywordMatch[1].toUpperCase()) : '';
        return { format: 'free', body: text, opcode };
    }
    /**
     * Extract opcode from fixed format body (after prefix removal)
     */
    extractFixedOpcodeFromBody(body) {
        // The opcode lives at fixed column 26 in the original fixed-format area.
        // After stripping only the numeric prefix, the remaining body still begins with
        // the standard fixed-format prefix space area, so the opcode is always at index 25.
        const opcodeOffset = 25;
        if (body.length <= opcodeOffset)
            return '';
        const raw = body.substring(opcodeOffset, opcodeOffset + 10).trim();
        const match = raw.match(/^([A-Z]+)/i);
        const opcode = match ? match[1].toUpperCase() : raw.toUpperCase();
        return this.simplifyOpcode(opcode);
    }
    /**
     * Simplify conditional opcodes: IFEQ -> IF, DOWGT -> DOW, DOUEQ -> DOU, etc.
     */
    simplifyOpcode(opcode) {
        const conditionalSuffixes = ['EQ', 'GT', 'LT', 'GE', 'LE', 'NE'];
        const baseOpcodes = ['IF', 'DO', 'DOW', 'DOU', 'FOR', 'FOR-EACH', 'WHEN', 'ELSE', 'END', 'AND', 'OR'];
        // Normalize things like IFxx, DOWxx, DOUxx, ENDyy so the indent logic can handle them.
        for (const base of baseOpcodes) {
            if (opcode === base)
                return base;
            if (opcode.startsWith(base)) {
                const suffix = opcode.substring(base.length);
                if (conditionalSuffixes.includes(suffix) || suffix.length === 2) {
                    return base;
                }
            }
        }
        return opcode;
    }
    /**
     * Get the character index where the opcode starts in the original line text.
     * Used for positioning the decoration.
     */
    getOpcodeCharIndex(text) {
        // Fixed format opcode starts at different absolute columns depending on numeric prefix.
        if (/^\d{12}/.test(text)) {
            return 37; // 12-digit prefix + opcode column 26 => index 37
        }
        if (/^\d{6}/.test(text)) {
            return 31; // 6-digit prefix + opcode column 26 => index 31
        }
        return 25; // standard fixed format opcode at column 26
    }
    // =====================================================================
    // Comment detection
    // =====================================================================
    isCommentLine(text) {
        const parsed = this.parseLine(text);
        if (!parsed)
            return true; // empty line treated as comment (skip)
        const { format, body, prefixLength } = parsed;
        if (format === 'free') {
            const textToCheck = prefixLength ? body : text;
            const trimmed = textToCheck.trim();
            // Free format comments
            if (trimmed.startsWith('//'))
                return true;
            if (trimmed.startsWith('/*') || trimmed.startsWith('/**'))
                return true;
            if (trimmed.startsWith('*') && !trimmed.startsWith('**') && !trimmed.startsWith('*='))
                return true;
            return false;
        }
        // Fixed format: check if spec char is followed by *
        // The spec char position in body is always at index 5
        // (after removing prefix, body starts with "     X" where X is the spec char)
        if (body.length > 6) {
            const specChar = body.charAt(5).toUpperCase();
            const nextChar = body.charAt(6);
            // Spec chars: H, F, D, C, I, O, P
            if ('HFDCIOP'.includes(specChar) && nextChar === '*') {
                return true;
            }
        }
        // Also check if line after removing prefix starts with * (no spec char)
        const bodyTrimmed = body.trimStart();
        if (bodyTrimmed.startsWith('*') && !bodyTrimmed.startsWith('**') && !bodyTrimmed.startsWith('*=')) {
            return true;
        }
        if (bodyTrimmed.startsWith('//'))
            return true;
        if (bodyTrimmed.startsWith('/*') || bodyTrimmed.startsWith('/**'))
            return true;
        return false;
    }
    // =====================================================================
    // Depth calculation
    // =====================================================================
    calculateLineDepths(document) {
        const lineDepths = new Map();
        const lineInsertPositions = new Map();
        const majorBlocks = ['IF', 'DO', 'DOW', 'DOU', 'FOR', 'FOR-EACH', 'SELECT'];
        const minorBlocks = ['WHEN', 'OTHER', 'ELSE', 'ELSEIF'];
        const blockEnds = ['ENDIF', 'ENDDO', 'ENDSL', 'ENDFOR', 'END'];
        let depth = 0;
        const depthPositions = [0];
        let inBlockComment = false;
        for (let lineNum = 0; lineNum < document.lineCount; lineNum++) {
            const line = document.lineAt(lineNum).text;
            const parsed = this.parseLine(line);
            const trimmed = line.trim();
            const prefixOffset = parsed?.format === 'free' && typeof parsed.prefixLength === 'number' ? parsed.prefixLength : 0;
            const lineForIndent = prefixOffset ? line.substring(prefixOffset) : line;
            if (parsed?.format === 'free') {
                if (inBlockComment) {
                    if (trimmed.includes('*/')) {
                        inBlockComment = false;
                    }
                    continue;
                }
                if (trimmed.startsWith('//')) {
                    continue;
                }
                if (trimmed.startsWith('/*')) {
                    if (!trimmed.includes('*/')) {
                        inBlockComment = true;
                    }
                    continue;
                }
                if (trimmed.startsWith('*') && !trimmed.startsWith('**') && !trimmed.startsWith('*=')) {
                    continue;
                }
            }
            if (this.isCommentLine(line)) {
                continue;
            }
            const opcode = parsed ? parsed.opcode : '';
            const firstNonSpace = lineForIndent.search(/\S/);
            const keywordColumn = firstNonSpace >= 0 ? firstNonSpace + prefixOffset : 0;
            // Major block start
            if (majorBlocks.includes(opcode)) {
                if (depth > 0) {
                    lineDepths.set(lineNum, depth);
                    lineInsertPositions.set(lineNum, depthPositions.slice(1, depth + 1));
                }
                depth++;
                depthPositions[depth] = keywordColumn;
                continue;
            }
            // Minor block (WHEN/OTHER)
            if (minorBlocks.includes(opcode)) {
                if (depth > 0) {
                    lineDepths.set(lineNum, depth);
                    lineInsertPositions.set(lineNum, depthPositions.slice(1, depth + 1));
                }
                continue;
            }
            // Block end
            if (blockEnds.includes(opcode)) {
                depth--;
                if (depth < 0) {
                    depth = 0;
                }
                if (depth > 0) {
                    lineDepths.set(lineNum, depth);
                    lineInsertPositions.set(lineNum, depthPositions.slice(1, depth + 1));
                }
                continue;
            }
            // Regular lines
            if (depth > 0) {
                lineDepths.set(lineNum, depth);
                lineInsertPositions.set(lineNum, depthPositions.slice(1, depth + 1));
            }
        }
        return { lineDepths, lineInsertPositions };
    }
    // =====================================================================
    // Decoration rendering
    // =====================================================================
    createDecorations(editor, lineDepths, lineInsertPositions) {
        this.clearAllDecorations();
        const decorations = [];
        for (const [lineNum, depth] of lineDepths) {
            const line = editor.document.lineAt(lineNum);
            const text = line.text;
            const parsed = this.parseLine(text);
            if (parsed && parsed.format === 'free') {
                const insertPositions = lineInsertPositions.get(lineNum) ?? [];
                for (let level = 0; level < insertPositions.length; level++) {
                    const insertPos = insertPositions[level];
                    if (insertPos > text.length)
                        continue;
                    decorations.push({
                        range: new vscode.Range(lineNum, insertPos, lineNum, insertPos),
                        depth: level + 1,
                        isFree: true
                    });
                }
            }
            else {
                const insertPos = this.getOpcodeCharIndex(text);
                if (insertPos > text.length)
                    continue;
                decorations.push({
                    range: new vscode.Range(lineNum, insertPos, lineNum, insertPos),
                    depth: depth,
                    isFree: false
                });
            }
        }
        // Group by depth
        const depthGroups = new Map();
        for (const dec of decorations) {
            const group = depthGroups.get(dec.depth) || [];
            group.push(dec);
            depthGroups.set(dec.depth, group);
        }
        const colors = [
            '#89b4fa', // depth 1: blue
            '#a6e3a1', // depth 2: green
            '#f9e2af', // depth 3: yellow
            '#fab387', // depth 4: orange
            '#f5c2e7', // depth 5: pink
            '#94e2d5', // depth 6: cyan
        ];
        for (const [depth, decs] of depthGroups) {
            const colorIndex = Math.min(depth, colors.length) - 1;
            const color = colors[colorIndex];
            const isAnyFree = decs.some(d => d.isFree);
            const indentStr = isAnyFree ? '| ' : '| '.repeat(depth).trimEnd() + ' ';
            const decorationType = vscode.window.createTextEditorDecorationType({
                before: {
                    contentText: indentStr,
                    color: color,
                    fontWeight: 'bold'
                },
                rangeBehavior: vscode.DecorationRangeBehavior.ClosedOpen
            });
            const ranges = decs.map(d => d.range);
            editor.setDecorations(decorationType, ranges);
            this.decorationTypes.push(decorationType);
        }
    }
}
exports.RpgleIndentGuideProvider = RpgleIndentGuideProvider;
function clearTimeout(refreshTimeout) {
    throw new Error('Function not implemented.');
}
function setTimeout(arg0, arg1) {
    throw new Error('Function not implemented.');
}
//# sourceMappingURL=rpgleIndentGuide.js.map