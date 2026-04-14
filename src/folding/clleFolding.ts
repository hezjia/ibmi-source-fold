import * as vscode from 'vscode';

export class ClleFoldingProvider implements vscode.FoldingRangeProvider {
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
    const enableIfGroupFolding = config.get<boolean>('enableIfGroupFolding', false);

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

  private isCommentBlockStart(text: string): boolean {
    return text.startsWith('/*');
  }

  private findCommentBlockEnd(document: vscode.TextDocument, startLine: number, lines: number): number {
    for (let i = startLine + 1; i < lines; i++) {
      const line = document.lineAt(i).text.trim();
      if (line.includes('*/')) {
        return i;
      }
    }
    return lines - 1;
  }

  private isProcedureStart(text: string): boolean {
    const upper = text.toUpperCase();
    return upper.startsWith('PGM') || 
           upper.startsWith('DCLPRC') ||
           upper.startsWith('PROMPT');
  }

  private findProcedureEnd(document: vscode.TextDocument, startLine: number, lines: number): number {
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

  private isIfStart(text: string): boolean {
    const upper = text.toUpperCase();
    return upper.startsWith('IF') && 
           !upper.startsWith('IFC') &&
           (upper.includes('( COND') || upper.includes('(&') || upper.match(/^IF\s/i) !== null);
  }

  private findIfEnd(document: vscode.TextDocument, startLine: number, lines: number): number {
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

  private isSelectStart(text: string): boolean {
    const upper = text.toUpperCase();
    return upper.startsWith('SELECT');
  }

  private findSelectEnd(document: vscode.TextDocument, startLine: number, lines: number): number {
    for (let i = startLine + 1; i < lines; i++) {
      const line = document.lineAt(i).text.trim().toUpperCase();
      if (line.startsWith('ENDSELECT')) {
        return i;
      }
    }
    return lines - 1;
  }

  private isDclGroupStart(text: string): boolean {
    const upper = text.toUpperCase();
    return upper.startsWith('DCL') && 
           (upper.includes('VAR') || 
            upper.includes('TYPE') || 
            upper.includes('FILE') || 
            upper.includes('SYSPTR') ||
            upper.match(/^DCL\s+[A-Z]/i) !== null);
  }

  private findDclGroupEnd(document: vscode.TextDocument, startLine: number, lines: number): number {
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
