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
exports.ClleFoldingProvider = void 0;
const vscode = __importStar(require("vscode"));
class ClleFoldingProvider {
    provideFoldingRanges(document, context, token) {
        const foldingRanges = [];
        const lines = document.lineCount;
        const config = vscode.workspace.getConfiguration('ibmiSourceFold');
        const enableCommentFolding = config.get('enableCommentFolding', true);
        const enableProcedureFolding = config.get('enableProcedureFolding', true);
        const enableIfGroupFolding = config.get('enableIfGroupFolding', false);
        for (let i = 0; i < lines; i++) {
            const line = document.lineAt(i);
            const text = line.text;
            const trimmedText = text.trim();
            if (enableCommentFolding && this.isCommentBlockStart(trimmedText)) {
                const endLine = this.findCommentBlockEnd(document, i, lines);
                if (endLine > i) {
                    foldingRanges.push(new vscode.FoldingRange(i, endLine, vscode.FoldingRangeKind.Comment));
                    i = endLine;
                }
            }
            if (enableProcedureFolding && this.isProcedureStart(trimmedText)) {
                const endLine = this.findProcedureEnd(document, i, lines);
                if (endLine > i) {
                    foldingRanges.push(new vscode.FoldingRange(i, endLine, vscode.FoldingRangeKind.Region));
                    i = endLine;
                }
            }
            if (enableIfGroupFolding && this.isIfStart(trimmedText)) {
                const endLine = this.findIfEnd(document, i, lines);
                if (endLine > i) {
                    foldingRanges.push(new vscode.FoldingRange(i, endLine, vscode.FoldingRangeKind.Region));
                    i = endLine;
                }
            }
            if (this.isSelectStart(trimmedText)) {
                const endLine = this.findSelectEnd(document, i, lines);
                if (endLine > i) {
                    foldingRanges.push(new vscode.FoldingRange(i, endLine, vscode.FoldingRangeKind.Region));
                    i = endLine;
                }
            }
            if (this.isDclGroupStart(trimmedText)) {
                const endLine = this.findDclGroupEnd(document, i, lines);
                if (endLine > i) {
                    foldingRanges.push(new vscode.FoldingRange(i, endLine, vscode.FoldingRangeKind.Region));
                    i = endLine;
                }
            }
        }
        return foldingRanges;
    }
    isCommentBlockStart(text) {
        return text.startsWith('/*');
    }
    findCommentBlockEnd(document, startLine, lines) {
        for (let i = startLine + 1; i < lines; i++) {
            const line = document.lineAt(i).text.trim();
            if (line.includes('*/')) {
                return i;
            }
        }
        return lines - 1;
    }
    isProcedureStart(text) {
        const upper = text.toUpperCase();
        return upper.startsWith('PGM') ||
            upper.startsWith('DCLPRC') ||
            upper.startsWith('PROMPT');
    }
    findProcedureEnd(document, startLine, lines) {
        let depth = 1;
        for (let i = startLine + 1; i < lines; i++) {
            const line = document.lineAt(i).text.trim().toUpperCase();
            if (line.startsWith('PGM') && i > startLine) {
                depth++;
            }
            if (line.startsWith('ENDPGM') || line.startsWith('ENDP')) {
                depth--;
                if (depth === 0) {
                    return i;
                }
            }
        }
        return lines - 1;
    }
    isIfStart(text) {
        const upper = text.toUpperCase();
        return upper.startsWith('IF') &&
            !upper.startsWith('IFC') &&
            (upper.includes('( COND') || upper.includes('(&') || upper.match(/^IF\s/i) !== null);
    }
    findIfEnd(document, startLine, lines) {
        let ifDepth = 1;
        for (let i = startLine + 1; i < lines; i++) {
            const line = document.lineAt(i).text.trim().toUpperCase();
            if (line.match(/^IF\s/i) || line.includes('( COND')) {
                ifDepth++;
            }
            if (line.match(/^(ENDIF|ENDDO|CNSTENDIF)\s*/i)) {
                ifDepth--;
                if (ifDepth === 0) {
                    return i;
                }
            }
        }
        return lines - 1;
    }
    isSelectStart(text) {
        const upper = text.toUpperCase();
        return upper.startsWith('SELECT');
    }
    findSelectEnd(document, startLine, lines) {
        for (let i = startLine + 1; i < lines; i++) {
            const line = document.lineAt(i).text.trim().toUpperCase();
            if (line.startsWith('ENDSELECT')) {
                return i;
            }
        }
        return lines - 1;
    }
    isDclGroupStart(text) {
        const upper = text.toUpperCase();
        return upper.startsWith('DCL') &&
            (upper.includes('VAR') ||
                upper.includes('TYPE') ||
                upper.includes('FILE') ||
                upper.includes('SYSPTR') ||
                upper.match(/^DCL\s+[A-Z]/i) !== null);
    }
    findDclGroupEnd(document, startLine, lines) {
        for (let i = startLine + 1; i < lines; i++) {
            const line = document.lineAt(i).text.trim().toUpperCase();
            if (line.startsWith('DCL') && !line.startsWith('DCL-S')) {
                const nextLine = document.lineAt(i + 1);
                if (nextLine && nextLine.text.trim().toUpperCase().startsWith('END')) {
                    continue;
                }
                return i - 1;
            }
            if (line.startsWith('CHGVAR') ||
                line.startsWith('IF') ||
                line.startsWith('SELECT') ||
                line.startsWith('DO') ||
                line.match(/^[A-Z]{3,10}\s+PGM/i) !== null) {
                return i - 1;
            }
        }
        return lines - 1;
    }
}
exports.ClleFoldingProvider = ClleFoldingProvider;
//# sourceMappingURL=clleFolding.js.map