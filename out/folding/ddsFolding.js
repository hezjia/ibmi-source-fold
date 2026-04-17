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
exports.DdsFoldingProvider = void 0;
const vscode = __importStar(require("vscode"));
const outputChannel_1 = require("../outputChannel");
class DdsFoldingProvider {
    provideFoldingRanges(document, context, token) {
        const foldingRanges = [];
        const lines = document.lineCount;
        const config = vscode.workspace.getConfiguration('ibmiSourceFold');
        const enableCommentFolding = config.get('enableCommentFolding', true);
        const enableRecordFolding = config.get('enableDspfRecordFolding', true);
        (0, outputChannel_1.debugLog)(`[DDS] Processing document: ${document.uri.fsPath}, total lines: ${lines}`);
        for (let i = 0; i < lines; i++) {
            const line = document.lineAt(i);
            const text = line.text;
            const trimmedText = text.trim();
            if (enableCommentFolding && this.isCommentLine(trimmedText)) {
                const endLine = this.findCommentBlockEnd(document, i, lines);
                if (endLine > i) {
                    foldingRanges.push(new vscode.FoldingRange(i, endLine, vscode.FoldingRangeKind.Comment));
                    i = endLine;
                }
            }
            if (enableRecordFolding && this.isRecordFormatStart(trimmedText)) {
                const endLine = this.findRecordFormatEnd(document, i, lines);
                if (endLine > i) {
                    foldingRanges.push(new vscode.FoldingRange(i, endLine, vscode.FoldingRangeKind.Region));
                    i = endLine;
                }
            }
            if (this.isKeySpecification(trimmedText)) {
                const endLine = this.findKeyEnd(document, i, lines);
                if (endLine > i) {
                    foldingRanges.push(new vscode.FoldingRange(i, endLine, vscode.FoldingRangeKind.Region));
                    i = endLine;
                }
            }
        }
        (0, outputChannel_1.debugLog)(`[DDS] Total folding ranges created: ${foldingRanges.length}`);
        return foldingRanges;
    }
    isCommentLine(text) {
        return text.startsWith('*') && !text.startsWith('**');
    }
    findCommentBlockEnd(document, startLine, lines) {
        for (let i = startLine + 1; i < lines; i++) {
            const line = document.lineAt(i).text.trim();
            if (!line.startsWith('*') || line.startsWith('**')) {
                return i - 1;
            }
        }
        return lines - 1;
    }
    isRecordFormatStart(text) {
        const upper = text.toUpperCase();
        return upper.includes('R ') && upper.includes('REF') ||
            upper.match(/^\s{5}R\s+\w+/) !== null ||
            upper.match(/^\s{5}\w+\s+R\s+/) !== null;
    }
    findRecordFormatEnd(document, startLine, lines) {
        const firstLine = document.lineAt(startLine).text;
        const startIndent = this.getIndent(firstLine);
        for (let i = startLine + 1; i < lines; i++) {
            const line = document.lineAt(i).text;
            const trimmed = line.trim();
            if (trimmed.length === 0)
                continue;
            const currentIndent = this.getIndent(line);
            const upper = trimmed.toUpperCase();
            if (upper.match(/^\s{5}R\s+\w+/) !== null ||
                upper.match(/^\s{5}\w+\s+R\s+/) !== null) {
                return i - 1;
            }
            if (currentIndent <= startIndent && (upper.includes('K ') || upper.includes('REF'))) {
                return i - 1;
            }
            if (trimmed.startsWith('**') && i > startLine + 1) {
                return i - 1;
            }
        }
        return lines - 1;
    }
    isKeySpecification(text) {
        const upper = text.toUpperCase();
        return upper.includes('K ') && upper.match(/\d+/)?.[0] !== undefined;
    }
    findKeyEnd(document, startLine, lines) {
        const firstLine = document.lineAt(startLine).text;
        const startIndent = this.getIndent(firstLine);
        for (let i = startLine + 1; i < lines; i++) {
            const line = document.lineAt(i).text;
            const trimmed = line.trim();
            if (trimmed.length === 0)
                continue;
            const currentIndent = this.getIndent(line);
            if (currentIndent <= startIndent) {
                return i - 1;
            }
            const upper = trimmed.toUpperCase();
            if (upper.match(/^\s{5}R\s+/) !== null) {
                return i - 1;
            }
        }
        return lines - 1;
    }
    getIndent(text) {
        return text.search(/\S|$/);
    }
}
exports.DdsFoldingProvider = DdsFoldingProvider;
//# sourceMappingURL=ddsFolding.js.map