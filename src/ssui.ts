import * as ohm from 'ohm-js';

const grammarSource = `PEG_GRAMMAR_PLACEHOLDER`;

const grammar = ohm.grammar(grammarSource);

function parseInline(text) {
  if (!text) return [];
  const segments = [];
  let remaining = text;
  
  while (remaining.length > 0) {
    const buttonMatch = remaining.match(/^\[([^\]\|]+)\]/);
    if (buttonMatch) {
      segments.push({ button: buttonMatch[1] });
      remaining = remaining.slice(buttonMatch[0].length);
      continue;
    }
    
    const editMatch = remaining.match(/^\[(_+)\]/);
    if (editMatch) {
      segments.push({ edit: editMatch[1] });
      remaining = remaining.slice(editMatch[0].length);
      continue;
    }
    
    const passwordMatch = remaining.match(/^\[(\*+)\]/);
    if (passwordMatch) {
      segments.push({ password: passwordMatch[1] });
      remaining = remaining.slice(passwordMatch[0].length);
      continue;
    }
    
    if (remaining.startsWith('[]')) {
      segments.push({ checkbox: true });
      remaining = remaining.slice(2);
      continue;
    }
    
    if (remaining.startsWith('()')) {
      segments.push({ radio: true });
      remaining = remaining.slice(2);
      continue;
    }
    
    const textMatch = remaining.match(/^[^[\]()]+/);
    if (textMatch) {
      segments.push({ text: textMatch[0] });
      remaining = remaining.slice(textMatch[0].length);
      continue;
    }
    
    segments.push({ text: remaining[0] });
    remaining = remaining.slice(1);
  }
  
  return segments;
}

function createSemantics() {
  const sem = grammar.createSemantics();

  sem.addOperation('eval', {
    Document(containers, any) {
      const arr = [];
      const allChildren = [...containers.children, ...any.children];
      for (const child of allChildren) {
        if (child.ctorName === 'any') continue;
        const r = child.eval();
        if (r) arr.push(r);
      }
      return { containers: arr };
    },
    Window(openW, headerLine, cr?, contents, closeW) {
      let header = headerLine.sourceString.trim();
      const newlineIdx = header.indexOf('\n');
      if (newlineIdx !== -1) {
        header = header.substring(0, newlineIdx).trim();
      }
      return { type: 'window', header, contents: contents.eval() };
    },
    Content(node) {
      const arr = [];
      for (const child of node.children) {
        const r = child.eval();
        if (r) arr.push(r);
      }
      return arr;
    },
    Line(node) {
      return parseInline(node.sourceString);
    },
    Box(openB, contents, closeB) {
      return { type: 'box', contents: contents.eval() };
    },
    Split(before, left, eol1, sep, eol2, right, after) {
      return { split: true, left: left.eval(), right: right.eval() };
    },
    _terminal() {
      return '';
    },
    _iter(...nodes) {
      return nodes.map(n => n.eval()).filter(x => x);
    }
  });

  return sem;
}

export type TokenType = 'TEXT' | 'CHECKBOX' | 'RADIO' | 'BUTTON' | 'EDIT_BOX' | 'PASSWORD_BOX';

export interface Token {
    type: TokenType;
    value: string;
}

export interface Container {
    type: 'window' | 'box';
    header?: string;
    contents: any[];
    split?: boolean;
    left?: Container;
    right?: Container;
}

export interface SSSUIOptions {
    checkboxSvg?: string;
    radioSvg?: string;
    cssClasses?: {
        button?: string;
        editBox?: string;
        passwordBox?: string;
        window?: string;
        windowHeader?: string;
        windowContent?: string;
        box?: string;
        boxContent?: string;
        splitContainer?: string;
        splitPart?: string;
    };
}

