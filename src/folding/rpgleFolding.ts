import * as vscode from 'vscode';

export class RpgleFoldingProvider implements vscode.FoldingRangeProvider {
  provideFoldingRanges(
    document: vscode.TextDocument,
    context: vscode.FoldingContext,
    token: vscode.CancellationToken
  ): vscode.FoldingRange[] {
    const foldingRanges: vscode.FoldingRange[] = [];
    const lines = document.lineCount;
    
    const config = vscode.workspace.getConfiguration('ibmiSourceFold');
    const enableCommentFolding = config.get<boolean>('enableCommentFolding', true);
    const enableProcedureFolding = config.get<boolean>('enableProcedureFolding', true);
    const enableSubroutineFolding = config.get<boolean>('enableSubroutineFolding', true);
    const enableIfGroupFolding = config.get<boolean>('enableIfGroupFolding', false);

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

  private isCommentStart(text: string, lineNum: number): boolean {
    const trimmed = text.trim();
    return trimmed.startsWith('/**') || 
           trimmed.startsWith('/*') || 
           trimmed.startsWith('//') ||
           (trimmed.startsWith('*') && !trimmed.startsWith('*=') && !trimmed.startsWith('**') && lineNum === 0);
  }

  private findCommentEnd(document: vscode.TextDocument, startLine: number, lines: number): number {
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

  private isProcedureStart(text: string): boolean {
    const trimmed = text.trim().toUpperCase();
    return trimmed.startsWith('DCL-PI') ||
           trimmed.startsWith('DCL-PR') ||
           trimmed.startsWith('DCL-PROC') ||
           trimmed.match(/^P(I|ROCEDURE)\s+/i) !== null ||
           trimmed.match(/^PROCEDURE\s*\(/i) !== null;
  }

  private findProcedureEnd(document: vscode.TextDocument, startLine: number, lines: number): number {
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

  private isSubroutineStart(text: string): boolean {
    const trimmed = text.trim().toUpperCase();
    return trimmed.startsWith('BEGSR') || 
           trimmed.match(/^BEGSR\s+/) !== null ||
           trimmed.match(/^\s*[A-Z][A-Z0-9_]{0,10}\s+BEGSR/) !== null;
  }

  private findSubroutineEnd(document: vscode.TextDocument, startLine: number, lines: number): number {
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

  private isIfStart(text: string): boolean {
    const upper = text.toUpperCase();
    return upper.startsWith('IF') && !upper.startsWith('IFSR') && !upper.startsWith('IFNOT');
  }

  private findIfEnd(document: vscode.TextDocument, startLine: number, lines: number): number {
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

  private isFixedFormatSpec(text: string): boolean {
    if (text.length < 6) return false;
    
    const specIndicators = 'HFDEILO';
    const specChar = text.charAt(5).toUpperCase();
    return specIndicators.includes(specChar) && !isNaN(parseInt(text.charAt(6)));
  }

  private findFixedFormatEnd(document: vscode.TextDocument, startLine: number, lines: number): number {
    const startText = document.lineAt(startLine).text;
    const startSpec = startText.charAt(5).toUpperCase();
    
    for (let i = startLine + 1; i < lines; i++) {
      const line = document.lineAt(i).text;
      if (line.length < 6) continue;
      
      const spec = line.charAt(5).toUpperCase();
      if (spec !== startSpec) {
        return i - 1;
      }
    }
    
    return lines - 1;
  }
}
