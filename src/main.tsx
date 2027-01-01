import React, {useState} from 'react';
import {createRoot} from 'react-dom/client';
import {apply, audit, objectRoundTrip, parse, type Operation} from './contract.ts';
import './style.css';

const SAMPLE = '?tag=react&tag=typescript&tag=react&page=3&sort=recent&q=C%2B%2B&archived=';
type Kind = Operation['kind'];
const label: Record<Kind,string> = {append:'Append value', 'remove-one':'Remove one occurrence', replace:'Replace all values', 'delete-key':'Delete key'};
type Draft = {kind:Kind; key:string; value:string};
const first: Draft[] = [{kind:'remove-one',key:'tag',value:'react'}, {kind:'replace',key:'page',value:'1'}];

function App(){
  const [source,setSource] = useState(SAMPLE);
  const [ops,setOps] = useState<Draft[]>(first);
  const [observed,setObserved] = useState('tag=react&page=1&sort=recent&q=C%2B%2B&archived=');
  const [mode,setMode] = useState('manual');
  const [error,setError] = useState('');
  const [result,setResult] = useState<ReturnType<typeof audit>|null>(null);
  function expected(){return apply(parse(source),ops)}
  function resetResult(){setResult(null);setError('')}
  function run(kind=mode){
    resetResult();
    try{
      const e = expected();
      const o = kind === 'correct' ? new URLSearchParams(e)
        : kind === 'object' ? objectRoundTrip(e) : parse(observed);
      setMode(kind);setObserved(o.toString());setResult(audit(e,o));
    } catch(e){setError(e instanceof Error?e.message:'Invalid input')}
  }
  function change(index:number,patch:Partial<Draft>){
    setOps(old=>old.map((o,i)=>i===index?{...o,...patch}:o));resetResult();
  }
  function download(){
    if(!result)return;
    const payload={schemaVersion:1, contract:'ordered-values-per-key', source, operations:ops, mode,...result};
    const url=URL.createObjectURL(new Blob([JSON.stringify(payload,null,2)],{type:'application/json'}));
    const a=document.createElement('a');a.href=url;a.download='url-filter-contract.json';a.click();
    setTimeout(()=>URL.revokeObjectURL(url),1000);
  }
  return <main>
    <header><div className="eyebrow">FRONTEND QA LAB / 01</div><h1>URL Filter <span>Contract</span></h1><p className="lede">Did the filter update preserve every value? Compare the intended transition against the query your app actually produced.</p><span className="pill">Runs locally · No requests · No storage</span></header>
    <div className="grid">
      <section aria-labelledby="setup"><h2 id="setup">01 · Initial state &amp; edits</h2><label htmlFor="source">Initial query or full HTTP(S) URL</label><textarea id="source" rows={3} value={source} onChange={e=>{setSource(e.target.value);resetResult()}} spellCheck={false}/>
        <p className="note">Only the query is inspected. Prefer synthetic or redacted data.</p>
        <h3>Ordered operations</h3>
        {ops.map((op,i)=><fieldset key={i}><legend>Edit {i+1}</legend><label htmlFor={'kind'+i}>Action</label><select id={'kind'+i} value={op.kind} onChange={e=>change(i,{kind:e.target.value as Kind})}>{Object.entries(label).map(([k,v])=><option key={k} value={k}>{v}</option>)}</select><div className="row"><div><label htmlFor={'key'+i}>Key</label><input id={'key'+i} value={op.key} onChange={e=>change(i,{key:e.target.value})}/></div>{op.kind!=='delete-key'&&<div><label htmlFor={'val'+i}>Value (can be empty)</label><input id={'val'+i} value={op.value} onChange={e=>change(i,{value:e.target.value})}/></div>}</div><button className="quiet" type="button" onClick={()=>{setOps(old=>old.filter((_,j)=>i!==j));resetResult()}} aria-label={'Remove edit '+(i+1)}>Remove edit</button></fieldset>)}
        <button className="secondary" onClick={()=>{setOps(old=>[...old,{kind:'append',key:'',value:''}]);resetResult()}}>+ Add edit</button>
      </section>
      <section aria-labelledby="observed-heading"><h2 id="observed-heading">02 · Observed output</h2><label htmlFor="observed">Actual query or full HTTP(S) URL</label><textarea id="observed" rows={4} value={observed} onChange={e=>{setObserved(e.target.value);setMode('manual');resetResult()}} spellCheck={false}/><button className="primary" onClick={()=>run('manual')}>Compare actual output</button><div className="demo"><h3>Run the controls</h3><p>Learn how a passing URL can hide a lost filter. Compare the safe reference and the deliberately lossy object conversion.</p><div className="buttons"><button className="secondary" onClick={()=>run('correct')}>Safe reference</button><button className="secondary" onClick={()=>run('object')}>Lossy object control</button><button className="quiet" onClick={()=>{setSource(SAMPLE);setOps(first);setObserved('tag=react&page=1&sort=recent&q=C%2B%2B&archived=');setMode('manual');resetResult()}}>Reset sample</button></div></div>
      </section>
    </div>
    {error&&<p className="error" role="alert">{error}</p>}
    {result&&<section className="results" aria-labelledby="result-heading"><h2 id="result-heading">03 · Contract result</h2><strong role="status" className={result.pass?'pass':'fail'}>{result.pass?'PASS — all values match':'FAIL — filter contract violated'}</strong><p>{result.rows.filter(r=>r.status!=='match').length} mismatched keys of {result.rows.length}</p><div className="query"><b>Expected</b><code>{result.expectedQuery||'(empty)'}</code><b>Observed</b><code>{result.observedQuery||'(empty)'}</code></div><div className="scroll"><table><caption>Each key's ordered values; absent and empty are distinct.</caption><thead><tr><th scope="col">Key</th><th scope="col">Expected values</th><th scope="col">Observed values</th><th scope="col">Status</th></tr></thead><tbody>{result.rows.map(r=><tr key={r.key}><th scope="row">{JSON.stringify(r.key)}</th><td><code>{JSON.stringify(r.expected)}</code></td><td><code>{JSON.stringify(r.observed)}</code></td><td><span className={r.status==='match'?'pass':'fail'}>{r.status}</span></td></tr>)}</tbody></table></div><button className="secondary" onClick={download}>Download JSON report</button><p className="note">The report contains the query text you entered. Review before sharing.</p></section>}
    <footer>Scope: decoded value sequences per key. Key ordering, byte-for-byte URL equality, navigation races, router commits, server parsing and authorization are outside this tool.</footer>
  </main>;
}
createRoot(document.getElementById('root')!).render(<App/>);