const defaultOptions: SSSUIOptions = {
    cssClasses: {
        button: 'ssui-button',
        editBox: 'ssui-edit-box',
        passwordBox: 'ssui-password-box',
        window: 'ssui-window',
        windowHeader: 'ssui-window-header',
        windowContent: 'ssui-window-content',
        box: 'ssui-box',
        boxContent: 'ssui-box-content',
        splitContainer: 'ssui-split-container',
        splitPart: 'ssui-split-part'
    }
};

export function tokenize(text: string): Token[] {
    const tokens: Token[] = [];
    let remaining = text;
    
    while (remaining.length > 0) {
        if (remaining.startsWith('[]')) {
            tokens.push({ type: 'CHECKBOX', value: '' });
            remaining = remaining.slice(2);
        } else if (remaining.startsWith('()')) {
            tokens.push({ type: 'RADIO', value: '' });
            remaining = remaining.slice(2);
        } else if (remaining.startsWith('[***]')) {
            tokens.push({ type: 'PASSWORD_BOX', value: '***' });
            remaining = remaining.slice(5);
        } else if (remaining.startsWith('[___]')) {
            tokens.push({ type: 'EDIT_BOX', value: '___' });
            remaining = remaining.slice(5);
        } else if (remaining[0] === '[') {
            const endIdx = remaining.indexOf(']');
            if (endIdx !== -1) {
                tokens.push({ type: 'BUTTON', value: remaining.slice(1, endIdx) });
                remaining = remaining.slice(endIdx + 1);
            } else {
                tokens.push({ type: 'TEXT', value: remaining[0] });
                remaining = remaining.slice(1);
            }
        } else {
            tokens.push({ type: 'TEXT', value: remaining[0] });
            remaining = remaining.slice(1);
        }
    }
    
    return tokens;
}

export function escapeHtml(text: string): string {
    return text.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
}

const defaultCheckboxSvg = '<svg width="14" height="14" viewBox="0 0 16 16" style="vertical-align:middle;margin-right:4px"><rect x="2" y="2" width="12" height="12" fill="none" stroke="currentColor" stroke-width="1.5"/><polyline points="4,8 7,11 12,5" fill="none" stroke="currentColor" stroke-width="1.5"/></svg>';
const defaultRadioSvg = '<svg width="14" height="14" viewBox="0 0 16 16" style="vertical-align:middle;margin-right:4px"><circle cx="8" cy="8" r="6" fill="none" stroke="currentColor" stroke-width="1.5"/><circle cx="8" cy="8" r="3" fill="currentColor"/></svg>';

export function renderTokens(tokens: Token[], options: SSSUIOptions = {}): string {
    const opts = { ...defaultOptions, ...options };
    const checkboxSvg = options.checkboxSvg || defaultCheckboxSvg;
    const radioSvg = options.radioSvg || defaultRadioSvg;
    const cls = opts.cssClasses!;
    
    return tokens.map(token => {
        switch (token.type) {
            case 'CHECKBOX':
                return checkboxSvg;
            case 'RADIO':
                return radioSvg;
            case 'BUTTON':
                const btnWidth = Math.max(token.value.length, 1) * 8 + 16;
                return `<span class="${cls.button || 'ssui-button'}" style="display:inline-block;vertical-align:middle;min-width:${btnWidth}px;padding:4px 12px;border:1px solid currentColor;border-radius:4px;text-align:center;margin:2px;">${escapeHtml(token.value)}</span>`;
            case 'EDIT_BOX':
                return `<input type="text" class="${cls.editBox || 'ssui-edit-box'}" style="display:inline-block;vertical-align:middle;min-width:150px;height:20px;border:1px solid currentColor;border-radius:2px;padding:2px 4px;font-family:monospace;" disabled />`;
            case 'PASSWORD_BOX':
                return `<input type="password" class="${cls.passwordBox || 'ssui-password-box'}" style="display:inline-block;vertical-align:middle;min-width:150px;height:20px;border:1px solid currentColor;border-radius:2px;padding:2px 4px;font-family:monospace;" disabled />`;
            case 'TEXT':
            default:
                return escapeHtml(token.value);
        }
    }).join('');
}

