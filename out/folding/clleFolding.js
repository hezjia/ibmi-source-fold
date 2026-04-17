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
const outputChannel_1 = require("../outputChannel");
class ClleFoldingProvider {
    // Remove inline comment fragments from a single line to avoid breaking keyword detection
    removeInlineComments(text) {
        if (!text)
            return text;
        // Remove single-line comment markers '//' and anything after
        const idxSlash = text.indexOf('//');
        if (idxSlash >= 0) {
            text = text.substring(0, idxSlash);
        }
        // Remove inline C-style comments /* ... */ if present on the same line
        let start = text.indexOf('/*');
        while (start >= 0) {
            const end = text.indexOf('*/', start + 2);
            if (end >= 0) {
                text = text.substring(0, start) + text.substring(end + 2);
            }
            else {
                // No closing token on this line, remove from start to end
                text = text.substring(0, start);
            }
            start = text.indexOf('/*');
        }
        return text;
    }
    removeFixedFormatPrefix(text) {
        // CLLE only needs to remove the numeric prefix, keep original spacing
        // 12-digit line number: skip only the 12 digits
        if (/^\d{12}/.test(text) && text.length > 12) {
            return text.substring(12);
        }
        // 6-digit line number: skip only the 6 digits (spaces remain)
        if (/^\d{6}/.test(text) && text.length > 6) {
            return text.substring(6);
        }
        // Standard fixed format or no prefix
        return text;
    }
    provideFoldingRanges(document, context, token) {
        const foldingRanges = [];
        const lines = document.lineCount;
        const config = vscode.workspace.getConfiguration('ibmiSourceFold');
        const enableCommentFolding = config.get('enableCommentFolding', true);
        const enableProcedureFolding = config.get('enableProcedureFolding', true);
        const enableIfGroupFolding = config.get('enableIfGroupFolding', true);
        const debugMode = config.get('debugMode', false);
        (0, outputChannel_1.debugLog)(`[CLLE] Processing document: ${document.uri.fsPath}, total lines: ${lines}`);
        for (let i = 0; i < lines; i++) {
            const line = document.lineAt(i);
            const text = line.text;
            const noInline = this.removeInlineComments(text);
            const trimmedText = text.trim();
            const trimmedNoInline = noInline.trim();
            // Strip numeric prefix (6 or 12 digits) before comment check so that
            // lines like "000001 /* comment */" are treated as comment lines.
            const strippedText = this.removeFixedFormatPrefix(trimmedText).trimStart();
            // Handle comment lines: optionally fold comment blocks, then skip to next line
            if (this.isCommentLine(strippedText)) {
                if (enableCommentFolding) {
                    const endLine = this.findCommentBlockEnd(document, i, lines);
                    if (endLine > i) {
                        (0, outputChannel_1.debugLog)(`[CLLE] [COMMENT FOLDING] Line ${i}: Comment block from ${i} to ${endLine}`, strippedText);
                        foldingRanges.push(new vscode.FoldingRange(i, endLine, vscode.FoldingRangeKind.Comment));
                        i = endLine;
                    }
                }
                continue;
            }
            if (enableIfGroupFolding && this.isIfStart(trimmedNoInline)) {
                const endLine = this.findIfEnd(document, i, lines);
                if (endLine > i) {
                    (0, outputChannel_1.debugLog)(`[CLLE] [IF FOLDING] Line ${i}: IF block created from ${i} to ${endLine}`, trimmedNoInline);
                    foldingRanges.push(new vscode.FoldingRange(i, endLine, vscode.FoldingRangeKind.Region));
                }
            }
            if (enableProcedureFolding && this.isProcedureStart(strippedText)) {
                const endLine = this.findProcedureEnd(document, i, lines);
                if (endLine > i) {
                    (0, outputChannel_1.debugLog)(`[CLLE] [PGM FOLDING] Line ${i}: PGM block created from ${i} to ${endLine}`, strippedText);
                    foldingRanges.push(new vscode.FoldingRange(i, endLine, vscode.FoldingRangeKind.Region));
                }
            }
            if (this.isSelectStart(trimmedNoInline)) {
                const endLine = this.findSelectEnd(document, i, lines);
                if (endLine > i) {
                    (0, outputChannel_1.debugLog)(`[CLLE] [SELECT FOLDING] Line ${i}: SELECT block created from ${i} to ${endLine}`, trimmedNoInline);
                    foldingRanges.push(new vscode.FoldingRange(i, endLine, vscode.FoldingRangeKind.Region));
                }
            }
            if (this.isElseDoStart(trimmedNoInline)) {
                const endLine = this.findDoEnd(document, i, lines);
                if (endLine > i) {
                    (0, outputChannel_1.debugLog)(`[CLLE] [ELSE(DO) FOLDING] Line ${i}: ELSE(DO) block created from ${i} to ${endLine}`, trimmedNoInline);
                    foldingRanges.push(new vscode.FoldingRange(i, endLine, vscode.FoldingRangeKind.Region));
                }
            }
            if (this.isDoStart(trimmedNoInline)) {
                const endLine = this.findDoEnd(document, i, lines);
                if (endLine > i) {
                    (0, outputChannel_1.debugLog)(`[CLLE] [DO FOLDING] Line ${i}: DO block created from ${i} to ${endLine}`, trimmedNoInline);
                    foldingRanges.push(new vscode.FoldingRange(i, endLine, vscode.FoldingRangeKind.Region));
                }
            }
        }
        (0, outputChannel_1.debugLog)(`[CLLE] Total folding ranges created: ${foldingRanges.length}`);
        return foldingRanges;
    }
    isCommentLine(trimmedText) {
        if (trimmedText.length === 0)
            return false;
        return trimmedText.startsWith('/*') ||
            trimmedText.startsWith('//') ||
            (trimmedText.startsWith('*') && !trimmedText.startsWith('*=') && !trimmedText.startsWith('**'));
    }
    isCommentBlockStart(text) {
        return text.startsWith('/*') ||
            (text.startsWith('*') && !text.startsWith('*=') && !text.startsWith('**'));
    }
    findCommentBlockEnd(document, startLine, lines) {
        // Strip numeric prefix before checking comment syntax
        const rawFirst = document.lineAt(startLine).text.trim();
        const firstLine = this.removeFixedFormatPrefix(rawFirst).trimStart();
        // Block comment /* ... */
        if (firstLine.startsWith('/*')) {
            for (let i = startLine + 1; i < lines; i++) {
                const line = document.lineAt(i).text.trim();
                const stripped = this.removeFixedFormatPrefix(line).trimStart();
                if (stripped.includes('*/')) {
                    return i;
                }
            }
            return lines - 1;
        }
        // Line comment with * (continuing comment block)
        for (let i = startLine + 1; i < lines; i++) {
            const rawLine = document.lineAt(i).text.trim();
            const trimmed = this.removeFixedFormatPrefix(rawLine).trimStart();
            // Continue if it's a comment line
            if (trimmed.startsWith('*') && !trimmed.startsWith('*=') && !trimmed.startsWith('**')) {
                continue;
            }
            // Stop at non-comment line or blank line
            return i - 1;
        }
        return lines - 1;
    }
    isProcedureStart(text) {
        const upper = text.toUpperCase();
        // Match "PGM" as a standalone keyword (possibly followed by parameters or end of line)
        // Avoid matching PGMNAME, PGMLIB, etc.
        return upper.match(/^PGM(\s|$)/) !== null ||
            upper.startsWith('DCLPRC') ||
            upper.startsWith('PROMPT');
    }
    findProcedureEnd(document, startLine, lines) {
        let depth = 1;
        for (let i = startLine + 1; i < lines; i++) {
            const rawLine = document.lineAt(i).text;
            const noInline = this.removeInlineComments(rawLine);
            const stripped = this.removeFixedFormatPrefix(noInline.trim()).trimStart().toUpperCase();
            if (this.isCommentLine(stripped))
                continue;
            // Track nested PGM blocks
            if (stripped.match(/^PGM(\s|$)/)) {
                depth++;
            }
            // Only ENDPGM or ENDPGM keyword (not e.g. ENDPGMTEST) ends the procedure
            if (stripped.match(/^ENDPGM(\s|$)/) || stripped.match(/^ENDP(\s|$)/)) {
                depth--;
                if (depth === 0) {
                    return i;
                }
            }
        }
        // If no ENDPGM found, return the last line
        return lines - 1;
    }
    isIfStart(text) {
        const upper = text.toUpperCase();
        const keywordText = this.removeFixedFormatPrefix(upper).trimStart();
        // Must be an IF command (not IFC/IFN which are different CL commands)
        if (!keywordText.match(/^IF\s/i) || keywordText.startsWith('IFC') || keywordText.startsWith('IFN')) {
            return false;
        }
        // Only create a folding region for IFs that open a DO block:
        //   IF COND(...) THEN(DO)  — THEN contains DO
        //   IF COND(...) ELSE(DO)  — has an ELSE(DO) branch (rare but valid)
        // Single-line IFs like IF COND(...) THEN(SNDMSG ...) have no matching ENDDO
        // and should not generate a folding range.
        return keywordText.includes('THEN(DO)') || keywordText.includes('ELSE(DO)');
    }
    findIfEnd(document, startLine, lines) {
        // Use a stack to track IF depth; each entry: { hasElse: boolean, endDoCount: number }
        const ifStack = [{ hasElse: false, endDoCount: 0 }];
        let doDepth = 0;
        for (let i = startLine + 1; i < lines; i++) {
            const rawLine = document.lineAt(i).text;
            const noInline = this.removeInlineComments(rawLine);
            const line = noInline.trim().toUpperCase();
            const keywordText = this.removeFixedFormatPrefix(line).trimStart();
            // Skip pure comment lines inside the IF block to avoid false keyword matches
            if (this.isCommentLine(keywordText)) {
                continue;
            }
            // Track nested IF blocks — only count IFs that open a DO block (THEN(DO))
            // Single-line IFs like IF COND(...) THEN(CMD) have no ENDDO and must not be counted
            if (keywordText.match(/^IF\s/i) && !keywordText.startsWith('IFC') && !keywordText.startsWith('IFN') &&
                (keywordText.includes('THEN(DO)') || keywordText.includes('ELSE(DO)'))) {
                ifStack.push({ hasElse: false, endDoCount: 0 });
            }
            // Check for ELSE - belongs to the current top IF
            if (keywordText.includes('ELSE(DO)')) {
                if (ifStack.length > 0) {
                    ifStack[ifStack.length - 1].hasElse = true;
                }
            }
            // Track independent DO loops (not part of IF...THEN(DO) or ELSE(DO))
            if (keywordText.match(/^DO\s/i) && !keywordText.includes('THEN(DO)') && !keywordText.includes('ELSE(DO)')) {
                doDepth++;
            }
            // ENDDO could close either an IF block or a DO loop
            if (keywordText.startsWith('ENDDO') || keywordText.startsWith('END DO')) {
                if (doDepth > 0) {
                    doDepth--; // Close an independent DO loop
                }
                else if (ifStack.length > 0) {
                    const current = ifStack[ifStack.length - 1];
                    current.endDoCount++;
                    // If no ELSE, first ENDDO closes the IF completely
                    // If has ELSE, second ENDDO closes the IF completely
                    if ((!current.hasElse && current.endDoCount === 1) || (current.hasElse && current.endDoCount === 2)) {
                        ifStack.pop();
                        if (ifStack.length === 0) {
                            return i;
                        }
                    }
                }
            }
            // Traditional ENDIF (uncommon in CLLE but possible)
            if (keywordText.match(/^(ENDIF|CNSTENDIF)\s*/i)) {
                ifStack.pop();
                if (ifStack.length === 0) {
                    return i;
                }
            }
        }
        return lines - 1;
    }
    isSelectStart(text) {
        const upper = text.toUpperCase();
        const keywordText = this.removeFixedFormatPrefix(upper).trimStart();
        return keywordText.startsWith('SELECT');
    }
    findSelectEnd(document, startLine, lines) {
        for (let i = startLine + 1; i < lines; i++) {
            const rawLine = document.lineAt(i).text;
            const noInline = this.removeInlineComments(rawLine);
            const line = noInline.trim().toUpperCase();
            const keywordText = this.removeFixedFormatPrefix(line).trimStart();
            if (this.isCommentLine(keywordText))
                continue;
            if (keywordText.startsWith('ENDSELECT')) {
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
        let consecutiveDclCount = 0;
        let lastDclLine = startLine;
        for (let i = startLine + 1; i < lines; i++) {
            const rawLine = document.lineAt(i).text;
            const noInline = this.removeInlineComments(rawLine);
            const line = noInline.trim().toUpperCase();
            // Count consecutive DCL lines
            if (line.startsWith('DCL')) {
                consecutiveDclCount++;
                lastDclLine = i;
            }
            else if (consecutiveDclCount > 0) {
                // End of DCL block when we hit a non-DCL line after at least one DCL
                return lastDclLine;
            }
        }
        return lastDclLine > startLine ? lastDclLine : lines - 1;
    }
    isDoStart(text) {
        const upper = text.toUpperCase();
        const keywordText = this.removeFixedFormatPrefix(upper).trimStart();
        return keywordText.match(/^DO\s/i) !== null;
    }
    isElseDoStart(text) {
        const upper = text.toUpperCase();
        const keywordText = this.removeFixedFormatPrefix(upper).trimStart();
        return keywordText.includes('ELSE(DO)');
    }
    findDoEnd(document, startLine, lines) {
        let doDepth = 1;
        for (let i = startLine + 1; i < lines; i++) {
            const rawLine = document.lineAt(i).text;
            const noInline = this.removeInlineComments(rawLine);
            const line = noInline.trim().toUpperCase();
            const keywordText = this.removeFixedFormatPrefix(line).trimStart();
            if (this.isCommentLine(keywordText))
                continue;
            if (keywordText.match(/^DO\s/i) || keywordText.includes('THEN(DO)') || keywordText.includes('ELSE(DO)')) {
                doDepth++;
            }
            if (keywordText.startsWith('ENDDO') || keywordText.startsWith('END DO')) {
                doDepth--;
                if (doDepth === 0) {
                    return i;
                }
            }
        }
        return lines - 1;
    }
}
exports.ClleFoldingProvider = ClleFoldingProvider;
//# sourceMappingURL=clleFolding.js.map