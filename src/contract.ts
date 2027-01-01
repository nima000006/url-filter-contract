export type Operation =
  | {kind: 'append' | 'remove-one' | 'replace'; key: string; value: string}
  | {kind: 'delete-key'; key: string};
export type Values = {key: string; expected: string[]; observed: string[]; status: 'match' | 'missing' | 'unexpected' | 'changed'};
export type Audit = {pass: boolean; expectedQuery: string; observedQuery: string; rows: Values[]};

// Accept a query string or an HTTP(S) URL. Never navigate to, fetch, or otherwise execute it.
export function parse(input: string): URLSearchParams {
  const value = input;
  if (/^https?:\/\//i.test(value)) return new URL(value).searchParams;
  if (value.includes('#')) throw new Error('Use only a query string, without a fragment, or a complete HTTP(S) URL.');
  if (/^[a-z][a-z\d+.-]*:\/\//i.test(value)) throw new Error('Only HTTP(S) URLs are supported.');
  return new URLSearchParams(value);
}

export function apply(input: URLSearchParams, ops: readonly Operation[]): URLSearchParams {
  let params = new URLSearchParams(input);
  for (const op of ops) {
    if (!op.key) throw new Error('A filter key cannot be empty.');
    switch (op.kind) {
      case 'append': params.append(op.key, op.value); break;
      case 'replace': params.set(op.key, op.value); break;
      case 'delete-key': params.delete(op.key); break;
      case 'remove-one': {
        let removed = false;
        params = new URLSearchParams([...params].filter(([key,value]) => {
          if (!removed && key === op.key && value === op.value) {
            removed = true;
            return false;
          }
          return true;
        }));
        break;
      }
    }
  }
  return params;
}

export function audit(expected: URLSearchParams, observed: URLSearchParams): Audit {
  const keys = [...new Set([...expected.keys(), ...observed.keys()])];
  const rows: Values[] = keys.map(key => {
    const a = expected.getAll(key), b = observed.getAll(key);
    let status: Values['status'] = 'match';
    if (!expected.has(key)) status = 'unexpected';
    else if (!observed.has(key)) status = 'missing';
    else if (a.length !== b.length || a.some((v,i) => v !== b[i])) status = 'changed';
    return {key, expected:a, observed:b, status};
  });
  return {pass:rows.every(row => row.status === 'match'), expectedQuery:expected.toString(), observedQuery:observed.toString(), rows};
}

// Intentionally defective negative control: conversion to an object collapses duplicate keys.
export function objectRoundTrip(params: URLSearchParams): URLSearchParams {
  return new URLSearchParams(Object.fromEntries(params));
}