export function renderSegments(segments: any[]): string {
    if (!Array.isArray(segments)) return '';
    return segments.map(seg => {
        if (seg.button) {
            const btnWidth = Math.max(seg.button.length, 1) * 8 + 16;
            return `<span class="ssui-button" style="display:inline-block;vertical-align:middle;min-width:${btnWidth}px;padding:4px 12px;border:1px solid currentColor;border-radius:4px;text-align:center;margin:2px;">${escapeHtml(seg.button)}</span>`;
        }
        if (seg.edit) {
            return `<input type="text" class="ssui-edit-box" style="display:inline-block;vertical-align:middle;min-width:150px;height:20px;border:1px solid currentColor;border-radius:2px;padding:2px 4px;font-family:monospace;margin:2px;" disabled />`;
        }
        if (seg.password) {
            return `<input type="password" class="ssui-password-box" style="display:inline-block;vertical-align:middle;min-width:150px;height:20px;border:1px solid currentColor;border-radius:2px;padding:2px 4px;font-family:monospace;margin:2px;" disabled />`;
        }
        if (seg.checkbox) {
            return defaultCheckboxSvg;
        }
        if (seg.radio) {
            return defaultRadioSvg;
        }
        if (seg.text) {
            return escapeHtml(seg.text);
        }
        return '';
    }).join('');
}

export function parse(text: string): string {
    return renderTokens(tokenize(text));
}

function renderContainer(container: any, options: SSSUIOptions = {}): string {
    const isWindow = container.type === 'window';
    const cls = options.cssClasses || defaultOptions.cssClasses!;
    
    const containerClass = isWindow ? cls.window! : cls.box!;
    const contentClass = isWindow ? cls.windowContent! : cls.boxContent!;
    
    let html = `<div class="${containerClass}">`;
    
    if (isWindow && container.header) {
        html += `<div class="${cls.windowHeader!}">${escapeHtml(container.header)}</div>`;
    }
    
    html += `<div class="${contentClass}">`;
    
    for (const item of container.contents) {
        if (item.split) {
            html += `<div class="${cls.splitContainer!}">`;
            if (item.left) {
                html += `<div class="${cls.splitPart!}">${renderContainer(item.left, options)}</div>`;
            }
            if (item.right) {
                html += `<div class="${cls.splitPart!}">${renderContainer(item.right, options)}</div>`;
            }
            html += `</div>`;
        } else if (item.type === 'window' || item.type === 'box') {
            html += renderContainer(item, options);
        } else if (Array.isArray(item)) {
            html += `<div>${renderSegments(item)}</div>`;
        }
    }
    
    html += `</div></div>`;
    
    return html;
}

export function render(ssuiText: string, options: SSSUIOptions = {}): string {
    const match = grammar.match(ssuiText);
    if (!match || match.failed()) {
        throw new Error('PEG parse failed: ' + (match?.message || 'unknown'));
    }
        
    const sem = createSemantics();
    const result = sem(match).eval();
    
    if (!result || !result.containers || result.containers.length === 0) {
        return '';
    }
    
    return result.containers.map((container: any) => renderContainer(container, options)).join('');
}

export function initialize(options: SSSUIOptions = {}): void {
    for (const el of document.querySelectorAll('pre.ssui')) {
        const text = el.textContent || '';
        el.innerHTML = render(text, options);
        el.classList.add('ssui-rendered');
    }
}

export default {
    tokenize,
    parse,
    render,
    initialize,
    parseWithOhm
};

export function parseWithOhm(text: string): any {
    try {
        const match = grammar.match(text);
        if (!match || match.failed()) {
            console.error('Ohm parse error:', match?.message);
            return { type: 'box', header: '', contents: [] };
        }
        
        const sem = createSemantics();
        const result = sem(match).eval();
        console.log('Parse result:', JSON.stringify(result, null, 2));
        
        return result;
    } catch (e) {
        console.error('Ohm parse error:', e);
        return { type: 'box', header: '', contents: [] };
    }
}