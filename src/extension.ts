import * as vscode from 'vscode';
import * as path from 'path';
import { tokenize, renderTokens, render } from './ssui';

export function activate(context: vscode.ExtensionContext) {
    console.log('SSUI: Extension activated');
    vscode.window.showInformationMessage('SSUI: Extension activated!');

    const grammarPath = path.join(context.extensionPath, 'syntax', 'ssui.json');

    vscode.languages.setLanguageConfiguration('ssui', {
        wordPattern: /\b\w+\b/g
    });

    const loadGrammar = async () => {
        try {
            const grammarUri = vscode.Uri.file(grammarPath);
            const grammarContent = await vscode.workspace.fs.readFile(grammarUri);
            const grammar = JSON.parse(grammarContent.toString());
            console.log('SSUI: Grammar loaded', grammar.scopeName);
        } catch (e) {
            console.error('SSUI: Failed to load grammar', e);
        }
    };
    loadGrammar();

    return {
        extendMarkdownIt(md: any) {
            console.log('SSUI: extendMarkdownIt called');
            
            const defaultOptions = {
    cssClasses: {
        button: 'ssui-button',
        window: 'ssui-window',
        windowHeader: 'ssui-block-header',
        windowContent: 'ssui-block-content',
        box: 'ssui-box',
        boxContent: 'ssui-block-content'
    }
};

const process = (s: string) => renderTokens(tokenize(s), defaultOptions);

            const originalFence = md.renderer.rules.fence;

            md.renderer.rules.fence = function(tokens: any[], idx: number, options: any, env: any, slf: any) {
                const token = tokens[idx];
                const info = token.info ? token.info.trim() : '';

                if (info === 'ssui' || info.startsWith('ssui')) {
                    const match = info.match(/ssui(\[(.+)\])?/);
                    const opts = match?.[2] || '';
                    const parts = opts.split(',').map((p: string) => p.trim()).filter((p: string) => p);

                    console.log('SSUI: Rendering ssui, options:', parts, 'info:', info);

                    let result = '';
                    const showCode = parts.includes('code') || (parts.length > 0 && !parts.includes('preview'));
                    const showPreview = parts.includes('preview') || parts.length === 0;

                    if (showCode) {
                        const codeHtml = token.content;
                        result += `<div class="ssui-code"><div class="highlighted"><pre><code>${codeHtml}</code></pre></div></div>`;
                    }

                    if (showPreview) {
                        const firstLine = token.content.split('\n')[0]?.trim() || '';
                        if (firstLine.startsWith('[===') || firstLine.startsWith('[---') || firstLine.startsWith('[')) {
                            const preview = render(token.content, defaultOptions);
                            result += `<div class="ssui-preview"><pre><code>${preview}</code></pre></div>`;
                        } else {
                            const preview = process(token.content);
                            result += `<div class="ssui-preview"><pre><code>${preview}</code></pre></div>`;
                        }
                    }

                    return result;
                }
                
                if (originalFence) {
                    return originalFence(tokens, idx, options, env, slf);
                }
                return slf.renderToken(tokens, idx, options);
            };
            
            vscode.window.showInformationMessage('SSUI Preview enabled!');
            return md;
        }
    };
}

export function deactivate() {}