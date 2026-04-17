import * as vscode from 'vscode';
import { RpgleFoldingProvider } from './folding/rpgleFolding';
import { ClleFoldingProvider } from './folding/clleFolding';
import { DdsFoldingProvider } from './folding/ddsFolding';
import { outputChannel } from './outputChannel';
import { RpgleIndentGuideProvider } from './folding/rpgleIndentGuide';

/**
 * Check if Code for IBM i extension is installed
 * This is done by checking if it exists in the list of all extensions
 */
function isCodeForIBMiInstalled(): boolean {
  const allExtensions = vscode.extensions.all;
  return allExtensions.some(ext =>
    ext.id.toLowerCase().includes('ibm') || ext.id.toLowerCase().includes('lanier')
  );
}

export function activate(context: vscode.ExtensionContext) {
  console.log('IBMi Source Fold: Extension activating...');

  const codeForIBMiInstalled = isCodeForIBMiInstalled();
  console.log(`IBMi Source Fold: Code for IBM i installed: ${codeForIBMiInstalled}`);

  if (codeForIBMiInstalled) {
    console.log('IBMi Source Fold: Code for IBM i detected - its grammar will be used for syntax highlighting');
    console.log('IBMi Source Fold: This extension provides enhanced code folding for RPGLE, CLLE, and DDS');
  } else {
    console.log('IBMi Source Fold: Code for IBM i not detected - using bundled grammar for syntax highlighting');
  }

  console.log('IBMi Source Fold: registering RPGLE folding provider for rpgle, RPGLE, sqlrpgle, rpg, RPG');
  console.log('IBMi Source Fold: registering CLLE folding provider for clle, CLLE, clp, CLP');

  const disposable = vscode.languages.registerFoldingRangeProvider(
    [
      { scheme: 'file', language: 'rpgle' },
      { scheme: 'file', language: 'sqlrpgle' },
      { scheme: 'file', language: 'rpg' }      
    ],
    new RpgleFoldingProvider()
  );

  const clleDisposable = vscode.languages.registerFoldingRangeProvider(
    [
      { scheme: 'file', language: 'clle' },      
      { scheme: 'file', language: 'clp' }      
    ],
    new ClleFoldingProvider()
  );

  // const ddsDisposable = vscode.languages.registerFoldingRangeProvider(
  //   [
  //     { scheme: 'file', language: 'dspf' },
  //     { scheme: 'file', language: 'prtf' },
  //     { scheme: 'file', language: 'pf' },
  //     { scheme: 'file', language: 'lf' }
  //   ],
  //   new DdsFoldingProvider()
  // );

  // Register commands
  const toggleDebugCommand = vscode.commands.registerCommand('ibmiSourceFold.toggleDebugMode', () => {
    const config = vscode.workspace.getConfiguration('ibmiSourceFold');
    const currentMode = config.get<boolean>('debugMode', false);
    config.update('debugMode', !currentMode, vscode.ConfigurationTarget.Global);
    vscode.window.showInformationMessage(`Debug Mode ${!currentMode ? 'enabled' : 'disabled'}. Check Output panel for logs.`);
  });

  const showOutputCommand = vscode.commands.registerCommand('ibmiSourceFold.showOutput', () => {
    outputChannel.show(true);
  });

  // Activate RPGLE indent guide provider
  const indentGuideProvider = new RpgleIndentGuideProvider();
  indentGuideProvider.activate(context);

  context.subscriptions.push(disposable, clleDisposable, toggleDebugCommand, showOutputCommand);

  console.log('IBMi Source Fold: Folding providers registered');
}

export function deactivate() {}
