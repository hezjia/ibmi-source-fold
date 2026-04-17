import * as vscode from 'vscode';

export const outputChannel = vscode.window.createOutputChannel('IBMi Source Fold');

export function debugLog(message: string, ...args: any[]) {
  const config = vscode.workspace.getConfiguration('ibmiSourceFold');
  const debugMode = config.get<boolean>('debugMode', false);
  if (debugMode) {
    outputChannel.appendLine(message);
    if (args.length > 0) {
      args.forEach(arg => {
        outputChannel.appendLine(`  ${JSON.stringify(arg)}`);
      });
    }
  }
}
