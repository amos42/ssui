declare module './ssui-parser.js' {
    export const SyntaxError: any;
    export function parse(input: string): any;
    export const StartRules: string[];
}