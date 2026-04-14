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
const ddsFolding_1 = require("./folding/ddsFolding");
function activate(context) {
    console.log('IBMi Source Fold: Extension activating...');
    console.log('IBMi Source Fold: registering RPGLE folding provider for rpgle, RPGLE, sqlrpgle');
    const disposable = vscode.languages.registerFoldingRangeProvider([
        { scheme: 'file', language: 'rpgle' },
        { scheme: 'file', language: 'RPGLE' },
        { scheme: 'file', language: 'sqlrpgle' }
    ], new rpgleFolding_1.RpgleFoldingProvider());
    const clleDisposable = vscode.languages.registerFoldingRangeProvider([
        { scheme: 'file', language: 'clle' },
        { scheme: 'file', language: 'CLLE' }
    ], new clleFolding_1.ClleFoldingProvider());
    const ddsDisposable = vscode.languages.registerFoldingRangeProvider([
        { scheme: 'file', language: 'dspf' },
        { scheme: 'file', language: 'prtf' },
        { scheme: 'file', language: 'pf' },
        { scheme: 'file', language: 'lf' }
    ], new ddsFolding_1.DdsFoldingProvider());
    context.subscriptions.push(disposable, clleDisposable, ddsDisposable);
    console.log('IBMi Source Fold: Folding providers registered');
}
function deactivate() { }
//# sourceMappingURL=extension.js.map