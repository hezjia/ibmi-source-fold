import * as vscode from 'vscode';
import { RpgleFoldingProvider } from './folding/rpgleFolding';
import { ClleFoldingProvider } from './folding/clleFolding';
import { DdsFoldingProvider } from './folding/ddsFolding';

export function activate(context: vscode.ExtensionContext) {
  const disposable = vscode.languages.registerFoldingRangeProvider(
    [
      { scheme: 'file', language: 'rpgle' },
      { scheme: 'file', language: 'sqlrpgle' },
      { scheme: 'file', language: 'RPGLE' }
    ],
    new RpgleFoldingProvider()
  );

  const clleDisposable = vscode.languages.registerFoldingRangeProvider(
    [
      { scheme: 'file', language: 'clle' },
      { scheme: 'file', language: 'cl' },
      { scheme: 'file', language: 'clp' },
      { scheme: 'file', language: 'CLLE' }
    ],
    new ClleFoldingProvider()
  );

  const ddsDisposable = vscode.languages.registerFoldingRangeProvider(
    [
      { scheme: 'file', language: 'dds' },
      { scheme: 'file', language: 'dspf' },
      { scheme: 'file', language: 'prtf' },
      { scheme: 'file', language: 'pf' },
      { scheme: 'file', language: 'lf' }
    ],
    new DdsFoldingProvider()
  );

  context.subscriptions.push(disposable, clleDisposable, ddsDisposable);
}

export function deactivate() {}
