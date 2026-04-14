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
        const enableIfGroupFolding = config.get('enableIfGroupFolding', true);
        for (let i = 0; i < lines; i++) {
            const line = document.lineAt(i);
            const text = line.text;
            const trimmedText = text.trim();
            // Disable comment block folding to avoid interfering with block detection
            // if (enableCommentFolding && this.isCommentBlockStart(trimmedText)) {
            //   console.log(`Line ${i}: Comment block start detected: ${trimmedText.substring(0, 50)}`);
            //   const endLine = this.findCommentBlockEnd(document, i, lines);
            //   if (endLine > i) {
            //     foldingRanges.push(new vscode.FoldingRange(i, endLine, vscode.FoldingRangeKind.Comment));
            //     i = endLine;
            //     continue;
            //   }
            // }
            // Disable procedure folding to allow nested blocks (IF, SELECT, DO) to be detected
            // if (enableProcedureFolding && this.isProcedureStart(trimmedText)) {
            //   console.log(`Line ${i}: Procedure start detected: ${trimmedText.substring(0, 50)}`);
            //   const endLine = this.findProcedureEnd(document, i, lines);
            //   if (endLine > i) {
            //     foldingRanges.push(new vscode.FoldingRange(i, endLine, vscode.FoldingRangeKind.Region));
            //     i = endLine;
            //     continue;
            //   }
            // }
            if (enableIfGroupFolding && this.isIfStart(trimmedText)) {
                const endLine = this.findIfEnd(document, i, lines);
                if (endLine > i) {
                    foldingRanges.push(new vscode.FoldingRange(i, endLine, vscode.FoldingRangeKind.Region));
                }
            }
            if (this.isSelectStart(trimmedText)) {
                const endLine = this.findSelectEnd(document, i, lines);
                if (endLine > i) {
                    foldingRanges.push(new vscode.FoldingRange(i, endLine, vscode.FoldingRangeKind.Region));
                }
            }
            if (this.isElseDoStart(trimmedText)) {
                const endLine = this.findDoEnd(document, i, lines);
                if (endLine > i) {
                    foldingRanges.push(new vscode.FoldingRange(i, endLine, vscode.FoldingRangeKind.Region));
                }
            }
            // Disable DCL group folding to avoid interfering with block detection
            // if (this.isDclGroupStart(trimmedText)) {
            //   console.log(`Line ${i}: DCL group start detected: ${trimmedText.substring(0, 50)}`);
            //   const endLine = this.findDclGroupEnd(document, i, lines);
            //   if (endLine > i) {
            //     foldingRanges.push(new vscode.FoldingRange(i, endLine, vscode.FoldingRangeKind.Region));
            //     i = endLine;
            //     continue;
            //   }
            // }
            if (this.isDoStart(trimmedText)) {
                const endLine = this.findDoEnd(document, i, lines);
                if (endLine > i) {
                    foldingRanges.push(new vscode.FoldingRange(i, endLine, vscode.FoldingRangeKind.Region));
                }
            }
        }
        return foldingRanges;
    }
    isCommentBlockStart(text) {
        return text.startsWith('/*') ||
            (text.startsWith('*') && !text.startsWith('*=') && !text.startsWith('**'));
    }
    findCommentBlockEnd(document, startLine, lines) {
        const firstLine = document.lineAt(startLine).text.trim();
        // Block comment /* ... */
        if (firstLine.startsWith('/*')) {
            for (let i = startLine + 1; i < lines; i++) {
                const line = document.lineAt(i).text.trim();
                if (line.includes('*/')) {
                    return i;
                }
            }
            return lines - 1;
        }
        // Line comment with * (continuing comment block)
        for (let i = startLine + 1; i < lines; i++) {
            const line = document.lineAt(i).text;
            const trimmed = line.trim();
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
        return upper.startsWith('PGM') ||
            upper.startsWith('DCLPRC') ||
            upper.startsWith('PROMPT');
    }
    findProcedureEnd(document, startLine, lines) {
        let depth = 1;
        for (let i = startLine + 1; i < lines; i++) {
            const line = document.lineAt(i).text.trim().toUpperCase();
            // Track nested PGM blocks
            if (line.startsWith('PGM') && i > startLine) {
                depth++;
            }
            // Only ENDPGM or ENDP ends the procedure
            if (line.startsWith('ENDPGM') || line.startsWith('ENDP')) {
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
        // Remove leading numbers/spaces to find actual keyword
        const keywordText = upper.replace(/^\d*\s*/, '');
        return keywordText.startsWith('IF') &&
            !keywordText.startsWith('IFC') &&
            !keywordText.startsWith('/*') &&
            !keywordText.startsWith('*') &&
            (keywordText.includes('( COND') || keywordText.includes('(COND') || keywordText.includes('(&') || keywordText.match(/^IF\s/i) !== null);
    }
    findIfEnd(document, startLine, lines) {
        let ifDepth = 1;
        let doDepth = 0;
        // Track hasElse and endDoCount for each IF level
        const ifInfo = new Array(lines + 1).fill(0); // 0 = no ELSE, 1 = has ELSE
        const endDoCounts = new Array(lines + 1).fill(0);
        // Track maximum IF depth seen so far
        let maxIfDepth = 1;
        for (let i = startLine + 1; i < lines; i++) {
            const line = document.lineAt(i).text.trim().toUpperCase();
            const keywordText = line.replace(/^\d*\s*/, '');
            // Track nested IF blocks
            if (keywordText.match(/^IF\s/i) || keywordText.includes('( COND') || keywordText.includes('(COND')) {
                ifDepth++;
                maxIfDepth = Math.max(maxIfDepth, ifDepth);
            }
            // Check for ELSE - belongs to the most recent IF that hasn't found ELSE yet
            if (keywordText.includes('ELSE(DO)')) {
                // Find the most recent IF that started but hasn't found ELSE yet
                // Search from maxIfDepth down to 1
                for (let d = maxIfDepth; d >= 1; d--) {
                    if (ifInfo[d] === 0) {
                        ifInfo[d] = 1; // Mark this IF level as having ELSE
                        break;
                    }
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
                else {
                    // At current IF level
                    endDoCounts[ifDepth]++;
                    const hasElse = ifInfo[ifDepth] === 1;
                    const endDoCount = endDoCounts[ifDepth];
                    // If no ELSE, first ENDDO closes the IF completely
                    // If has ELSE, second ENDDO closes the IF completely
                    if ((!hasElse && endDoCount === 1) || (hasElse && endDoCount === 2)) {
                        ifDepth--;
                        if (ifDepth === 0) {
                            return i;
                        }
                    }
                }
            }
            // Traditional ENDIF (uncommon in CLLE but possible)
            if (keywordText.match(/^(ENDIF|CNSTENDIF)\s*/i)) {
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
        const keywordText = upper.replace(/^\d*\s*/, '');
        return keywordText.startsWith('SELECT') && !keywordText.startsWith('/*') && !keywordText.startsWith('*');
    }
    findSelectEnd(document, startLine, lines) {
        for (let i = startLine + 1; i < lines; i++) {
            const line = document.lineAt(i).text.trim().toUpperCase();
            const keywordText = line.replace(/^\d*\s*/, '');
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
            const line = document.lineAt(i).text.trim().toUpperCase();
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
        const keywordText = upper.replace(/^\d*\s*/, '');
        return keywordText.startsWith('DO') && !keywordText.startsWith('/*') && !keywordText.startsWith('*');
    }
    isElseDoStart(text) {
        const upper = text.toUpperCase();
        const keywordText = upper.replace(/^\d*\s*/, '');
        return keywordText.includes('ELSE(DO)') && !keywordText.startsWith('/*') && !keywordText.startsWith('*');
    }
    findDoEnd(document, startLine, lines) {
        let doDepth = 1;
        for (let i = startLine + 1; i < lines; i++) {
            const line = document.lineAt(i).text.trim().toUpperCase();
            const keywordText = line.replace(/^\d*\s*/, '');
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