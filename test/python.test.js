import test from 'node:test';
import assert from 'node:assert/strict';
import { highlightPython } from '../src/python.ts';

test('highlighting preserves incomplete code, whitespace and literal markup', () => {
	for (const source of ['', '\t\n\n', 'x = (\r\n\t2 + ', 'print("</code><script>&")\n\n# \u{1f4a1}\n']) {
		assert.equal(highlightPython(source).map(token => token.text).join(''), source);
	}
});

test('Python keywords inside strings and comments retain their surrounding style', () => {
	const tokens = highlightPython('return "return"  # return').filter(token => token.classes);
	assert.deepEqual(tokens.map(token => token.classes), ['syntax-keyword', 'syntax-string', 'syntax-comment']);
});
