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
class RpgleFoldingProvider {
    provideFoldingRanges(document, context, token) {
        const foldingRanges = [];
        const lines = document.lineCount;
        const config = vscode.workspace.getConfiguration('ibmiSourceFold');
        const enableCommentFolding = config.get('enableCommentFolding', true);
        const enableProcedureFolding = config.get('enableProcedureFolding', true);
        const enableSubroutineFolding = config.get('enableSubroutineFolding', true);
        const enableIfGroupFolding = config.get('enableIfGroupFolding', false);
        for (let i = 0; i < lines; i++) {
            const line = document.lineAt(i);
            const text = line.text;
            const trimmedText = text.trim();
            if (enableCommentFolding && this.isCommentStart(text, i)) {
                const endLine = this.findCommentEnd(document, i, lines);
                if (endLine > i) {
                    foldingRanges.push(new vscode.FoldingRange(i, endLine, vscode.FoldingRangeKind.Comment));
                    i = endLine;
                }
            }
            if (enableProcedureFolding) {
                if (this.isProcedureStart(text)) {
                    const endLine = this.findProcedureEnd(document, i, lines);
                    if (endLine > i) {
                        foldingRanges.push(new vscode.FoldingRange(i, endLine, vscode.FoldingRangeKind.Region));
                        i = endLine;
                    }
                }
            }
            if (enableSubroutineFolding) {
                if (this.isSubroutineStart(text)) {
                    const endLine = this.findSubroutineEnd(document, i, lines);
                    if (endLine > i) {
                        foldingRanges.push(new vscode.FoldingRange(i, endLine, vscode.FoldingRangeKind.Region));
                        i = endLine;
                    }
                }
            }
            if (enableIfGroupFolding) {
                if (this.isIfStart(trimmedText)) {
                    const endLine = this.findIfEnd(document, i, lines);
                    if (endLine > i) {
                        foldingRanges.push(new vscode.FoldingRange(i, endLine, vscode.FoldingRangeKind.Region));
                        i = endLine;
                    }
                }
            }
            if (this.isFixedFormatSpec(text)) {
                const specType = text.charAt(5).toUpperCase();
                if (specType === 'P' || specType === 'E') {
                    const endLine = this.findFixedFormatEnd(document, i, lines);
                    if (endLine > i) {
                        foldingRanges.push(new vscode.FoldingRange(i, endLine, vscode.FoldingRangeKind.Region));
                        i = endLine;
                    }
                }
            }
        }
        return foldingRanges;
    }
    isCommentStart(text, lineNum) {
        const trimmed = text.trim();
        return trimmed.startsWith('/**') ||
            trimmed.startsWith('/*') ||
            trimmed.startsWith('//') ||
            (trimmed.startsWith('*') && !trimmed.startsWith('*=') && !trimmed.startsWith('**') && lineNum === 0);
    }
    findCommentEnd(document, startLine, lines) {
        const firstLine = document.lineAt(startLine).text.trim();
        if (firstLine.startsWith('/**')) {
            for (let i = startLine + 1; i < lines; i++) {
                const line = document.lineAt(i).text.trim();
                if (line.includes('*/')) {
                    return i;
                }
            }
        }
        if (firstLine.startsWith('/*')) {
            for (let i = startLine + 1; i < lines; i++) {
                const line = document.lineAt(i).text.trim();
                if (line.includes('*/')) {
                    return i;
                }
            }
        }
        for (let i = startLine + 1; i < lines; i++) {
            const line = document.lineAt(i).text;
            const trimmed = line.trim();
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
        const trimmed = text.trim().toUpperCase();
        return trimmed.startsWith('DCL-PI') ||
            trimmed.startsWith('DCL-PR') ||
            trimmed.startsWith('DCL-PROC') ||
            trimmed.match(/^P(I|ROCEDURE)\s+/i) !== null ||
            trimmed.match(/^PROCEDURE\s*\(/i) !== null;
    }
    findProcedureEnd(document, startLine, lines) {
        for (let i = startLine + 1; i < lines; i++) {
            const line = document.lineAt(i).text.trim().toUpperCase();
            if (line.startsWith('END-PROC') ||
                line.startsWith('ENDP') ||
                line.match(/^END-P(R|RO)/) !== null) {
                return i;
            }
        }
        return lines - 1;
    }
    isSubroutineStart(text) {
        const trimmed = text.trim().toUpperCase();
        return trimmed.startsWith('BEGSR') ||
            trimmed.match(/^BEGSR\s+/) !== null ||
            trimmed.match(/^\s*[A-Z][A-Z0-9_]{0,10}\s+BEGSR/) !== null;
    }
    findSubroutineEnd(document, startLine, lines) {
        let srDepth = 1;
        for (let i = startLine + 1; i < lines; i++) {
            const line = document.lineAt(i).text.trim();
            const begSrMatch = line.match(/BEGSR\s+/i);
            if (begSrMatch) {
                srDepth++;
            }
            const endSrMatch = line.match(/ENDSR/i);
            if (endSrMatch) {
                srDepth--;
                if (srDepth === 0) {
                    return i;
                }
            }
        }
        return lines - 1;
    }
    isIfStart(text) {
        const upper = text.toUpperCase();
        return upper.startsWith('IF') && !upper.startsWith('IFSR') && !upper.startsWith('IFNOT');
    }
    findIfEnd(document, startLine, lines) {
        let ifDepth = 1;
        for (let i = startLine + 1; i < lines; i++) {
            const line = document.lineAt(i).text.trim();
            if (line.match(/^\s*IF\s/i)) {
                ifDepth++;
            }
            if (line.match(/^\s*ENDIF\s*/i) || line.match(/^\s*END\s*/i)) {
                ifDepth--;
                if (ifDepth === 0) {
                    return i;
                }
            }
        }
        return lines - 1;
    }
    isFixedFormatSpec(text) {
        if (text.length < 6)
            return false;
        const specIndicators = 'HFDEILO';
        const specChar = text.charAt(5).toUpperCase();
        return specIndicators.includes(specChar) && !isNaN(parseInt(text.charAt(6)));
    }
    findFixedFormatEnd(document, startLine, lines) {
        const startText = document.lineAt(startLine).text;
        const startSpec = startText.charAt(5).toUpperCase();
        for (let i = startLine + 1; i < lines; i++) {
            const line = document.lineAt(i).text;
            if (line.length < 6)
                continue;
            const spec = line.charAt(5).toUpperCase();
            if (spec !== startSpec) {
                return i - 1;
            }
        }
        return lines - 1;
    }
}
exports.RpgleFoldingProvider = RpgleFoldingProvider;
//# sourceMappingURL=rpgleFolding.js.map