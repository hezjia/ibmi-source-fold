import * as vscode from 'vscode';
import { RpgleFoldingProvider } from './folding/rpgleFolding';
import { ClleFoldingProvider } from './folding/clleFolding';
import { DdsFoldingProvider } from './folding/ddsFolding';

export function activate(context: vscode.ExtensionContext) {
  console.log('IBMi Source Fold: Extension activating...');
  console.log('IBMi Source Fold: registering RPGLE folding provider for rpgle, RPGLE, sqlrpgle');

  const disposable = vscode.languages.registerFoldingRangeProvider(
    [
      { scheme: 'file', language: 'rpgle' },
      { scheme: 'file', language: 'RPGLE' },
      { scheme: 'file', language: 'sqlrpgle' }
    ],
    new RpgleFoldingProvider()
  );

  const clleDisposable = vscode.languages.registerFoldingRangeProvider(
    [
      { scheme: 'file', language: 'clle' },
      { scheme: 'file', language: 'CLLE' }
    ],
    new ClleFoldingProvider()
  );

  const ddsDisposable = vscode.languages.registerFoldingRangeProvider(
    [
      { scheme: 'file', language: 'dspf' },
      { scheme: 'file', language: 'prtf' },
      { scheme: 'file', language: 'pf' },
      { scheme: 'file', language: 'lf' }
    ],
    new DdsFoldingProvider()
  );

  context.subscriptions.push(disposable, clleDisposable, ddsDisposable);

  console.log('IBMi Source Fold: Folding providers registered');
}

export function deactivate() {}
