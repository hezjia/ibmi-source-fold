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
exports.activate = activate;
exports.deactivate = deactivate;
const vscode = __importStar(require("vscode"));
const rpgleFolding_1 = require("./folding/rpgleFolding");
const clleFolding_1 = require("./folding/clleFolding");
const outputChannel_1 = require("./outputChannel");
const rpgleIndentGuide_1 = require("./folding/rpgleIndentGuide");
/**
 * Check if Code for IBM i extension is installed
 * This is done by checking if it exists in the list of all extensions
 */
function isCodeForIBMiInstalled() {
    const allExtensions = vscode.extensions.all;
    return allExtensions.some(ext => ext.id.toLowerCase().includes('ibm') || ext.id.toLowerCase().includes('lanier'));
}
function activate(context) {
    console.log('IBMi Source Fold: Extension activating...');
    const codeForIBMiInstalled = isCodeForIBMiInstalled();
    console.log(`IBMi Source Fold: Code for IBM i installed: ${codeForIBMiInstalled}`);
    if (codeForIBMiInstalled) {
        console.log('IBMi Source Fold: Code for IBM i detected - its grammar will be used for syntax highlighting');
        console.log('IBMi Source Fold: This extension provides enhanced code folding for RPGLE, CLLE, and DDS');
    }
    else {
        console.log('IBMi Source Fold: Code for IBM i not detected - using bundled grammar for syntax highlighting');
    }
    console.log('IBMi Source Fold: registering RPGLE folding provider for rpgle, RPGLE, sqlrpgle, rpg, RPG');
    console.log('IBMi Source Fold: registering CLLE folding provider for clle, CLLE, clp, CLP');
    const disposable = vscode.languages.registerFoldingRangeProvider([
        { scheme: 'file', language: 'rpgle' },
        { scheme: 'file', language: 'sqlrpgle' },
        { scheme: 'file', language: 'rpg' }
    ], new rpgleFolding_1.RpgleFoldingProvider());
    const clleDisposable = vscode.languages.registerFoldingRangeProvider([
        { scheme: 'file', language: 'clle' },
        { scheme: 'file', language: 'clp' }
    ], new clleFolding_1.ClleFoldingProvider());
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
        const currentMode = config.get('debugMode', false);
        config.update('debugMode', !currentMode, vscode.ConfigurationTarget.Global);
        vscode.window.showInformationMessage(`Debug Mode ${!currentMode ? 'enabled' : 'disabled'}. Check Output panel for logs.`);
    });
    const showOutputCommand = vscode.commands.registerCommand('ibmiSourceFold.showOutput', () => {
        outputChannel_1.outputChannel.show(true);
    });
    // Activate RPGLE indent guide provider
    const indentGuideProvider = new rpgleIndentGuide_1.RpgleIndentGuideProvider();
    indentGuideProvider.activate(context);
    context.subscriptions.push(disposable, clleDisposable, toggleDebugCommand, showOutputCommand);
    console.log('IBMi Source Fold: Folding providers registered');
}
function deactivate() { }
//# sourceMappingURL=extension.js.map