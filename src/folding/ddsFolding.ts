import * as vscode from 'vscode';
import { outputChannel, debugLog } from '../outputChannel';

export class DdsFoldingProvider implements vscode.FoldingRangeProvider {
  provideFoldingRanges(
    document: vscode.TextDocument,
    context: vscode.FoldingContext,
    token: vscode.CancellationToken
  ): vscode.FoldingRange[] {
    const foldingRanges: vscode.FoldingRange[] = [];
    const lines = document.lineCount;

    const config = vscode.workspace.getConfiguration('ibmiSourceFold');
    const enableCommentFolding = config.get<boolean>('enableCommentFolding', true);
    const enableRecordFolding = config.get<boolean>('enableDspfRecordFolding', true);

    debugLog(`[DDS] Processing document: ${document.uri.fsPath}, total lines: ${lines}`);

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

    debugLog(`[DDS] Total folding ranges created: ${foldingRanges.length}`);
    return foldingRanges;
  }

  private isCommentLine(text: string): boolean {
    return text.startsWith('*') && !text.startsWith('**');
  }

  private findCommentBlockEnd(document: vscode.TextDocument, startLine: number, lines: number): number {
    for (let i = startLine + 1; i < lines; i++) {
      const line = document.lineAt(i).text.trim();
      if (!line.startsWith('*') || line.startsWith('**')) {
        return i - 1;
      }
    }
    return lines - 1;
  }

  private isRecordFormatStart(text: string): boolean {
    const upper = text.toUpperCase();
    return upper.includes('R ') && upper.includes('REF') ||
           upper.match(/^\s{5}R\s+\w+/) !== null ||
           upper.match(/^\s{5}\w+\s+R\s+/) !== null;
  }

  private findRecordFormatEnd(document: vscode.TextDocument, startLine: number, lines: number): number {
    const firstLine = document.lineAt(startLine).text;
    const startIndent = this.getIndent(firstLine);
    
    for (let i = startLine + 1; i < lines; i++) {
      const line = document.lineAt(i).text;
      const trimmed = line.trim();
      
      if (trimmed.length === 0) continue;
      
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

  private isKeySpecification(text: string): boolean {
    const upper = text.toUpperCase();
    return upper.includes('K ') && upper.match(/\d+/)?.[0] !== undefined;
  }

  private findKeyEnd(document: vscode.TextDocument, startLine: number, lines: number): number {
    const firstLine = document.lineAt(startLine).text;
    const startIndent = this.getIndent(firstLine);
    
    for (let i = startLine + 1; i < lines; i++) {
      const line = document.lineAt(i).text;
      const trimmed = line.trim();
      
      if (trimmed.length === 0) continue;
      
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

  private getIndent(text: string): number {
    return text.search(/\S|$/);
  }
}
